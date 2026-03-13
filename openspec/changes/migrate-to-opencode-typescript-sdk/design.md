## Context

The current implementation directly interacts with the OpenCode server's HTTP endpoints. This involves manual construction of `fetch` requests, URL management, and hand-written TypeScript interfaces for API data structures. This approach is brittle and requires significant effort to maintain as the OpenCode API evolves.

## Goals / Non-Goals

**Goals:**
- Decouple the plugin's core logic from the specifics of the OpenCode API protocol.
- Centralize all API interactions into a single, SDK-based service.
- Leverage the SDK's built-in type safety to catch errors at compile time.
- Simplify the process of adding new API interactions in the future.

**Non-Goals:**
- Changing any UI or user-facing functionality.
- Modifying the existing application state management.
- Introducing any new features beyond the SDK migration.

## Decisions

1.  **SDK Client Initialization**:
    *   **Decision**: A single, shared instance of the OpenCode SDK client will be instantiated in the main `OpenCodeSidebar` plugin class.
    *   **Rationale**: This avoids unnecessary object creation and provides a single point of configuration for the API client (e.g., setting the server URL). The client can be passed down to views and other components that need it.
    *   **Alternatives Considered**: Creating a new client instance for each view. This was rejected as it would be less efficient and harder to manage configuration.

2.  **API Service Layer**:
    *   **Decision**: A new class, `OpenCodeService`, will be created to wrap the SDK client. This service will expose high-level methods that the rest of the application can use (e.g., `sendMessage`, `getSession`).
    *   **Rationale**: This abstracts the SDK's specifics away from the rest of the application, making it easier to swap out the SDK or mock the API for testing in the future.
    *   **Alternatives Considered**: Allowing views and other components to directly call the SDK client. This was rejected as it would tightly couple the application to the SDK's specific API.

3.  **Type Migration**:
    *   **Decision**: All hand-written interfaces for API objects will be replaced with the corresponding types exported by the `@opencode/sdk`.
    *   **Rationale**: This is the primary benefit of the SDK, providing authoritative and always-up-to-date type definitions.
    *   **Alternatives Considered**: Continuing to use a mix of hand-written and SDK types. This was rejected as it would be confusing and defeat the purpose of the migration.

## Risks / Trade-offs

- **Risk**: The SDK may have a different API shape or behavior than the current direct `fetch` calls.
  - **Mitigation**: The `OpenCodeService` layer will be used to adapt the SDK's interface to what the application expects. Thorough testing will be required to ensure no regressions.
- **Risk**: The new SDK dependency could increase the plugin's bundle size.
  - **Mitigation**: We will analyze the bundle size before and after the migration. If the increase is significant, we will investigate tree-shaking or other bundle optimization techniques.
