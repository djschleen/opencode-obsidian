## 1. Setup

- [x] 1.1 Add the `@opencode/sdk` dependency to `package.json`.
- [x] 1.2 Run `npm install` to install the new dependency.
- [x] 1.3 Configure `tsconfig.json` to correctly resolve the SDK module.

## 2. SDK Integration

- [x] 2.1 Create a new file `src/opencode-service.ts` for the `OpenCodeService` class.
- [x] 2.2 In `main.ts`, import and instantiate the `OpenCodeService`.
- [x] 2.3 In `main.ts`, initialize the OpenCode SDK client and pass it to the `OpenCodeService`.
- [x] 3.1 Refactor the `sendMessage` functionality in `main.ts` to use the `OpenCodeService`.
- [x] 3.2 Refactor the `createSession` functionality in `main.ts` to use the `OpenCodeService`.
- [x] 3.3 Replace all manually defined API types with types from the `@opencode/sdk`.

## 4. Verification

- [x] 4.1 Run the build process to ensure there are no compilation errors.
- [x] 4.2 Manually test the plugin in Obsidian to verify that sending messages and creating new sessions still works correctly.
