import { App, Plugin, PluginSettingTab, Setting, View, WorkspaceLeaf } from 'obsidian';
import { spawn, ChildProcess } from 'child_process';

interface OpenCodeSettings {
  serverPort: number;
  autoStartServer: boolean;
  defaultContext: 'current' | 'vault';
  vaultPath: string;
  openCodePath: string;
}

const DEFAULT_SETTINGS: OpenCodeSettings = {
  serverPort: 5170,
  autoStartServer: true,
  defaultContext: 'current',
  vaultPath: '',
  openCodePath: 'opencode',
};

export default class OpenCodeSidebar extends Plugin {
  settings = DEFAULT_SETTINGS;
  private processManager: ProcessManager | null = null;
  private apiClient: OpenCodeApiClient | null = null;
  private sidebarView: OpenCodeSidebarView | null = null;

  async onload() {
    await this.loadSettings();

    this.registerStyles();

    this.addSettingTab(new OpenCodeSettingTab(this.app, this));

    this.addCommand({
      id: 'opencode-sidebar-toggle',
      name: 'Toggle OpenCode Sidebar',
      callback: () => this.toggleSidebar(),
    });

    this.registerView(
      'opencode-sidebar',
      (leaf) => (this.sidebarView = new OpenCodeSidebarView(leaf, this))
    );

    if (this.settings.autoStartServer) {
      await this.startServer();
    }

    this.addRibbonIcon('bot', 'OpenCode Sidebar', () => {
      this.toggleSidebar();
    });
  }

  async toggleSidebar() {
    const { workspace } = this.app;
    const leaves = workspace.getLeavesOfType('opencode-sidebar');
    
    if (leaves.length > 0) {
      workspace.detachLeavesOfType('opencode-sidebar');
    } else {
      const leaf = workspace.getLeftLeaf(false);
      if (leaf) {
        await leaf.setViewState({ type: 'opencode-sidebar' });
      }
    }
  }

  private registerStyles() {
    const styles = `
.opencode-sidebar-container {
  display: flex;
  flex-direction: column;
  height: 100%;
  padding: 0;
  box-sizing: border-box;
}

.opencode-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 16px;
  border-bottom: 1px solid var(--background-modifier-border);
}

.opencode-header h2 {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
}

.opencode-menu-btn {
  background: none;
  border: none;
  font-size: 18px;
  cursor: pointer;
  padding: 4px 8px;
  border-radius: 4px;
}

.opencode-menu-btn:hover {
  background-color: var(--background-modifier-hover);
}

.opencode-context-row {
  display: flex;
  align-items: center;
  padding: 8px 16px;
  border-bottom: 1px solid var(--background-modifier-border);
  gap: 8px;
  font-size: 13px;
}

.opencode-context-select {
  flex: 1;
  padding: 4px 8px;
  border-radius: 4px;
  border: 1px solid var(--background-modifier-border);
  background-color: var(--background-primary);
  color: var(--text-normal);
  font-size: 13px;
}

.opencode-messages {
  flex: 1;
  overflow-y: auto;
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.opencode-message {
  padding: 10px 12px;
  border-radius: 8px;
  max-width: 90%;
}

.opencode-message-user {
  align-self: flex-end;
  background-color: var(--interactive-accent);
  color: var(--text-on-accent);
}

.opencode-message-user .opencode-message-role {
  color: var(--text-on-accent);
  opacity: 0.8;
}

.opencode-message-assistant {
  align-self: flex-start;
  background-color: var(--background-secondary);
  color: var(--text-normal);
}

.opencode-message-role {
  font-size: 11px;
  font-weight: 600;
  margin-bottom: 4px;
  text-transform: uppercase;
  color: var(--text-muted);
}

.opencode-message-content {
  font-size: 14px;
  line-height: 1.5;
  white-space: pre-wrap;
  word-break: break-word;
}

.opencode-input-area {
  padding: 12px 16px;
  border-top: 1px solid var(--background-modifier-border);
  display: flex;
  gap: 8px;
}

.opencode-input {
  flex: 1;
  padding: 8px 12px;
  border-radius: 8px;
  border: 1px solid var(--background-modifier-border);
  background-color: var(--background-primary);
  color: var(--text-normal);
  font-size: 14px;
  resize: none;
  min-height: 40px;
  max-height: 120px;
  font-family: inherit;
}

.opencode-input:focus {
  outline: none;
  border-color: var(--interactive-accent);
}

.opencode-send-btn {
  padding: 8px 16px;
  border-radius: 8px;
  border: none;
  background-color: var(--interactive-accent);
  color: var(--text-on-accent);
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: background-color 0.2s;
}

.opencode-send-btn:hover {
  background-color: var(--interactive-accent-hover);
}

.opencode-send-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.opencode-loading,
.opencode-error {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  padding: 20px;
  text-align: center;
  color: var(--text-muted);
}

.opencode-error h3 {
  color: var(--text-error);
  margin: 0 0 8px 0;
}

.opencode-retry-btn {
  margin-top: 12px;
  padding: 8px 16px;
  border-radius: 4px;
  border: 1px solid var(--background-modifier-border);
  background-color: var(--background-primary);
  color: var(--text-normal);
  cursor: pointer;
}

.opencode-retry-btn:hover {
  background-color: var(--background-modifier-hover);
}
`;
    const styleEl = document.createElement('style');
    styleEl.textContent = styles;
    document.head.appendChild(styleEl);
  }

