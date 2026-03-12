# OpenCode Sidebar Plugin Design

## Overview

An Obsidian plugin that embeds opencode as an AI chat assistant in the sidebar, allowing users to chat with opencode about their current note or entire vault.

## Architecture

```
┌─────────────────────────────────────────────────┐
│                  Obsidian                       │
│  ┌─────────────────────────────────────────┐   │
│  │         OpenCode Sidebar Plugin          │   │
│  │  ┌─────────────┐  ┌──────────────────┐   │   │
│  │  │   UI Layer  │  │ Process Manager  │   │   │
│  │  │  (React)    │  │  (child process) │   │   │
│  │  └──────┬──────┘  └────────┬─────────┘   │   │
│  │         │                  │              │   │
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
│         │  (localhost:4096)   │                  │
│         └─────────────────────┘                  │
└─────────────────────────────────────────────────┘
```

### Components

1. **Backend Process Manager** - Spawns and manages `opencode serve` on port 4096
2. **API Client** - Communicates with opencode server over HTTP REST API
3. **Sidebar UI** - React components for chat interface

## UI Components

### Layout

```
┌────────────────────────────────────┐
│  OpenCode                     ⋮    │  ← Header
├────────────────────────────────────┤
│  Context: [📄 current-note.md ▼]  │  ← Context Dropdown
├────────────────────────────────────┤
│                                    │
│  [Chat messages...]                │
│                                    │
├────────────────────────────────────┤
│  [Input] [Send]                    │
└────────────────────────────────────┘
```

### Components

1. **Header** - Plugin title, menu (settings, restart server, clear session)
2. **Context Dropdown** - Switch between context modes:
   - **Current Note** (default) - auto-detects the active file
   - **Note: filename.md** - dropdown to pick a specific note
   - **Entire Vault** - search across all notes
3. **MessageList** - Scrollable chat history
4. **MessageInput** - Text input with Send button

## Context Injection

| Mode | Behavior |
|------|----------|
| Current Note | Read active file content, inject as context |
| Specific Note | User picks from dropdown, inject that note's content |
| Entire Vault | Pass vault path to opencode, let it search as needed |

## API Integration

### Starting the Server

```typescript
// On plugin load
const serverProcess = spawn('opencode', ['serve', '--port', '4096'], {
  cwd: vaultPath,
  stdio: ['ignore', 'pipe', 'pipe']
});

// Wait for health check
await waitForServer('http://localhost:4096/global/health');
```

### Sending Messages

```typescript
async function sendMessage(sessionId: string, content: string, contextMode: string) {
  const parts = [{ type: 'text', content }];
  
  if (contextMode === 'current') {
    const noteContent = await readActiveFile();
    parts.unshift({ type: 'text', content: `Context from ${activeFile}:\n\n${noteContent}` });
  } else if (contextMode === 'vault') {
    parts.unshift({ type: 'text', content: `Working in vault at ${vaultPath}` });
  } else if (contextMode?.startsWith('note:')) {
    const notePath = contextMode.replace('note:', '');
    const noteContent = await readFile(notePath);
    parts.unshift({ type: 'text', content: `Context from ${notePath}:\n\n${noteContent}` });
  }
  
  const response = await fetch(`http://localhost:4096/session/${sessionId}/message`, {
    method: 'POST',
    body: JSON.stringify({ parts })
  });
  
  return response.json();
}
```

## Session Management

- **Server persistence**: Keep running across Obsidian sessions
- **Session persistence**: Reuse same session ID, conversation history maintained
- **Manual clear**: User can clear session via header menu to start fresh

## Error Handling

| Scenario | Handling |
|----------|----------|
| `opencode` not installed | Show setup instructions in sidebar |
| Server fails to start | Display error, offer "Retry" button |
| Server crashes during use | Detect via health check, auto-restart |
| API returns error | Show error message in chat, allow retry |
| No active file in "Current Note" mode | Show "No file open" placeholder |

## Configuration

- Server port (default: 4096)
- Default context mode
- Model selection (if supported by opencode)

## Settings Page

The plugin exposes settings in **Settings → Plugins → OpenCode Sidebar**:

### General Settings

| Setting | Type | Default | Description |
|---------|------|---------|-------------|
| Server Port | number | 4096 | Port for opencode server |
| Auto-start Server | toggle | true | Start server when Obsidian opens |
| Show in Sidebar | toggle | true | Show sidebar icon on load |

### Context Settings

| Setting | Type | Default | Description |
|---------|------|---------|-------------|
| Default Context | dropdown | "Current Note" | Initial context mode |
| Vault Path | text | (auto-detect) | Override vault path if needed |

### Advanced Settings

| Setting | Type | Default | Description |
|---------|------|---------|-------------|
| OpenCode Path | text | "opencode" | Path to opencode binary |
| Model | dropdown | (default) | Default model to use |
| Custom System Prompt | text | - | Optional system prompt override |

### Settings UI Implementation

```typescript
// manifest.json
{
  "id": "opencode-sidebar",
  "name": "OpenCode Sidebar",
  "version": "0.1.0",
  "author": "Your Name",
  "settings": {
    "defaults": {
      "serverPort": 4096,
      "autoStartServer": true,
      "defaultContext": "current"
    }
  }
}

// Settings registration
addSettingTab(new OpenCodeSettingTab(this.app, this));
```

The settings tab follows Obsidian's standard settings UI pattern with sections for General, Context, and Advanced options.

## Dependencies

- opencode CLI installed on system
- Obsidian API (plugin SDK)
