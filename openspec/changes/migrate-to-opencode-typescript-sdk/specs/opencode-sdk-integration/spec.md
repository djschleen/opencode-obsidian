## ADDED Requirements

### Requirement: SDK Initialization
The system SHALL initialize the OpenCode TypeScript SDK with the correct server URL and any necessary authentication tokens.

#### Scenario: Successful Initialization
- **WHEN** the plugin starts
- **THEN** an instance of the OpenCode SDK client is created and available for use.

### Requirement: Send Message via SDK
The system SHALL use the OpenCode SDK to send a message to the server.

#### Scenario: Successful Message Sending
- **WHEN** the user sends a message through the sidebar UI
- **THEN** the `sendMessage` method of the SDK client is called with the correct session ID and message content.

### Requirement: Create Session via SDK
The system SHALL use the OpenCode SDK to create a new session.

#### Scenario: Successful Session Creation
- **WHEN** a new chat is started
- **THEN** the `createSession` method of the SDK client is called.
