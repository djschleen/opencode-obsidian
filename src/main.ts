import { App, Plugin, PluginSettingTab, Setting, View, WorkspaceLeaf } from 'obsidian';
import { spawn, ChildProcess } from 'child_process';
import { OpenCodeService, ACPClient } from './opencode-service';

interface OpenCodeSettings {
  autoStartServer: boolean;
  defaultContext: 'current' | 'vault';
  vaultPath: string;
  openCodePath: string;
  showThoughts: boolean;
}

const DEFAULT_SETTINGS: OpenCodeSettings = {
  autoStartServer: true,
  defaultContext: 'current',
  vaultPath: '',
  openCodePath: 'opencode',
  showThoughts: true,
};

export default class OpenCodeSidebar extends Plugin {
  settings = DEFAULT_SETTINGS;
  private processManager: ProcessManager | null = null;
  private acpClient: ACPClient | null = null;
  private openCodeService: OpenCodeService | null = null;
  private sidebarView: OpenCodeSidebarView | null = null;
  public isServerReady = false;
  public serverError: string | null = null;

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
      // If it's already open, we detach it (toggle off)
      workspace.detachLeavesOfType('opencode-sidebar');
    } else {
      // Otherwise, open it in the right sidebar
      const leaf = workspace.getRightLeaf(false);
      if (leaf) {
        await leaf.setViewState({ type: 'opencode-sidebar', active: true });
        workspace.revealLeaf(leaf);
      }
    }
  }

  private registerStyles() {
    const styles = `
.opencode-sidebar-container {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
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
  min-height: 0;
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
  flex-shrink: 0;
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

.opencode-message-thoughts {
  margin-top: 8px;
  padding-top: 8px;
  border-top: 1px solid var(--background-modifier-border);
}

.opencode-thoughts-header {
  cursor: pointer;
  font-size: 12px;
  color: var(--text-muted);
}

.opencode-thoughts-toggle {
  color: var(--text-muted);
  font-size: 12px;
}

.opencode-thoughts-toggle:hover {
  color: var(--text-normal);
}

.opencode-thoughts-content {
  margin-top: 8px;
  padding: 8px;
  background-color: var(--background-secondary);
  border-radius: 4px;
  font-size: 12px;
  color: var(--text-muted);
  font-style: italic;
  white-space: pre-wrap;
  word-break: break-word;
}

.opencode-thinking-indicator {
  display: inline-block;
  width: 8px;
  height: 8px;
  margin-right: 8px;
  border-radius: 50%;
  background-color: var(--text-muted);
  animation: opencode-pulse 1.4s infinite ease-in-out both;
}

.opencode-thinking-indicator:nth-child(1) { animation-delay: -0.32s; }
.opencode-thinking-indicator:nth-child(2) { animation-delay: -0.16s; }

@keyframes opencode-pulse {
  0%, 80%, 100% { transform: scale(0); }
  40% { transform: scale(1); }
}
`;
    const styleEl = document.createElement('style');
    styleEl.textContent = styles;
    document.head.appendChild(styleEl);
  }

  async startServer() {
    console.log('OpenCode: Initializing ACP server...');
    
    if (this.processManager) {
      console.log('OpenCode: Process manager already exists, skipping initialization.');
      return;
    }

    const vaultPath = this.settings.vaultPath || (this.app.vault.adapter as any).getBasePath?.() || this.app.vault.getRoot().path;
    console.log(`OpenCode: Starting process with binary: "${this.settings.openCodePath}" in path: "${vaultPath}"`);

    this.processManager = new ProcessManager(
      this.settings.openCodePath,
      vaultPath
    );

    try {
      await this.processManager.start();
      console.log('OpenCode: ACP process started.');
      
      this.acpClient = new ACPClient(this.processManager);
      await this.acpClient.initialize(vaultPath);
      console.log('OpenCode: ACP client initialized.');

      this.openCodeService = new OpenCodeService(this.acpClient);
      
      this.isServerReady = true;
      this.serverError = null;
      if (this.sidebarView) {
        this.sidebarView.setReady(true);
      }
    } catch (error) {
      console.error('OpenCode: Failed to start ACP server:', error);
      this.isServerReady = false;
      this.serverError = `Failed to start OpenCode server: ${error instanceof Error ? error.message : String(error)}`;
      if (this.sidebarView) {
        this.sidebarView.setError(this.serverError);
      }
    }
  }

  async stopServer() {
    if (this.processManager) {
      await this.processManager.stop();
      this.processManager = null;
      this.acpClient = null;
      this.openCodeService = null;
    }
    this.isServerReady = false;
    this.serverError = null;
  }

  getOpenCodeService(): OpenCodeService | null {
    return this.openCodeService;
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
  private openCodePath: string;
  private vaultPath: string;

  constructor(openCodePath: string, vaultPath: string) {
    this.openCodePath = openCodePath;
    this.vaultPath = vaultPath;
  }

  async start(): Promise<void> {
    return new Promise((resolve, reject) => {
      console.log(`OpenCode: Spawning process: ${this.openCodePath} acp`);
      this.process = spawn(this.openCodePath, ['acp'], {
        cwd: this.vaultPath,
        stdio: ['pipe', 'pipe', 'pipe'],
      });

      if (!this.process || !this.process.stdout || !this.process.stderr) {
        console.error('OpenCode: Failed to initialize process streams.');
        reject(new Error('Failed to spawn process'));
        return;
      }

      let startupOutput = '';
      
      this.process.stdout.on('data', (data: Buffer) => {
        const str = data.toString();
        startupOutput += str;
        console.log('OpenCode (stdout):', str.trim());
        
        if (startupOutput.toLowerCase().includes('ready') || startupOutput.toLowerCase().includes('listening')) {
          console.log('OpenCode: Detected ready signal in stdout.');
          resolve();
        }
      });

      this.process.stderr.on('data', (data: Buffer) => {
        const str = data.toString();
        console.error('OpenCode (stderr):', str.trim());
      });

      this.process.on('spawn', () => {
        console.log(`OpenCode: Process spawned successfully with PID: ${this.process?.pid}`);
      });

      this.process.on('error', (error: any) => {
        console.error('OpenCode: Process error:', error);
        if (error.code === 'ENOENT') {
          reject(new Error(`Binary not found: "${this.openCodePath}". Please ensure it is installed and in your PATH, or provide the full absolute path in settings.`));
        } else {
          reject(error);
        }
      });

      this.process.on('exit', (code, signal) => {
        console.log(`OpenCode: Process exited with code ${code} and signal ${signal}`);
        this.process = null;
      });

      // Fail-safe timeout
      setTimeout(() => {
        if (this.process) {
          console.log('OpenCode: Startup timeout reached, assuming process is running and proceeding...');
          resolve();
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

  getStdin(): NodeJS.WritableStream | null {
    return this.process?.stdin || null;
  }

  getStdout(): NodeJS.ReadableStream | null {
    return this.process?.stdout || null;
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

    new Setting(containerEl)
      .setName('Show Thoughts')
      .setDesc('Display agent thinking/thoughts in chat')
      .addToggle((toggle) =>
        toggle
          .setValue(this.plugin.settings.showThoughts)
          .onChange(async (value) => {
            this.plugin.settings.showThoughts = value;
            await this.plugin.saveSettings();
          })
      );

    new Setting(containerEl)
      .setName('Debug Helper')
      .setDesc('Print environment information to console to help diagnose startup issues.')
      .addButton((btn) =>
        btn.setButtonText('Log Debug Info').onClick(() => {
          console.log('--- OpenCode Debug Info ---');
          console.log('Platform:', process.platform);
          console.log('Arch:', process.arch);
          console.log('PATH:', process.env.PATH);
          console.log('Settings Path:', this.plugin.settings.openCodePath);
          console.log('Vault Path:', this.plugin.app.vault.getRoot().path);
          console.log('---------------------------');
        })
      );
  }
}

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  thoughts?: string;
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
  private isThinking = false;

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
    console.log('OpenCode: Sidebar view opening. Current server state:', {
      ready: this.plugin.isServerReady,
      error: this.plugin.serverError
    });
    this.ready = this.plugin.isServerReady;
    this.errorMessage = this.plugin.serverError;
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
    this.isThinking = true;

    this.messages.push({ role: 'assistant', content: '' });
    this.renderMessages();

    try {
      const openCodeService = this.plugin.getOpenCodeService();
      if (!openCodeService) {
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

      const messageToSend = contextInfo ? `${contextInfo}\n\n${content}` : content;
      
      const response = await openCodeService.sendMessage(messageToSend);
      
      this.isThinking = false;
      this.messages.pop();
      this.messages.push({ role: 'assistant', content: response.content, thoughts: response.thoughts });
      this.renderMessages();
    } catch (error) {
      this.isThinking = false;
      this.messages.pop();
      this.messages.push({ 
        role: 'assistant', 
        content: `Error: ${error instanceof Error ? error.message : 'Unknown error'}` 
      });
      this.renderMessages();
    }

    this.isLoading = false;
  }

  private renderMessages() {
    if (!this.messagesContainer) return;
    
    this.messagesContainer.empty();
    
    for (const msg of this.messages) {
      const msgEl = this.messagesContainer.createDiv({
        cls: `opencode-message opencode-message-${msg.role}`
      });
      
      if (msg.role === 'assistant' && !msg.content && this.isThinking) {
        const thinkingEl = msgEl.createDiv({ cls: 'opencode-message-content' });
        thinkingEl.innerHTML = '<span class="opencode-thinking-indicator"></span><span class="opencode-thinking-indicator"></span><span class="opencode-thinking-indicator"></span>';
      } else {
        msgEl.createDiv({ cls: 'opencode-message-content', text: msg.content });
      }

      if (msg.role === 'assistant' && msg.thoughts && this.plugin.settings.showThoughts && msg.thoughts.trim()) {
        const thoughtsEl = msgEl.createDiv({ cls: 'opencode-message-thoughts' });
        const thoughtsHeader = thoughtsEl.createDiv({ cls: 'opencode-thoughts-header' });
        const toggleSpan = thoughtsHeader.createSpan({ text: 'Show thoughts', cls: 'opencode-thoughts-toggle' });
        
        const thoughtsContent = thoughtsEl.createDiv({ cls: 'opencode-thoughts-content', text: msg.thoughts });
        thoughtsContent.hidden = true;
        
        thoughtsHeader.onclick = () => {
          thoughtsContent.hidden = !thoughtsContent.hidden;
          toggleSpan.textContent = thoughtsContent.hidden ? 'Show thoughts' : 'Hide thoughts';
        };
      }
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
