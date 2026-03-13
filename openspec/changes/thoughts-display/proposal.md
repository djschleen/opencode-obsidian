## Why

Users want to see the agent's thinking process while waiting for responses. Currently, the OpenCode Sidebar only displays final messages, leaving users uncertain about what's happening during longer operations. Seeing thoughts in real-time improves trust and helps users understand agent reasoning.

## What Changes

- Add a "thinking" indicator that shows when the agent is processing
- Display agent thought chunks in a collapsible/expandable section
- Add visual distinction between thoughts (grayed/muted) and final messages
- Store thought content in the message history for context
- Add settings option to enable/disable thought display

## Capabilities

### New Capabilities
- `agent-thoughts`: Display real-time agent thinking/thoughts in the chat UI
- `thinking-indicator`: Show processing state during agent operations

### Modified Capabilities
- (none - new capability only)

## Impact

- **UI**: New CSS classes for thought display, collapsible sections
- **State**: Message history now stores thought content alongside messages
- **Settings**: New toggle for enabling/disabling thought display
- **Service**: ACPClient exposes thought tracking methods already implemented
