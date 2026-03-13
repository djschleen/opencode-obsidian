## Context

The OpenCode Sidebar plugin displays chat messages from the OpenCode ACP agent. Currently, only final agent messages are shown. The ACP protocol sends `agent_thought_chunk` notifications during processing, but these are logged to console only and not displayed to users.

The change requires UI updates to display thoughts and state management to track thinking status.

## Goals / Non-Goals

**Goals:**
- Display agent thinking/thoughts in real-time as they arrive
- Show visual "thinking" indicator when agent is processing
- Store thoughts in message history for context
- Add user preference to enable/disable thought display

**Non-Goals:**
- Streaming partial message display (that's already handled)
- Terminal output display (different from thoughts)
- Tool call visualization (separate feature)

## Decisions

### 1. Thought Storage in Message History
**Decision:** Store thoughts as a separate array in each assistant message, not interleaved with the main message content.

**Rationale:** Keeps UI rendering simple while preserving thought context. Users can expand thoughts to see reasoning.

**Alternative considered:** Interleave thoughts inline - rejected because it complicates rendering and makes it harder to distinguish final content from thinking.

### 2. UI Rendering Approach
**Decision:** Show thoughts in a collapsible section below the main message content, with a muted/gray color scheme.

**Rationale:** Follows common chat UI patterns (like Claude, ChatGPT). Collapsible by default to not overwhelm users who just want the answer.

### 3. State Management
**Decision:** Track `isThinking` state in the view component, reset on each new message send.

**Rationale:** Simple and sufficient for the sidebar use case. No need for global state management.

## Risks / Trade-offs

- **[Risk]** Thoughts arriving after message marked complete
  - **Mitigation:** Handle late-arriving thoughts gracefully, append to existing message if response already rendered

- **[Risk]** Large thought content overwhelming UI
  - **Mitigation:** Collapsible by default, character limit for display with "show more" option

- **[Risk]** User preference not persisted
  - **Mitigation:** Store in existing settings mechanism alongside other preferences

- **[Risk]** ACP notification parsing errors breaking message display
  - **Mitigation:** Thought parsing errors logged but don't affect main message rendering
