interface ProcessManagerInterface {
  getStdin(): NodeJS.WritableStream | null;
  getStdout(): NodeJS.ReadableStream | null;
}

interface JSONRPCRequest {
  jsonrpc: '2.0';
  id: number;
  method: string;
  params?: Record<string, unknown>;
}

interface JSONRPCResponse {
  jsonrpc: '2.0';
  id: number;
  result?: unknown;
  error?: {
    code: number;
    message: string;
    data?: unknown;
  };
}

interface JSONRPCNotification {
  jsonrpc: '2.0';
  method: string;
  params?: Record<string, unknown>;
}

export interface ACPMessagePart {
  content_type: string;
  content?: string;
  content_url?: string;
  content_encoding?: 'plain' | 'base64';
  name?: string;
  metadata?: Record<string, unknown>;
}

export interface ACPMessage {
  role: 'user' | 'agent' | `agent/${string}`;
  parts: ACPMessagePart[];
}

export type SessionUpdateType = 
  | 'agent_thought_chunk'
  | 'agent_message_chunk'
  | 'user_message_chunk'
  | 'agent_tool_use_chunk'
  | 'agent_tool_result_chunk'
  | 'resource_opened'
  | 'resource_closed'
  | 'status_update'
  | 'authentication_hint'
  | 'message_id'
  | 'usage_update'
  | 'error'
  | 'completed';

export interface ACPContentBlock {
  type: string;
  text?: string;
  annotations?: unknown[];
}

export interface ACPSessionUpdate {
  sessionUpdate: SessionUpdateType;
  content?: ACPContentBlock;
  messageId?: string;
  name?: string;
  used?: number;
  size?: number;
  cost?: { amount: number; currency: string };
  status?: string;
  toolName?: string;
  toolInput?: Record<string, unknown>;
  resourceUri?: string;
  error?: string;
}

export interface ACPToolCall {
  name: string;
  input: Record<string, unknown>;
  id: string;
}

export interface ACPToolResult {
  toolCallId: string;
  result: string;
  isError?: boolean;
}

export interface ACPResource {
  uri: string;
  mimeType?: string;
  name?: string;
}

export interface ACPMessageEvent {
  role: 'user' | 'agent' | `agent/${string}`;
  content: string;
  messageId?: string;
}

export interface ACPErrorEvent {
  error: string;
}

export class ACPClient {
  private processManager: ProcessManagerInterface;
  private requestId = 0;
  private pendingRequests: Map<number, { resolve: (value: unknown) => void; reject: (error: Error) => void }> = new Map();
  private messageBuffer = '';
  private initialized = false;
  private sessionId: string | null = null;
  private agentCapabilities: Record<string, unknown> = {};
  private agentInfo: Record<string, string> = {};
  
  private currentMessageContent = '';
  private currentThoughts = '';
  private pendingMessageResolve: ((value: string) => void) | null = null;
  
  private toolCalls: ACPToolCall[] = [];
  private toolResults: ACPToolResult[] = [];
  private messageHistory: ACPMessageEvent[] = [];

  constructor(processManager: ProcessManagerInterface) {
    this.processManager = processManager;
    this.setupStdoutListener();
  }

  private setupStdoutListener(): void {
    const stdout = this.processManager.getStdout();
    if (!stdout) {
      throw new Error('Cannot get stdout from process');
    }

    stdout.on('data', (data: Buffer) => {
      this.messageBuffer += data.toString();
      this.processBuffer();
    });
  }

  private processBuffer(): void {
    const lines = this.messageBuffer.split('\n');
    this.messageBuffer = lines.pop() || '';

    for (const line of lines) {
      if (line.trim()) {
        try {
          const message = JSON.parse(line);
          this.handleMessage(message);
        } catch (e) {
          console.error('OpenCode: Failed to parse JSON message:', line, e);
        }
      }
    }
  }

