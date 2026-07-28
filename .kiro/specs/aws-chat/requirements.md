# aws-chat Requirements

> **Note:** This is a historical development specification. The implementation may have evolved since this was written.

## Overview
A local terminal-based AI chat application that uses Amazon Nova foundation models via the Amazon Bedrock Converse streaming API. Conversations are stored locally in human-readable files. The app works in any macOS terminal including VS Code and Kiro integrated terminals.

## Requirements

### REQ-1: Startup
- The app is launched with `node awschat.js <conversation-name> [--model <model-alias>]`
- The `conversation-name` argument is required. If omitted, exit with: `Error: conversation parameter required`
- If `--model` is not provided, default to `nova-lite`
- Valid model aliases: `nova-micro`, `nova-lite`, `nova-pro`
- If an invalid model alias is provided, exit with: `Error: invalid model. Valid options: nova-micro, nova-lite, nova-pro`

### REQ-2: Conversation Files
- All conversations are stored in `conversations/` directory relative to the project root
- Each conversation uses two files:
  - `<name>.md` — human-readable log, append-only, never parsed by the app
  - `<name>.json` — structured message history, read and written by the app
- Both files are gitignored
- The `conversations/` directory is created automatically if it does not exist

### REQ-3: New Conversation
- If `<name>.json` does not exist, create both files and print: `New conversation: <name>`
- Drop the user straight into the `> ` prompt

### REQ-4: Resuming a Conversation
- If `<name>.json` exists, load the full message history
- Display the last prompt and response before showing the `> ` prompt:
  ```
  Prompt: <last user message>
  nova-lite: <last assistant response>
  ```
- The model label uses the alias of the model that produced that response (stored in the JSON)

### REQ-5: User Input
- Display a `> ` prompt and wait for single-line input using readline
- If the user types `exit`, exit silently with no output
- Empty input should re-display the prompt without calling the API

### REQ-6: Sending a Message
- Build the full message array from conversation history plus the new user message
- Send to Bedrock using `ConverseStreamCommand` with the selected model ID
- AWS credentials are loaded using the configured profile (specified via `--profile` flag or defaulting to `'default'`) and region `us-east-1`
- No system prompt is sent

### REQ-7: Streaming Response
- Stream the response to stdout word-by-word as chunks arrive using `process.stdout.write`
- Print a newline after the stream completes
- Prefix the response with the model label: `nova-lite: ` (printed before streaming begins)

### REQ-8: Saving the Exchange
- After streaming completes, append to `<name>.md`:
  ```
  ## <ISO timestamp>
  Prompt: <user message>

  nova-lite: <full response text>

  ```
- Append the user message and assistant response to `<name>.json` message history
- Store the model alias alongside each assistant message in the JSON

### REQ-9: Error Handling
- If AWS credentials fail or the service is unreachable, print: `Error: Cannot reach AWS. Check your credentials and network.` and exit
- If Bedrock returns an API error, print: `Error: <message>` and exit

### REQ-10: Model IDs
| Alias | Bedrock Model ID |
|---|---|
| nova-micro | amazon.nova-micro-v1:0 |
| nova-lite | amazon.nova-lite-v1:0 |
| nova-pro | amazon.nova-pro-v1:0 |


