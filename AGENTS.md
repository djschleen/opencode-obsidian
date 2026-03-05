# AGENTS.md - OpenCode Sidebar Plugin

This file provides guidelines for agentic coding agents operating in this repository.

## Project Overview

An Obsidian plugin that embeds opencode as an AI chat assistant in the sidebar, allowing users to chat with opencode about their current note or entire vault.

## Build Commands

```bash
# Build the plugin (compiles TypeScript)
make build
# or: npm run build

# Watch mode for development
make dev
# or: npm run dev

# Build and install to Obsidian plugins folder
make install

# Clean dist folder
make clean
```

### Manual Commands

```bash
# Compile TypeScript
npx tsc

# Watch mode
npx tsc -w

# Type check without emitting
npx tsc --noEmit
```

## Code Style Guidelines

### TypeScript Conventions

- **Strict TypeScript**: All code must pass `tsc --noEmit` with no errors
- **No implicit any**: Always type function parameters and return values
- **Use interfaces**: Define structured types with interfaces, not inline types
- **Null handling**: Use `null` for nullable types, check for null before access

### Naming Conventions

- **Classes**: PascalCase (e.g., `OpenCodeSidebar`, `ProcessManager`)
- **Interfaces**: PascalCase with descriptive names (e.g., `OpenCodeSettings`)
- **Methods**: camelCase (e.g., `startServer`, `sendMessage`)
- **Private members**: Prefix with underscore not required; use `private` keyword
- **Constants**: SCREAMING_SNAKE_CASE for compile-time constants (e.g., `DEFAULT_SETTINGS`)

### Import Organization

Order imports as follows:
1. External libraries (Obsidian, Node.js)
2. Blank line
3. Local imports (relative paths)

```typescript
// External
import { App, Plugin, PluginSettingTab, Setting, View, WorkspaceLeaf } from 'obsidian';
import { spawn, ChildProcess } from 'child_process';

// Local (if any)
import { SomeLocalModule } from './some-local-module';
```

### File Organization

- **Single main file**: This project uses `src/main.ts` for all plugin code
- **Class order**: Main plugin class first, then supporting classes
- **Interface definitions**: At top of file, before any class definitions
- **Constants**: Define after imports, before classes

### Error Handling

- **Async/await**: Use try-catch for async operations
- **User feedback**: Display errors in the UI, don't just log to console
- **Graceful degradation**: Plugin should handle missing dependencies (e.g., opencode CLI) gracefully

```typescript
try {
  await this.processManager.start();
} catch (error) {
  console.error('Failed to start OpenCode server:', error);
  if (this.sidebarView) {
    this.sidebarView.setError('Failed to start OpenCode server. Check that opencode is installed.');
  }
}
```

### Obsidian Plugin Patterns

- **Plugin class**: Extend `Plugin` base class, implement `onload()` method
- **Settings tab**: Extend `PluginSettingTab` for plugin configuration UI
- **Views**: Extend `View` class for custom views (like the sidebar)
- **Lifecycle**: Use `onload()` for setup, `onunload()` for cleanup

### DOM Manipulation

- Use Obsidian's element creation methods:
  ```typescript
  containerEl.createEl('div', { cls: 'my-class', text: 'content' });
  containerEl.createDiv({ cls: 'another-class' });
  ```
- Use `addClass()` / `removeClass()` for CSS classes
- Event handlers use native DOM events (e.g., `onclick`, `onkeydown`)

### CSS Styling

- Use Obsidian CSS variables for theming:
  - `--background-primary`, `--background-secondary`
  - `--text-normal`, `--text-muted`, `--text-error`
  - `--interactive-accent`, `--interactive-accent-hover`
  - `--background-modifier-border`, `--background-modifier-hover`
- Scope styles with class prefixes (e.g., `.opencode-sidebar-container`)
- Inline styles registered via `this.addStyle()` in the plugin class

## Project Structure

```
.
├── src/
│   └── main.ts         # All plugin code
├── dist/               # Compiled output
├── manifest.json       # Plugin metadata
├── package.json        # npm config
├── tsconfig.json       # TypeScript config
└── Makefile           # Build automation
```

## Dependencies

- **obsidian**: ^1.12.3 - Obsidian API types
- **typescript**: ^5.9.3 - TypeScript compiler
- **@types/node**: Node.js type definitions
- **esbuild**: Bundler (available but not actively used)

## Key Patterns

### Process Management

The plugin spawns `opencode serve` as a child process:
- Use `spawn()` from `child_process`
- Handle stdout/stderr for logging
- Implement health check before marking ready

### API Communication

HTTP client talks to opencode server:
- Base URL: `http://localhost:<port>`
- Key endpoints:
  - `GET /global/health` - Server health check
  - `POST /session` - Create new session
  - `POST /session/:id/message` - Send message

### View Rendering

Views should implement:
- `getViewType()`: Return unique string identifier
- `getDisplayText()`: Return display title
- `onOpen()`: Called when view opens
- `onClose()`: Called when view closes
- Private `render()` method for UI updates

## Testing

This project does not currently have automated tests. When adding tests:
- Use Jest or Vitest for unit tests
- Place tests in `src/__tests__/` or `tests/` directory
- Test files should match `*.test.ts` or `*.spec.ts` pattern
- Run single test: `npx jest --testPathPattern=<pattern>`
