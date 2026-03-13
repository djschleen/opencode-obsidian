# Contributing to OpenCode Sidebar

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

### Components

- **UI Layer**: Obsidian View that renders the chat interface
- **Process Manager**: Spawns and manages the `opencode serve` child process
- **HTTP API Client**: Communicates with the OpenCode server via REST API

### Key Endpoints

- `GET /global/health` - Server health check
- `POST /session` - Create new session
- `POST /session/:id/message` - Send message

## Development

### Build Commands

```bash
# Build the plugin (compiles TypeScript)
make build

# Watch mode for development
make dev

# Build and install to Obsidian plugins folder
make install

# Clean dist folder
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

## Code Style

- **Strict TypeScript**: All code must pass `tsc --noEmit` with no errors
- **No implicit any**: Always type function parameters and return values
- **Use interfaces**: Define structured types with interfaces, not inline types
- **Null handling**: Use `null` for nullable types, check for null before access

### Naming Conventions

- **Classes**: PascalCase (e.g., `OpenCodeSidebar`, `ProcessManager`)
- **Interfaces**: PascalCase with descriptive names (e.g., `OpenCodeSettings`)
- **Methods**: camelCase (e.g., `startServer`, `sendMessage`)
- **Constants**: SCREAMING_SNAKE_CASE (e.g., `DEFAULT_SETTINGS`)

### Import Organization

```typescript
// External (Obsidian, Node.js)
import { App, Plugin, PluginSettingTab, Setting, View, WorkspaceLeaf } from 'obsidian';
import { spawn, ChildProcess } from 'child_process';

// Local (if any)
import { SomeLocalModule } from './some-local-module';
```

### Error Handling

- Use try-catch for async operations
- Display errors in the UI, don't just log to console
- Implement graceful degradation for missing dependencies

## Style

Use Obsidian CSS variables for theming:

- `--background-primary`, `--background-secondary`
- `--text-normal`, `--text-muted`, `--text-error`
- `--interactive-accent`, `--interactive-accent-hover`
- `--background-modifier-border`, `--background-modifier-hover`

Scope styles with class prefixes (e.g., `.opencode-sidebar-container`).

## Acknowledgments

- [OpenCode](https://opencode.ai) - The AI coding assistant
- [Obsidian](https://obsidian.md) - The note-taking app
