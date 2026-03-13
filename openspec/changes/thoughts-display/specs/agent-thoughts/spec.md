## ADDED Requirements

### Requirement: Agent thoughts SHALL be displayed in the chat UI
The system SHALL display agent thought content received via `agent_thought_chunk` notifications to help users understand the agent's reasoning process.

#### Scenario: Thoughts displayed while processing
- **WHEN** the agent sends `agent_thought_chunk` notifications during message processing
- **THEN** the thought content SHALL appear in the chat UI in a visually distinct section

### Requirement: Thoughts SHALL be stored in message history
The system SHALL store thought content alongside assistant messages to preserve context for future reference.

#### Scenario: Thoughts preserved after response
- **WHEN** an assistant message is completed
- **THEN** the associated thoughts SHALL be stored in the message history

### Requirement: Thoughts SHALL be collapsible
The system SHALL allow users to collapse the thoughts section to focus on final messages.

#### Scenario: User collapses thoughts
- **WHEN** user clicks the collapse toggle on thoughts section
- **THEN** the thoughts content SHALL be hidden and a "Show thoughts" indicator SHALL appear

### Requirement: Thoughts SHALL respect user preference
The system SHALL honor the user's display preference for showing thoughts.

#### Scenario: User disables thoughts
- **WHEN** the user has disabled thoughts in settings
- **THEN** thought content SHALL NOT be displayed even when received from the agent
