# aws-chat Tasks

> **Note:** This is a historical development specification. The implementation may have evolved since this was written.

## Task 1: Initialize the project ✅
- [x] Run `npm init -y` in the project root
- [x] Add `"type": "module"` to `package.json` so ES module imports work
- [x] Install `@aws-sdk/client-bedrock-runtime` with exact version
- [x] Install `@aws-sdk/credential-providers` with exact version
- [x] Verify both packages appear in `package.json` dependencies

## Task 2: Create the gitignore ✅
- [x] Create `.gitignore` in the project root
- [x] Add `conversations/` to `.gitignore`
- [x] Add `node_modules/` to `.gitignore`

## Task 3: Create `awschat.js` with the model map ✅
- [x] Create `awschat.js` in the project root
- [x] Add the ES module import for `path` and `fs` (node built-ins)
- [x] Add the ES module import for `readline`
- [x] Add the ES module import for `BedrockRuntimeClient` and `ConverseStreamCommand`
- [x] Add the ES module import for `fromIni`
- [x] Define the `MODELS` constant object mapping aliases to Bedrock model IDs
- [x] Define the `DEFAULT_MODEL` constant as `'nova-lite'`

## Task 4: Parse and validate command-line arguments ✅
- [x] Read `process.argv[2]` as the conversation name
- [x] If conversation name is missing, print `Error: conversation parameter required` and call `process.exit(1)`
- [x] Read `process.argv` for a `--model` flag followed by a value
- [x] If `--model` is not provided, use `DEFAULT_MODEL`
- [x] If the model alias is not a key in `MODELS`, print `Error: invalid model. Valid options: nova-micro, nova-lite, nova-pro` and call `process.exit(1)`

## Task 5: Resolve file paths ✅
- [x] Define `CONVERSATIONS_DIR` as `path.join` of `__dirname` (use `import.meta.url` for ESM) and `'conversations'`
- [x] Define `mdPath` as `path.join(CONVERSATIONS_DIR, name + '.md')`
- [x] Define `jsonPath` as `path.join(CONVERSATIONS_DIR, name + '.json')`

## Task 6: Create conversations directory if it does not exist ✅
- [x] Use `fs.mkdirSync(CONVERSATIONS_DIR, { recursive: true })` to create the directory

## Task 7: Load or create conversation files ✅
- [x] Check if `jsonPath` exists using `fs.existsSync`
- [x] If it does NOT exist, print `New conversation: <name>`
- [x] If it does NOT exist, write `# <name>\n` to `mdPath` using `fs.writeFileSync`
- [x] If it does NOT exist, write `[]` to `jsonPath` using `fs.writeFileSync`
- [x] If it does NOT exist, set `messages` to an empty array `[]`
- [x] If it DOES exist, read `jsonPath` with `fs.readFileSync` and parse with `JSON.parse` into `messages`

## Task 8: Display resume summary for existing conversations ✅
- [x] After loading an existing conversation, find the last assistant message in `messages`
- [x] Find the user message immediately before that assistant message
- [x] Print `Prompt: <last user message text>`
- [x] Print `<model alias stored on assistant message>: <last assistant message text>`
- [x] Print a blank line after the summary

## Task 9: Create the Bedrock client ✅
- [x] Instantiate `BedrockRuntimeClient` with `region: 'us-east-1'`
- [x] Pass `credentials: fromIni({ profile: profileName })` to the client, where `profileName` is parsed from command-line arguments

## Task 10: Create a helper function to build Bedrock-safe messages ✅
- [x] Define a function `toBedrockMessages(messages)`
- [x] Map over `messages` and return only `role` and `content` for each item
- [x] This strips the `model` metadata field so Bedrock does not receive it

## Task 11: Create the `sendMessage` async function — part 1: build and send ✅
- [x] Define `async function sendMessage(userText)`
- [x] Create a user message object: `{ role: 'user', content: [{ text: userText }] }`
- [x] Push the user message object onto `messages`
- [x] Call `toBedrockMessages(messages)` to get the clean array for Bedrock
- [x] Create a `ConverseStreamCommand` with `modelId`, `messages` (clean array), and `inferenceConfig: { maxTokens: 4096 }`
- [x] Wrap the `client.send(command)` call in a `try/catch`
- [x] In the `catch` block, print `Error: Cannot reach AWS. Check your credentials and network.` and call `process.exit(1)`

## Task 12: Create the `sendMessage` async function — part 2: stream output ✅
- [x] After a successful `client.send`, print `<modelAlias>: ` using `process.stdout.write` (no newline)
- [x] Declare a `fullText` variable as an empty string
- [x] Use `for await` to iterate over `response.stream`
- [x] Inside the loop, check if `chunk.contentBlockDelta?.delta?.text` exists
- [x] If it does, write it to stdout with `process.stdout.write` and append it to `fullText`
- [x] After the loop ends, write a newline with `process.stdout.write('\n')`

## Task 13: Create the `sendMessage` async function — part 3: save the exchange ✅
- [x] Build the ISO timestamp string with `new Date().toISOString()`
- [x] Build the markdown block:
  ```
  ## <timestamp>\nPrompt: <userText>\n\n<modelAlias>: <fullText>\n\n
  ```
- [x] Append the markdown block to `mdPath` using `fs.appendFileSync`
- [x] Create the assistant message object: `{ role: 'assistant', content: [{ text: fullText }], model: modelAlias }`
- [x] Push the assistant message object onto `messages`
- [x] Write the full updated `messages` array to `jsonPath` using `fs.writeFileSync` and `JSON.stringify` with 2-space indent

## Task 14: Create the readline prompt loop ✅
- [x] Create a `readline.Interface` with `input: process.stdin` and `output: process.stdout`
- [x] Define a function `prompt()` that calls `rl.question('> ', handleInput)`
- [x] Define `async function handleInput(input)`
- [x] Trim the input string
- [x] If trimmed input is empty, call `prompt()` and return
- [x] If trimmed input is `'exit'`, call `rl.close()` and return
- [x] Otherwise, call `await sendMessage(trimmedInput)` then call `prompt()`

## Task 15: Start the app ✅
- [x] Call `prompt()` at the bottom of the file to start the loop

## Task 16: Write a test for argument validation ✅
- [x] Create `awschat.test.js` in the project root
- [x] Write a test: Given no arguments, When the app runs, Then it exits with code 1 and prints `Error: conversation parameter required`
- [x] Write a test: Given an invalid model alias, When the app runs, Then it exits with code 1 and prints the invalid model error message
- [x] Run the tests and confirm they pass

## Task 17: Manual smoke test ✅
- [x] Verify `node awschat.js` prints the missing conversation error
- [x] Verify `node awschat.js test --model badmodel` prints the invalid model error
- [x] Verify `node awschat.js hello` creates `conversations/hello.md` and `conversations/hello.json`
- [x] Verify `conversations/` is listed in `.gitignore`
- [x] Send one message and verify it streams to the terminal (requires AWS credentials)
- [x] Verify `conversations/hello.md` contains the formatted exchange (requires AWS credentials)
- [x] Verify `conversations/hello.json` contains the message history with `model` field on assistant message (requires AWS credentials)
- [x] Run `node awschat.js hello` again and verify the last exchange is displayed before the prompt (requires AWS credentials)
