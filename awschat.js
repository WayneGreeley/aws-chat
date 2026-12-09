import { fileURLToPath } from 'url';
import path from 'path';
import fs from 'fs';
import readline from 'readline';
import { BedrockRuntimeClient, ConverseStreamCommand } from '@aws-sdk/client-bedrock-runtime';
import { fromIni } from '@aws-sdk/credential-providers';

const MODELS = {
  'nova-micro': 'amazon.nova-micro-v1:0',
  'nova-lite':  'amazon.nova-lite-v1:0',
  'nova-pro':   'amazon.nova-pro-v1:0',
  'ergo':       'us.amazon.ergo-1.0',
  'ergo-global': 'global.amazon.ergo-1.0',
};

const DEFAULT_MODEL = 'nova-lite';

// --- Argument Parsing ---
const conversationName = process.argv[2];

if (!conversationName) {
  console.error('Error: conversation parameter required');
  process.exit(1);
}

const modelFlagIndex = process.argv.indexOf('--model');
const modelAlias = modelFlagIndex !== -1 ? process.argv[modelFlagIndex + 1] : DEFAULT_MODEL;

if (!MODELS[modelAlias]) {
  console.error('Error: invalid model. Valid options: nova-micro, nova-lite, nova-pro, ergo, ergo-global');
  process.exit(1);
}

const profileFlagIndex = process.argv.indexOf('--profile');
const profileName = profileFlagIndex !== -1 ? process.argv[profileFlagIndex + 1] : 'default';

// --- File Paths ---
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const CONVERSATIONS_DIR = path.join(__dirname, 'conversations');
const mdPath = path.join(CONVERSATIONS_DIR, `${conversationName}.md`);
const jsonPath = path.join(CONVERSATIONS_DIR, `${conversationName}.json`);

// --- Ensure conversations directory exists ---
fs.mkdirSync(CONVERSATIONS_DIR, { recursive: true });

// --- Load or Create Conversation ---
let messages = [];

if (!fs.existsSync(jsonPath)) {
  console.log(`New conversation: ${conversationName}`);
  fs.writeFileSync(mdPath, `# ${conversationName}\n`);
  fs.writeFileSync(jsonPath, '[]');
} else {
  const raw = fs.readFileSync(jsonPath, 'utf-8');
  messages = JSON.parse(raw);
}

// --- Display Resume Summary for Existing Conversations ---
if (messages.length > 0) {
  const lastAssistant = messages.findLast(m => m.role === 'assistant');
  const lastUser = messages.findLast(m => m.role === 'user');

  if (lastUser && lastAssistant) {
    console.log(`Prompt: ${lastUser.content[0].text}`);
    console.log(`${lastAssistant.model}: ${lastAssistant.content[0].text}`);
    console.log();
  }
}

// --- Bedrock Client ---
const client = new BedrockRuntimeClient({
  region: 'us-east-1',
  credentials: fromIni({ profile: profileName }),
});

// --- Bedrock-safe message helper ---
function toBedrockMessages(msgs) {
  return msgs.map(({ role, content }) => ({ role, content }));
}

// --- Send Message: Part 1 - Build and Send ---
async function sendMessage(userText) {
  const userMessage = { role: 'user', content: [{ text: userText }] };
  messages.push(userMessage);

  const bedrockMessages = toBedrockMessages(messages);

  // Set max tokens based on model capabilities
  const maxTokens = MODELS[modelAlias].includes('ergo') ? 128000 : 4096;

  const command = new ConverseStreamCommand({
    modelId: MODELS[modelAlias],
    messages: bedrockMessages,
    inferenceConfig: { maxTokens: maxTokens },
    system: [{ text: 'You are a helpful assistant.' }],
  });

  let response;
  try {
    response = await client.send(command);
  } catch (err) {
    console.error('Error: Cannot reach AWS. Check your credentials and network.');
    process.exit(1);
  }

  // --- Part 2: Stream Output ---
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

  // --- Part 3: Save the Exchange ---
  const timestamp = new Date().toISOString();
  const mdBlock = `## ${timestamp}\nPrompt: ${userText}\n\n${modelAlias}: ${fullText}\n\n`;
  fs.appendFileSync(mdPath, mdBlock);

  const assistantMessage = { role: 'assistant', content: [{ text: fullText }], model: modelAlias };
  messages.push(assistantMessage);

  fs.writeFileSync(jsonPath, JSON.stringify(messages, null, 2));
}

// --- Readline Prompt Loop ---
const rl = readline.createInterface({ input: process.stdin, output: process.stdout });

async function handleInput(input) {
  const trimmed = input.trim();
  if (trimmed === '') {
    prompt();
    return;
  }
  if (trimmed === 'exit') {
    rl.close();
    return;
  }
  await sendMessage(trimmed);
  prompt();
}

function prompt() {
  rl.question('> ', handleInput);
}

// --- Start the app ---
prompt();