  private handleMessage(message: JSONRPCResponse | JSONRPCNotification): void {
    if ('id' in message && message.id !== undefined) {
      const pending = this.pendingRequests.get(message.id);
      if (pending) {
        this.pendingRequests.delete(message.id);
        if (message.error) {
          pending.reject(new Error(message.error.message));
        } else {
          pending.resolve(message.result);
        }
      }
    } else if ('method' in message) {
      this.handleNotification(message);
    }
  }

  private handleNotification(message: JSONRPCNotification): void {
    console.log('OpenCode: Received notification:', message.method, message.params);
    
    if (message.method === 'session/update' && message.params) {
      const params = message.params as Record<string, unknown>;
      const update = params.update as ACPSessionUpdate;
      
      if (!update) return;
      
      this.handleSessionUpdate(update);
    }
  }

  private handleSessionUpdate(update: ACPSessionUpdate): void {
    const { sessionUpdate: updateType, content, messageId } = update;
    
    console.log('OpenCode: Session update type:', updateType);
    
    switch (updateType) {
      case 'agent_thought_chunk':
        if (content?.text) {
          this.currentThoughts += content.text;
          console.log('OpenCode: Thought chunk:', content.text);
        }
        break;
        
      case 'agent_message_chunk':
        if (content?.text) {
          this.currentMessageContent += content.text;
          console.log('OpenCode: Message chunk:', content.text);
        }
        break;
        
      case 'user_message_chunk':
        if (content?.text) {
          this.messageHistory.push({
            role: 'user',
            content: content.text,
            messageId,
          });
          console.log('OpenCode: User message chunk:', content.text);
        }
        break;
        
      case 'agent_tool_use_chunk':
        const toolCall: ACPToolCall = {
          name: update.toolName || 'unknown',
          input: update.toolInput || {},
          id: messageId || Math.random().toString(36).substr(2, 9),
        };
        this.toolCalls.push(toolCall);
        console.log('OpenCode: Tool use:', toolCall.name, toolCall.input);
        break;
        
      case 'agent_tool_result_chunk':
        const toolResult: ACPToolResult = {
          toolCallId: messageId || this.toolCalls[this.toolCalls.length - 1]?.id || '',
          result: content?.text || '',
          isError: update.error !== undefined,
        };
        this.toolResults.push(toolResult);
        console.log('OpenCode: Tool result:', toolResult);
        break;
        
      case 'resource_opened':
        if (update.resourceUri) {
          console.log('OpenCode: Resource opened:', update.resourceUri);
        }
        break;
        
      case 'resource_closed':
        if (update.resourceUri) {
          console.log('OpenCode: Resource closed:', update.resourceUri);
        }
        break;
        
      case 'status_update':
        console.log('OpenCode: Status update:', update.status);
        break;
        
      case 'authentication_hint':
        console.log('OpenCode: Authentication hint received');
        break;
        
      case 'message_id':
        console.log('OpenCode: Message ID:', messageId);
        break;
        
      case 'usage_update':
        console.log('OpenCode: Usage update:', {
          used: update.used,
          size: update.size,
          cost: update.cost,
          thoughts: this.currentThoughts,
          message: this.currentMessageContent,
        });
        if (this.pendingMessageResolve) {
          this.pendingMessageResolve(this.currentMessageContent);
          this.pendingMessageResolve = null;
          this.currentThoughts = '';
        }
        break;
        
      case 'error':
        console.error('OpenCode: Agent error:', update.error);
        break;
        
      case 'completed':
        console.log('OpenCode: Session completed');
        if (this.pendingMessageResolve) {
          this.pendingMessageResolve(this.currentMessageContent);
          this.pendingMessageResolve = null;
          this.currentThoughts = '';
        }
        break;
        
      default:
        console.log('OpenCode: Unknown update type:', updateType);
    }
  }