  async startServer() {
    if (this.processManager) {
      return;
    }

    this.processManager = new ProcessManager(
      this.settings.openCodePath,
      this.settings.serverPort,
      this.settings.vaultPath || this.app.vault.getRoot().path
    );

    try {
      await this.processManager.start();
      this.apiClient = new OpenCodeApiClient(this.settings.serverPort);
      await this.apiClient.waitForReady();
      
      if (this.sidebarView) {
        this.sidebarView.setReady(true);
      }
    } catch (error) {
      console.error('Failed to start OpenCode server:', error);
      if (this.sidebarView) {
        this.sidebarView.setError('Failed to start OpenCode server. Check that opencode is installed.');
      }
    }
  }

  async stopServer() {
    if (this.processManager) {
      await this.processManager.stop();
      this.processManager = null;
      this.apiClient = null;
    }
  }

  getApiClient(): OpenCodeApiClient | null {
    return this.apiClient;
  }

  getActiveFile(): string | null {
    const activeFile = this.app.workspace.getActiveFile();
    return activeFile ? activeFile.path : null;
  }

  async loadSettings() {
    this.settings = { ...DEFAULT_SETTINGS, ...await this.loadData() };
  }

  async saveSettings() {
    await this.saveData(this.settings);
  }
}

class ProcessManager {
  private process: ChildProcess | null = null;
  private port: number;
  private openCodePath: string;
  private vaultPath: string;

  constructor(openCodePath: string, port: number, vaultPath: string) {
    this.openCodePath = openCodePath;
    this.port = port;
    this.vaultPath = vaultPath;
  }

  async start(): Promise<void> {
    return new Promise((resolve, reject) => {
      this.process = spawn(this.openCodePath, ['serve', '--port', String(this.port)], {
        cwd: this.vaultPath,
        stdio: ['ignore', 'pipe', 'pipe'],
      });

      if (!this.process.stdout || !this.process.stderr || !this.process) {
        reject(new Error('Failed to spawn process'));
        return;
      }

      let startupOutput = '';
      
      this.process.stdout.on('data', (data: Buffer) => {
        startupOutput += data.toString();
        if (startupOutput.includes('ready') || startupOutput.includes('listening')) {
          resolve();
        }
      });

      this.process.stderr.on('data', (data: Buffer) => {
        console.error('OpenCode stderr:', data.toString());
      });

      this.process.on('error', (error: Error) => {
        reject(error);
      });

      setTimeout(() => {
        if (this.process) {
          resolve();
        } else {
          reject(new Error('Process startup timeout'));
        }
      }, 5000);
    });
  }

  async stop(): Promise<void> {
    if (this.process) {
      this.process.kill();
      this.process = null;
    }
  }

  isRunning(): boolean {
    return this.process !== null;
  }
}

class OpenCodeApiClient {
  private baseUrl: string;
  private sessionId: string | null = null;

  constructor(port: number) {
    this.baseUrl = `http://localhost:${port}`;
  }

