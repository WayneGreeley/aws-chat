# aws-chat

A CLI chat application using Amazon Bedrock Nova models with streaming responses.

## Description

aws-chat is a terminal-based AI chat application that lets you have conversations with Amazon Nova foundation models via Amazon Bedrock. All conversations are saved locally in both human-readable markdown and structured JSON formats, making it easy to review and resume past discussions.

## Prerequisites

- **Node.js 22+** — Required for ES modules and modern JavaScript features
- **AWS Account** — With Amazon Bedrock access enabled
- **AWS CLI configured** — With at least one named profile set up

## Installation

1. Clone this repository:
```bash
git clone https://github.com/WayneGreeley/aws-chat.git
cd aws-chat
```

2. Install dependencies:
```bash
npm install
```

## AWS Setup

Configure an AWS profile using the AWS CLI. This profile will be used to authenticate with Amazon Bedrock:

```bash
aws configure --profile myprofile
```

You'll be prompted to enter:
- AWS Access Key ID
- AWS Secret Access Key
- Default region (use `us-east-1` for Bedrock access)
- Default output format

**Note:** Ensure your AWS account has access to Amazon Bedrock and the Nova models are enabled in the `us-east-1` region.

## Usage

### Starting a New Conversation

```bash
node awschat.js <conversation-name> [--model <model-alias>] [--profile <profile-name>]
```

**Arguments:**
- `<conversation-name>` — Required. Name for your conversation (creates files in `conversations/` directory)
- `--model <model-alias>` — Optional. Model to use (default: `nova-lite`)
- `--profile <profile-name>` — Optional. AWS credentials profile (default: `default`)

**Examples:**

```bash
# Start a conversation using default profile and model
node awschat.js solar-power

# Start a conversation with a specific model
node awschat.js coding-help --model nova-pro

# Use a specific AWS profile
node awschat.js work-chat --profile mycompany

# Combine model and profile options
node awschat.js research --model nova-pro --profile personal
```

### Resuming a Conversation

Simply run the same command with an existing conversation name. The app will display the last exchange and continue where you left off:

```bash
node awschat.js solar-power
```

Output:
```
Prompt: what is solar efficiency?
nova-lite: Modern solar panels achieve 20-23% efficiency...

> 
```

### During a Conversation

- **Type your message** and press Enter to send
- **Press Enter** on an empty line to skip (prompt reappears)
- **Type `exit`** to quit the application

## Model Options

Choose from three Amazon Nova models based on your needs:

| Alias | Model ID | Best For |
|---|---|---|
| `nova-micro` | amazon.nova-micro-v1:0 | Quick responses, simple queries, cost-efficiency |
| `nova-lite` | amazon.nova-lite-v1:0 | Balanced performance (default) |
| `nova-pro` | amazon.nova-pro-v1:0 | Complex reasoning, detailed analysis |

## Conversation Files

Each conversation creates two files in the `conversations/` directory:

- `<name>.md` — Human-readable markdown log with timestamps
- `<name>.json` — Structured message history (used by the app to maintain context)

**Example** (`conversations/solar-power.md`):
```markdown
## 2026-07-27T10:30:00.000Z
Prompt: what is solar efficiency?

nova-lite: Modern solar panels achieve 20-23% efficiency...

## 2026-07-27T10:31:15.000Z
Prompt: how has it improved?

nova-lite: Solar efficiency has improved significantly...
```

**Note:** The `conversations/` directory is gitignored and will not be committed to version control.

## Error Handling

- **Missing conversation name:** `Error: conversation parameter required`
- **Invalid model:** `Error: invalid model. Valid options: nova-micro, nova-lite, nova-pro`
- **AWS credential issues:** `Error: Cannot reach AWS. Check your credentials and network.`

## Development

### Running Tests

```bash
npm test
```

The test suite validates argument parsing and error handling.

## License

MIT License - see LICENSE file for details.

## Author

WayneGreeley

## Using with Claude Desktop

This repository includes a local proxy server that allows Claude Desktop to use Amazon Nova models. The proxy translates between OpenAI's Chat Completions format (which Claude Desktop uses) and AWS Bedrock's Converse API (which Nova models support).

### Why is this needed?

Claude Desktop's native Bedrock integration sends `metadata` fields that Nova models don't accept. This proxy solves that by using Bedrock's Converse API instead.

### Setup

1. **Install the proxy dependencies** (already done if you ran `npm install`):
```bash
npm install
```

2. **Start the proxy server**:
```bash
./start-bedrock-proxy.sh
```

Or manually:
```bash
export AWS_PROFILE=wmgreeley
export AWS_REGION=us-east-1
node bedrock-proxy.js
```

The proxy will start on `http://localhost:8080` and display:
```
Bedrock proxy server running on http://localhost:8080
AWS Region: us-east-1
AWS Profile: wmgreeley

Configure Claude Desktop to use:
  baseURL: http://localhost:8080/v1
  apiKey: (any value, will be ignored)
  model: amazon.nova-pro-v1:0

Available models:
  - amazon.nova-pro-v1:0 (recommended)
  - amazon.nova-lite-v1:0
  - amazon.nova-micro-v1:0
```

3. **Configure Claude Desktop**:

Edit your `~/.claude/settings.json`:
```json
{
  "openaiCompatible": {
    "baseURL": "http://localhost:8080/v1",
    "apiKey": "not-needed",
    "model": "amazon.nova-pro-v1:0"
  }
}
```

4. **Restart Claude Desktop** for the settings to take effect.

### How It Works

The proxy server:
- Accepts OpenAI Chat Completions requests from Claude Desktop
- Translates them to Bedrock's Converse API format
- Uses your AWS CLI credentials to call Bedrock
- Converts Bedrock responses back to OpenAI format
- Returns them to Claude Desktop

This approach uses Nova's native Converse API support, avoiding the metadata compatibility issues.

### Troubleshooting

**Proxy won't start:**
- Check that port 8080 is available: `lsof -i :8080`
- Verify AWS credentials are configured: `aws sts get-caller-identity --profile wmgreeley`

**Claude Desktop shows connection errors:**
- Ensure the proxy is running (`./start-bedrock-proxy.sh`)
- Check Claude Desktop settings point to `http://localhost:8080/v1`

**First request is slow:**
- Normal! AWS SDK initialization can take 15-30 seconds on first request
- Subsequent requests will be much faster