  private sendRequest(method: string, params?: Record<string, unknown>): Promise<unknown> {
    return new Promise((resolve, reject) => {
      const id = ++this.requestId;
      const request: JSONRPCRequest = {
        jsonrpc: '2.0',
        id,
        method,
        params,
      };

      this.pendingRequests.set(id, { resolve, reject });

      const stdin = this.processManager.getStdin();
      if (!stdin) {
        reject(new Error('Cannot get stdin from process'));
        return;
      }

      stdin.write(JSON.stringify(request) + '\n');

      setTimeout(() => {
        if (this.pendingRequests.has(id)) {
          this.pendingRequests.delete(id);
          reject(new Error(`Request ${method} timed out`));
        }
      }, 60000);
    });
  }

  async initialize(cwd: string): Promise<void> {
    const result = await this.sendRequest('initialize', {
      protocolVersion: 1,
      capabilities: {
        tools: {},
      },
      clientInfo: {
        name: 'opencode-sidebar',
        version: '0.1.0',
      },
    }) as {
      protocolVersion: number;
      agentCapabilities: Record<string, unknown>;
      agentInfo: Record<string, string>;
      authMethods: unknown[];
    } | undefined;

    console.log('OpenCode: Initialize result:', result);
    
    if (result) {
      this.agentCapabilities = result.agentCapabilities || {};
      this.agentInfo = result.agentInfo || {};
    }
    
    this.initialized = true;

    const sessionResult = await this.sendRequest('session/new', {
      cwd: cwd,
      mcpServers: [],
    }) as { sessionId: string } | undefined;
    
    if (sessionResult?.sessionId) {
      this.sessionId = sessionResult.sessionId;
      console.log('OpenCode: Created session:', this.sessionId);
    }
  }

  async sendMessage(message: string): Promise<{ content: string; thoughts: string }> {
    if (!this.sessionId) {
      throw new Error('No active session');
    }

    this.currentMessageContent = '';
    this.currentThoughts = '';
    this.toolCalls = [];
    this.toolResults = [];

    const messageId = Math.random().toString(36).substr(2, 9);

    await new Promise<unknown>((resolve, reject) => {
      this.pendingMessageResolve = (content: string) => {
        resolve(content);
      };
      
      this.sendRequest('session/prompt', {
        sessionId: this.sessionId,
        messageId,
        prompt: [
          {
            type: 'text',
            text: message,
          },
        ],
      }).catch(reject);
    });

    const content = this.currentMessageContent;
    const thoughts = this.currentThoughts;
    this.currentMessageContent = '';
    console.log('OpenCode: Returning content:', content, 'thoughts:', thoughts);
    return { content, thoughts };
  }

  async cancelMessage(): Promise<void> {
    if (this.sessionId) {
      await this.sendRequest('session/cancel', {
        sessionId: this.sessionId,
      });
    }
  }

  getToolCalls(): ACPToolCall[] {
    return [...this.toolCalls];
  }

  getToolResults(): ACPToolResult[] {
    return [...this.toolResults];
  }

  getMessageHistory(): ACPMessageEvent[] {
    return [...this.messageHistory];
  }

  getAgentCapabilities(): Record<string, unknown> {
    return { ...this.agentCapabilities };
  }

  getAgentInfo(): Record<string, string> {
    return { ...this.agentInfo };
  }

  isInitialized(): boolean {
    return this.initialized;
  }

  hasSession(): boolean {
    return this.sessionId !== null;
  }

  getCurrentThoughts(): string {
    return this.currentThoughts;
  }

  isThinking(): boolean {
    return this.pendingMessageResolve !== null && this.currentMessageContent === '';
  }
}

export class OpenCodeService {
  private acpClient: ACPClient;

  constructor(acpClient: ACPClient) {
    this.acpClient = acpClient;
  }

  async sendMessage(message: string): Promise<{ content: string; thoughts: string }> {
    return this.acpClient.sendMessage(message);
  }

  getCurrentThoughts(): string {
    return this.acpClient.getCurrentThoughts();
  }

  isThinking(): boolean {
    return this.acpClient.isThinking();
  }
}
