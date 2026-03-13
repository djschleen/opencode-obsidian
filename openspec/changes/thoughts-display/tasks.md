## 1. Data Model Updates

- [x] 1.1 Update ChatMessage interface to include thoughts array
- [x] 1.2 Add `showThoughts` field to OpenCodeSettings interface

## 2. ACPClient Updates

- [x] 2.1 Add getter method to expose current thoughts content
- [x] 2.2 Add method to get/set thoughts display preference
- [x] 2.3 Ensure thoughts are cleared on new message send

## 3. UI Implementation

- [x] 3.1 Add CSS styles for thoughts section (muted color, collapsible)
- [x] 3.2 Add thought indicator (three dots/spinner) in message area
- [x] 3.3 Render thoughts content below assistant message
- [x] 3.4 Add collapse/expand toggle for thoughts
- [x] 3.5 Handle late-arriving thoughts gracefully

## 4. Settings Integration

- [x] 4.1 Add "Show thoughts" toggle to plugin settings
- [x] 4.2 Load/save thoughts preference from settings

## 5. State Management

- [x] 5.1 Track `isThinking` state in view component
- [x] 5.2 Reset thinking state on new message send
- [x] 5.3 Clear thoughts buffer when response completes
