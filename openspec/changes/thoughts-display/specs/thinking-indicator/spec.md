## ADDED Requirements

### Requirement: Thinking indicator SHALL appear during processing
The system SHALL display a visual indicator when the agent is processing a user message.

#### Scenario: Indicator shows during processing
- **WHEN** a user sends a message and the agent begins processing
- **THEN** a thinking/processing indicator SHALL appear in the chat UI

### Requirement: Indicator SHALL disappear on completion
The system SHALL hide the thinking indicator when the agent response is complete.

#### Scenario: Indicator hides on completion
- **WHEN** the agent sends the final response (usage_update or completed notification)
- **THEN** the thinking indicator SHALL be removed from the UI

### Requirement: Indicator SHALL be customizable
The system SHALL allow users to choose different indicator styles or disable it entirely.

#### Scenario: User changes indicator style
- **WHEN** user modifies the thinking indicator setting
- **THEN** the indicator SHALL update to reflect the new style preference
