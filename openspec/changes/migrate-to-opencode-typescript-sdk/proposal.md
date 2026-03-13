## Why

This change migrates the plugin from its current direct implementation of the OpenCode API to using the official OpenCode TypeScript SDK. This will improve maintainability, reduce boilerplate code, and ensure compatibility with future API changes.

## What Changes

- Replace direct `fetch` calls to the OpenCode server with methods from the TypeScript SDK.
- Update data models to use types provided by the SDK.
- Refactor the API communication layer to be a thin wrapper around the SDK client.
- Remove hand-written type definitions that are now provided by the SDK.

## Capabilities

### New Capabilities
- `opencode-sdk-integration`: Provides a standardized, type-safe interface for all communication with the OpenCode backend server.

### Modified Capabilities
- None

## Impact

- All files in `src/` that make API calls will be affected.
- The project's dependencies will be updated to include `@opencode/sdk`.
- The build process will need to handle the new dependency.