  async waitForReady(): Promise<void> {
    const maxAttempts = 30;
    for (let i = 0; i < maxAttempts; i++) {
      try {
        const response = await fetch(`${this.baseUrl}/global/health`);
        if (response.ok) {
          return;
        }
      } catch {
        // Server not ready yet
      }
      await new Promise(resolve => setTimeout(resolve, 500));
    }
    throw new Error('Server did not become ready in time');
  }

  async createSession(): Promise<string> {
    const response = await fetch(`${this.baseUrl}/session`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });
    const data = await response.json();
    this.sessionId = data.id;
    return data.id;
  }

  async sendMessage(content: string, contextNote?: string): Promise<any> {
    if (!this.sessionId) {
      await this.createSession();
    }

    const parts: object[] = [];
    
    if (contextNote) {
      parts.push({
        type: 'text',
        content: `Context: ${contextNote}\n\n`,
      });
    }
    
    parts.push({ type: 'text', content });

    const response = await fetch(`${this.baseUrl}/session/${this.sessionId}/message`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ parts }),
    });

    return response.json();
  }

  getSessionId(): string | null {
    return this.sessionId;
  }
}

class OpenCodeSettingTab extends PluginSettingTab {
  plugin: OpenCodeSidebar;

  constructor(app: App, plugin: OpenCodeSidebar) {
    super(app, plugin);
    this.plugin = plugin;
  }

  display(): void {
    const { containerEl } = this;
    containerEl.empty();

    containerEl.createEl('h2', { text: 'OpenCode Sidebar Settings' });

    new Setting(containerEl)
      .setName('Server Port')
      .setDesc('Port for OpenCode server (default: 5170)')
      .addText((text) =>
        text
          .setValue(String(this.plugin.settings.serverPort))
          .onChange(async (value) => {
            this.plugin.settings.serverPort = parseInt(value) || 5170;
            await this.plugin.saveSettings();
          })
      );

    new Setting(containerEl)
      .setName('Auto-start Server')
      .setDesc('Start server when Obsidian opens')
      .addToggle((toggle) =>
        toggle
          .setValue(this.plugin.settings.autoStartServer)
          .onChange(async (value) => {
            this.plugin.settings.autoStartServer = value;
            await this.plugin.saveSettings();
          })
      );

    new Setting(containerEl)
      .setName('Default Context')
      .setDesc('Default context mode for new conversations')
      .addDropdown((dropdown) =>
        dropdown
          .addOptions({ current: 'Current Note', vault: 'Entire Vault' })
          .setValue(this.plugin.settings.defaultContext)
          .onChange(async (value) => {
            this.plugin.settings.defaultContext = value as 'current' | 'vault';
            await this.plugin.saveSettings();
          })
      );

    new Setting(containerEl)
      .setName('OpenCode Path')
      .setDesc('Path to opencode binary (default: opencode)')
      .addText((text) =>
        text
          .setValue(this.plugin.settings.openCodePath)
          .onChange(async (value) => {
            this.plugin.settings.openCodePath = value || 'opencode';
            await this.plugin.saveSettings();
          })
      );
  }
}

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

class OpenCodeSidebarView extends View {
  private plugin: OpenCodeSidebar;
  private ready = false;
  private errorMessage: string | null = null;
  private messages: ChatMessage[] = [];
  private contextMode: 'current' | 'vault' = 'current';
  private inputEl: HTMLTextAreaElement | null = null;
  private messagesContainer: HTMLElement | null = null;
  private isLoading = false;

  constructor(leaf: WorkspaceLeaf, plugin: OpenCodeSidebar) {
    super(leaf);
    this.plugin = plugin;
    this.contextMode = plugin.settings.defaultContext;
  }

  getViewType(): string {
    return 'opencode-sidebar';
  }

  getDisplayText(): string {
    return 'OpenCode';
  }

  setReady(ready: boolean) {
    this.ready = ready;
    this.render();
  }

  setError(message: string) {
    this.errorMessage = message;
    this.render();
  }

  async onOpen(): Promise<void> {
    this.render();
  }

  async onClose(): Promise<void> {
    // Cleanup if needed
  }

