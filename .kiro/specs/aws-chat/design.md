# aws-chat Design

> **Note:** This is a historical development specification. The implementation may have evolved since this was written.

## Overview
Single-file Node.js CLI application. No build step, no bundler, no framework. Run directly with `node awschat.js`.

## File Structure
```
aws-chat/
├── awschat.js              # entire application
├── package.json            # dependencies only
├── conversations/          # gitignored
│   ├── solar-power.md      # human-readable log
│   ├── solar-power.json    # structured message history
│   └── ...
└── .kiro/
    └── specs/aws-chat/
        ├── requirements.md
        ├── design.md
        └── tasks.md
```

## Dependencies
- `@aws-sdk/client-bedrock-runtime` — Bedrock ConverseStreamCommand
- `@aws-sdk/credential-providers` — fromIni() for named AWS profile

Node.js built-ins used: `fs`, `path`, `readline`

## Model Map
```js
const MODELS = {
  'nova-micro': 'amazon.nova-micro-v1:0',
  'nova-lite':  'amazon.nova-lite-v1:0',
  'nova-pro':   'amazon.nova-pro-v1:0',
};
const DEFAULT_MODEL = 'nova-lite';
```

## Application Flow

### 1. Parse Arguments
```
node awschat.js <conversation> [--model <alias>]
```
- `process.argv[2]` — conversation name (required)
- `--model` flag — optional, defaults to `nova-lite`
- Validation errors exit with `process.exit(1)`

### 2. Resolve File Paths
```js
const CONVERSATIONS_DIR = path.join(__dirname, 'conversations');
const mdPath  = path.join(CONVERSATIONS_DIR, `${name}.md`);
const jsonPath = path.join(CONVERSATIONS_DIR, `${name}.json`);
```
Create `conversations/` dir if it does not exist.

### 3. Load or Create Conversation
**New conversation** — `jsonPath` does not exist:
- Print `New conversation: <name>`
- Initialize `messages = []`
- Create empty `.md` file with `# <name>` header
- Create `.json` file with `[]`

**Existing conversation** — `jsonPath` exists:
- Read and parse `.json` into `messages[]`
- Find last user/assistant pair and display:
  ```
  Prompt: <last user text>
  <model-alias>: <last assistant text>
  ```
- The model alias is stored on each assistant entry in the JSON

### 4. JSON Message Format
The `.json` file stores an array of message objects:
```json
[
  { "role": "user",      "content": [{ "text": "what is solar efficiency?" }] },
  { "role": "assistant", "content": [{ "text": "Modern panels achieve..." }], "model": "nova-lite" }
]
```
The `model` field on assistant messages is app metadata (not sent to Bedrock). Before sending to Bedrock, the messages array is mapped to strip the `model` field so only `role` and `content` are sent.

### 5. Readline Loop
```js
const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
function prompt() { rl.question('> ', handleInput); }
```
- Empty input → call `prompt()` again
- `exit` → `rl.close()` and return (silent exit)
- Any other input → call `sendMessage(input)`

### 6. Send Message
```js
async function sendMessage(userText) {
  // 1. append user message to messages[]
  // 2. build Bedrock-safe messages array (strip 'model' field)
  // 3. send ConverseStreamCommand
  // 4. stream response to stdout
  // 5. save exchange to .md and .json
  // 6. call prompt() again
}
```

### 7. Bedrock Client
```js
import { BedrockRuntimeClient, ConverseStreamCommand } from '@aws-sdk/client-bedrock-runtime';
import { fromIni } from '@aws-sdk/credential-providers';

const client = new BedrockRuntimeClient({
  region: 'us-east-1',
  credentials: fromIni({ profile: profileName }),
});
```

The `profileName` variable is parsed from the `--profile` command-line flag (defaults to `'default'` if not provided). This allows users to specify which AWS credentials profile to use.

### 8. Streaming
```js
const command = new ConverseStreamCommand({
  modelId: MODELS[modelAlias],
  messages: bedrockMessages,
  inferenceConfig: { maxTokens: 4096 },
});

const response = await client.send(command);
process.stdout.write(`${modelAlias}: `);
let fullText = '';

for await (const chunk of response.stream) {
  if (chunk.contentBlockDelta?.delta?.text) {
    const text = chunk.contentBlockDelta.delta.text;
    process.stdout.write(text);
    fullText += text;
  }
}
process.stdout.write('\n');
```

### 9. Save Exchange
**Append to `.md`:**
```markdown
## 2026-07-07T14:23:00.000Z
Prompt: what is solar efficiency?

nova-lite: Modern panels achieve 20-23%...

```

**Update `.json`:**
- Push user message object to `messages[]`
- Push assistant message object (with `model` field) to `messages[]`
- Write full `messages[]` array back to `.json`

### 10. Error Handling
Wrap `client.send()` in try/catch:
- Network/credential errors → print `Error: Cannot reach AWS. Check your credentials and network.` and `process.exit(1)`
- Bedrock API errors → print `Error: <err.message>` and `process.exit(1)`

## Data Flow Diagram
```
startup
  │
  ├─ validate args ──────────────────────────► exit(1) on bad args
  │
  ├─ load/create conversation files
  │
  ├─ show resume summary (if existing)
  │
  └─ readline loop
       │
       ├─ "exit" ──────────────────────────► silent exit
       │
       ├─ empty ──────────────────────────► re-prompt
       │
       └─ user text
            │
            ├─ build messages array
            ├─ ConverseStreamCommand ──────► exit(1) on error
            ├─ stream to stdout
            ├─ append to .md
            ├─ update .json
            └─ re-prompt
```
