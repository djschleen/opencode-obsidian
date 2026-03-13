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

export class ACPClient {
  private processManager: ProcessManagerInterface;
  private requestId = 0;
  private pendingRequests: Map<number, { resolve: (value: unknown) => void; reject: (error: Error) => void }> = new Map();
  private messageBuffer = '';
  private initialized = false;
  private sessionId: string | null = null;
  private currentMessageContent = '';
  private pendingMessageResolve: ((value: string) => void) | null = null;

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
      const update = params.update as Record<string, unknown>;
      
      if (!update) return;
      
      const sessionUpdateType = update.sessionUpdate as string;
      const content = update.content as Record<string, unknown>;
      
      console.log('OpenCode: Session update type:', sessionUpdateType);
      
      if (sessionUpdateType === 'agent_message_chunk' || sessionUpdateType === 'agent_thought_chunk') {
        if (content?.text && typeof content.text === 'string') {
          this.currentMessageContent += content.text;
          console.log('OpenCode: Added content:', content.text);
        }
      } else if (sessionUpdateType === 'usage_update') {
        console.log('OpenCode: Usage update, content so far:', this.currentMessageContent);
        if (this.pendingMessageResolve) {
          this.pendingMessageResolve(this.currentMessageContent);
          this.pendingMessageResolve = null;
        }
      }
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
    });

    console.log('OpenCode: Initialize result:', result);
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

  async sendMessage(message: string): Promise<string> {
    if (!this.sessionId) {
      throw new Error('No active session');
    }

    this.currentMessageContent = '';

    await new Promise<unknown>((resolve, reject) => {
      this.pendingMessageResolve = (content: string) => {
        resolve(content);
      };
      
      this.sendRequest('session/prompt', {
        sessionId: this.sessionId,
        prompt: [
          {
            type: 'text',
            text: message,
          },
        ],
      }).catch(reject);
    });

    const content = this.currentMessageContent;
    this.currentMessageContent = '';
    console.log('OpenCode: Returning content:', content);
    return content;
  }

  async stopCompletion(): Promise<void> {
    if (this.sessionId) {
      await this.sendRequest('session/cancel', {
        sessionId: this.sessionId,
      });
    }
  }
}

export class OpenCodeService {
  private acpClient: ACPClient;

  constructor(acpClient: ACPClient) {
    this.acpClient = acpClient;
  }

  async sendMessage(message: string): Promise<string> {
    return this.acpClient.sendMessage(message);
  }
}
