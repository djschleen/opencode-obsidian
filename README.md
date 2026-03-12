# 🚧 OpenCode Sidebar

> **This plugin is in active development** - Breaking changes may occur until v1.0.0

An Obsidian plugin that embeds [OpenCode](https://opencode.ai) as an AI chat assistant in the sidebar, allowing you to chat with OpenCode about your current note or entire vault.

## Features

- **Chat with OpenCode** - AI-powered coding assistant directly in your Obsidian sidebar
- **Flexible Context** - Choose between current note, a specific note, or the entire vault
- **Session Persistence** - Conversations persist across Obsidian sessions via OpenCode's server
- **Customizable Settings** - Configure port, auto-start, default context mode, and OpenCode path

## Installation

### From Release (Recommended)

1. Download the latest release zip from the [Releases page](https://github.com/djschleen/opencode-obsidian/releases)
2. Extract the zip to `YourVault/.obsidian/plugins/opencode-sidebar/`
3. Enable the plugin in Obsidian Settings → Plugins

### From Source

```bash
git clone git@github.com:djschleen/opencode-obsidian.git
cd opencode-obsidian
npm install
# Optional: Set your vault location for easier installation
export OBSIDIAN_VAULT_LOCATION="/path/to/your/vault"
make install
```

> [!TIP]
> Setting the `OBSIDIAN_VAULT_LOCATION` environment variable allows `make install` to copy the plugin directly into your active vault. If not set, it defaults to `~/.obsidian/plugins/`.

Then enable the plugin in Obsidian Settings → Plugins.

## Requirements

- [OpenCode CLI](https://opencode.ai) installed and in your PATH
- Obsidian 1.0.0 or later

## Usage

1. Click the 🤖 icon in the sidebar ribbon to open the OpenCode chat
2. Select your context mode:
   - **Current Note** - Chat about the currently open note
   - **Entire Vault** - Chat about your whole vault (OpenCode will search as needed)
3. Type a message and press Enter or click Send
4. Toggle between context modes using the dropdown

### Settings

Access via **Settings → Plugins → OpenCode Sidebar**:

| Setting | Default | Description |
|---------|---------|-------------|
| Server Port | 4096 | Port for OpenCode server |
| Auto-start Server | true | Start server when Obsidian opens |
| Default Context | Current Note | Initial context mode |
| OpenCode Path | opencode | Path to OpenCode binary |

## Architecture

```
┌─────────────────────────────────────────────────┐
│                  Obsidian                       │
│  ┌─────────────────────────────────────────┐   │
│  │         OpenCode Sidebar Plugin          │   │
│  │  ┌─────────────┐  ┌──────────────────┐   │   │
│  │  │   UI Layer  │  │ Process Manager  │   │   │
│  │  │             │  │  (child process) │   │   │
│  │  └──────┬──────┘  └────────┬─────────┘   │   │
│  │         └────────┬─────────┘              │   │
│  │                  ▼                         │   │
│  │         ┌─────────────────┐               │   │
│  │         │  HTTP API Client │               │   │
│  │         └────────┬─────────┘               │   │
│  │  └──────────────────│─────────────────────────┘   │
│                     │                             │
│                     ▼                             │
│         ┌─────────────────────┐                  │
│         │  opencode serve     │                  │
│         │  (localhost:4096)  │                  │
│         └─────────────────────┘                  │
└─────────────────────────────────────────────────┘
```

## Troubleshooting & Debugging

If you encounter issues like the sidebar being stuck on "Starting OpenCode server...", follow these steps:

### 1. Check the Developer Console
Open the Obsidian Developer Tools to see detailed logs and error messages:
- **Windows/Linux**: `Ctrl` + `Shift` + `I`
- **macOS**: `Cmd` + `Option` + `I`

The plugin logs all server startup events, process output, and API errors with the prefix `OpenCode:`.

### 2. Common Issues

#### Server already running
If you already have `opencode serve` running in a terminal, the plugin will detect it and connect automatically. Ensure the port in Settings matches your running server's port (default: `4096`).

#### Binary not found
Ensure `opencode` is installed and available in your system's `PATH`. If it's installed in a specific location not in your path, provide the full absolute path in the **OpenCode Path** setting (e.g., `/usr/local/bin/opencode`).

#### Port Conflicts
If port `4096` is in use by another application, change the **Server Port** in the plugin settings to an available port.

#### Stuck on "Starting..."
Check the console. If you see `OpenCode (stderr): error: ...`, it means the CLI failed to start. Common reasons include:
- Invalid directory permissions.
- CLI requires authentication (run `opencode auth` in your terminal first).
- Port already bound to a non-OpenCode process.

### 3. Manual Server Start
If the plugin fails to start the server automatically, you can start it manually in your terminal:
```bash
opencode serve --port 4096
```

The plugin will detect the manually started server and transition to the chat view.

## Architecture

```
┌─────────────────────────────────────────────────┐
│                  Obsidian                       │
│  ┌─────────────────────────────────────────┐   │
│  │         OpenCode Sidebar Plugin          │   │
│  │  ┌─────────────┐  ┌──────────────────┐   │   │
│  │  │   UI Layer  │  │ Process Manager  │   │   │
│  │  │             │  │  (child process) │   │   │
│  │  └──────┬──────┘  └────────┬─────────┘   │   │
│  │         └────────┬─────────┘              │   │
│  │                  ▼                         │   │
│  │         ┌─────────────────┐               │   │
│  │         │  HTTP API Client │               │   │
│  │         └────────┬─────────┘               │   │
│  └──────────────────│─────────────────────────┘   │
│                     │                             │
│                     ▼                             │
│         ┌─────────────────────┐                  │
│         │  opencode serve     │                  │
│         │  (localhost:4096)  │                  │
│         └─────────────────────┘                  │
└─────────────────────────────────────────────────┘
```

## Development

```bash
# Build the plugin
make build

# Watch mode for development
make dev

# Build and install to Obsidian
make install

# Clean build artifacts
make clean
```

### Project Structure

```
.
├── src/
│   └── main.ts         # All plugin code
├── dist/               # Compiled output
├── manifest.json       # Plugin metadata
├── package.json        # npm config
├── tsconfig.json       # TypeScript config
├── Makefile           # Build automation
└── AGENTS.md          # Developer guidelines
```

## License

MIT

## Acknowledgments

- [OpenCode](https://opencode.ai) - The AI coding assistant
- [Obsidian](https://obsidian.md) - The note-taking app
