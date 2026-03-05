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
make install
```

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
| Server Port | 5170 | Port for OpenCode server |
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
│  └──────────────────│─────────────────────────┘   │
│                     │                             │
│                     ▼                             │
│         ┌─────────────────────┐                  │
│         │  opencode serve     │                  │
│         │  (localhost:5170)  │                  │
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