  private async sendMessage() {
    if (!this.inputEl || this.isLoading) return;
    
    const content = this.inputEl.value.trim();
    if (!content) return;

    this.inputEl.value = '';
    this.messages.push({ role: 'user', content });
    this.renderMessages();
    this.isLoading = true;

    this.messages.push({ role: 'assistant', content: 'Thinking...' });
    this.renderMessages();

    try {
      const apiClient = this.plugin.getApiClient();
      if (!apiClient) {
        throw new Error('API client not available');
      }

      let contextInfo: string | undefined;
      if (this.contextMode === 'current') {
        const activeFile = this.plugin.getActiveFile();
        if (activeFile) {
          contextInfo = `Current note: ${activeFile}`;
        }
      } else if (this.contextMode === 'vault') {
        contextInfo = 'Entire vault';
      }

      const response = await apiClient.sendMessage(content, contextInfo);
      
      this.messages.pop();
      const responseContent = this.extractContent(response);
      this.messages.push({ role: 'assistant', content: responseContent });
      this.renderMessages();
    } catch (error) {
      this.messages.pop();
      this.messages.push({ 
        role: 'assistant', 
        content: `Error: ${error instanceof Error ? error.message : 'Unknown error'}` 
      });
      this.renderMessages();
    }

    this.isLoading = false;
  }

  private extractContent(response: any): string {
    if (!response?.parts) return 'No response';
    
    const texts = response.parts
      .filter((p: any) => p.type === 'text')
      .map((p: any) => p.text)
      .join('');
    
    return texts || 'No response';
  }

  private renderMessages() {
    if (!this.messagesContainer) return;
    
    this.messagesContainer.empty();
    
    for (const msg of this.messages) {
      const msgEl = this.messagesContainer.createDiv({
        cls: `opencode-message opencode-message-${msg.role}`
      });
      
      msgEl.createDiv({ cls: 'opencode-message-role', text: msg.role === 'user' ? 'You' : 'OpenCode' });
      msgEl.createDiv({ cls: 'opencode-message-content', text: msg.content });
    }

    this.messagesContainer.scrollTop = this.messagesContainer.scrollHeight;
  }

  private render() {
    const container = this.containerEl;
    container.empty();
    container.addClass('opencode-sidebar-container');

    if (this.errorMessage) {
      const errorEl = container.createDiv({ cls: 'opencode-error' });
      errorEl.createEl('h3', { text: 'Error' });
      errorEl.createEl('p', { text: this.errorMessage });
      const retryBtn = errorEl.createEl('button', { 
        text: 'Retry', 
        cls: 'opencode-retry-btn' 
      });
      retryBtn.onclick = () => {
        this.errorMessage = null;
        this.render();
      };
      return;
    }

    if (!this.ready) {
      container.createDiv({ 
        cls: 'opencode-loading',
        text: 'Starting OpenCode server...' 
      });
      return;
    }

    const header = container.createDiv({ cls: 'opencode-header' });
    header.createEl('h2', { text: 'OpenCode' });
    
    const headerMenu = header.createEl('button', { 
      cls: 'opencode-menu-btn',
      text: '⋮' 
    });

    const contextRow = container.createDiv({ cls: 'opencode-context-row' });
    contextRow.createEl('span', { text: 'Context: ' });
    
    const contextSelect = contextRow.createEl('select', { cls: 'opencode-context-select' }) as HTMLSelectElement;
    contextSelect.add(new Option('Current Note', 'current'));
    contextSelect.add(new Option('Entire Vault', 'vault'));
    contextSelect.value = this.contextMode;
    contextSelect.onchange = () => {
      this.contextMode = contextSelect.value as 'current' | 'vault';
    };

    this.messagesContainer = container.createDiv({ cls: 'opencode-messages' });
    this.renderMessages();

    const inputArea = container.createDiv({ cls: 'opencode-input-area' });
    
    this.inputEl = inputArea.createEl('textarea', {
      cls: 'opencode-input',
      placeholder: 'Type a message...'
    }) as HTMLTextAreaElement;
    
    this.inputEl.onkeydown = (e: Event) => {
      const ke = e as KeyboardEvent;
      if (ke.key === 'Enter' && !ke.shiftKey) {
        e.preventDefault();
        this.sendMessage();
      }
    };

    const sendBtn = inputArea.createEl('button', { 
      cls: 'opencode-send-btn',
      text: 'Send'
    });
    sendBtn.onclick = () => this.sendMessage();
  }
}
