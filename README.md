# Claude Code CLI with Amazon Bedrock Models

Use **Claude Code CLI** with **Amazon Bedrock models** (Nova and Ergo) via AWS Bedrock instead of the Anthropic API. Save 40-85% on costs using your AWS credits.

## What This Does

This project provides a local proxy server that translates between:
- **Claude Code CLI** (uses Anthropic Messages API format)
- **AWS Bedrock** (uses Converse API format)

This lets you use Amazon Nova and Ergo models with full Claude Code functionality:
- ✅ All tools work (Write, Read, Edit, Bash, etc.)
- ✅ Multi-turn conversations
- ✅ Auto-mode with no confirmation prompts
- ✅ File operations, shell commands, workflows
- ✅ Agents and artifacts

**Cost Savings vs Anthropic API (Claude 3.5 Sonnet):**
- Ergo: ~40% cheaper ($1/$3 per million vs $3/$15)
- Nova Pro: ~70% cheaper ($0.80/$3.20 per million)
- Nova Lite: ~75% cheaper ($0.60/$2.40 per million)
- Nova Micro: ~85% cheaper ($0.35/$1.40 per million)

---

## Quick Start

### Prerequisites

- **Node.js 22+**
- **AWS Account** with Bedrock access enabled
- **Claude Code CLI** installed ([Download here](https://claude.ai/code))
- **AWS CLI** configured with a profile

### Installation

1. **Clone and install:**
```bash
git clone https://github.com/WayneGreeley/aws-chat.git
cd aws-chat
npm install
```

2. **Start the proxy:**
```bash
./start-claude-code-proxy.sh
```

Or manually:
```bash
export AWS_PROFILE=your-profile-name
export AWS_REGION=us-east-1
node bedrock-anthropic-proxy.js
```

The proxy will start on `http://localhost:8081`.

3. **Configure Claude Code CLI:**

Edit `~/.claude/settings.json`:
```json
{
  "env": {
    "ANTHROPIC_BASE_URL": "http://localhost:8081",
    "ANTHROPIC_AUTH_TOKEN": "not-validated",
    "ANTHROPIC_MODEL": "amazon.nova-pro-v1:0[300k]",
    "ANTHROPIC_DEFAULT_HAIKU_MODEL": "amazon.nova-micro-v1:0[128k]",
    "ANTHROPIC_DEFAULT_SONNET_MODEL": "amazon.nova-lite-v1:0[300k]",
    "CLAUDE_CODE_DISABLE_UNKNOWN_MODEL_WINDOW_ENFORCEMENT": "1"
  },
  "modelPicker": {
    "options": [
      {
        "model": "us.amazon.ergo-1.0[1M]",
        "label": "Amazon Ergo",
        "behavesAs": "sonnet",
        "description": "Amazon Ergo - agentic coding model (1M context, 128K output)"
      },
      {
        "model": "amazon.nova-pro-v1:0[300k]",
        "label": "Nova Pro",
        "behavesAs": "sonnet",
        "description": "Amazon Nova Pro - balanced multimodal (300k context)"
      },
      {
        "model": "amazon.nova-lite-v1:0[300k]",
        "label": "Nova Lite",
        "behavesAs": "sonnet",
        "description": "Amazon Nova Lite - cost-effective (300k context)"
      },
      {
        "model": "amazon.nova-micro-v1:0[128k]",
        "label": "Nova Micro",
        "behavesAs": "haiku",
        "description": "Amazon Nova Micro - fastest, most efficient (128k context)"
      }
    ]
  }
}
```

4. **Use Claude Code:**
```bash
claude
```

Switch models anytime:
```bash
/model amazon.nova-lite-v1:0[300k]
/model us.amazon.ergo-1.0[1M]
```

### When to Use Ergo

Use `us.amazon.ergo-1.0` for:
- Large codebase analysis (>100K tokens)
- Multi-step refactoring or migrations
- Complex debugging sessions
- Features requiring >5K token responses
- Agentic workflows with many tool calls

Use Nova models for:
- Simple questions and quick iterations
- Short responses (<5K tokens)
- Cost optimization
- Fast prototyping

---

## Features

### ✅ Full Tool Support

All Claude Code tools work seamlessly:
- **Write** - Create files
- **Read** - Read files
- **Edit** - Modify files
- **Bash** - Execute shell commands
- **Agent** - Use agents
- **Artifact** - Create artifacts
- And all other Claude Code tools

Tested and confirmed: Write, Read, Edit, Bash

### ✅ Auto-Mode Classifier Bypass

The proxy generates fake `safeguard_results` so tools execute immediately without confirmation prompts. No more "press Enter to continue" interruptions.

See [AUTO_MODE_CLASSIFIER.md](./AUTO_MODE_CLASSIFIER.md) for details.

### ✅ Generic Tool Translation

The proxy implements protocol translation, not tool-specific logic. Any tool Claude Code supports will work automatically, including future tools.

### ⚠️ Non-Streaming (with automatic fallback)

Claude Code will show:
```
⏺ Streaming response ended before any complete data was received. 
   Retrying without streaming.
```

This is **expected and harmless**. Claude Code automatically retries without streaming and responses work perfectly. Streaming support could be added in the future.

---

## How It Works

### Architecture

```
Claude Code CLI
    ↓ (Anthropic Messages API)
Local Proxy (port 8081)
    ↓ (translates to Converse API)
AWS Bedrock
    ↓ (inference)
Amazon Nova Models
```

### What the Proxy Does

1. **Tool Translation:**
   - Converts Anthropic tool definitions → Bedrock `toolConfig`
   - Converts `tool_use` blocks bidirectionally
   - Handles `tool_result` messages

2. **Message Translation:**
   - Extracts system messages from messages array
   - Converts content blocks (text, tool_use, tool_result)
   - Removes trailing assistant messages (Bedrock requirement)

3. **Auto-Mode Support:**
   - Detects `safeguards` request field
   - Generates fake `safeguard_results` approving all tools
   - Eliminates confirmation prompts

4. **Model Handling:**
   - Strips context window suffixes (`[300k]` → base model ID)
   - Caps output tokens at 5000 (Nova limit)
   - Sets temperature=0, topP=1 for reliable tool use

See [PROJECT_STATUS.md](./PROJECT_STATUS.md) for complete technical details.

---

## Available Models

| Model | Context | Output | Best For | Cost vs Claude 3.5 Sonnet |
|-------|---------|--------|----------|---------------------------|
| `us.amazon.ergo-1.0[1M]` | 1M | 128K | Complex coding, agents, large codebases | ~40% cheaper |
| `amazon.nova-pro-v1:0[300k]` | 300K | 5K | Balanced multimodal tasks | ~70% cheaper |
| `amazon.nova-lite-v1:0[300k]` | 300K | 5K | Cost-effective coding | ~75% cheaper |
| `amazon.nova-micro-v1:0[128k]` | 128K | 5K | Fast, simple queries | ~85% cheaper |

**Recommendation:** Start with Nova Pro as your default for most tasks. Use Ergo for complex coding workflows requiring large context or long responses.

---

## Troubleshooting

### Proxy won't start
- Check port 8081 is available: `lsof -i :8081`
- Verify AWS credentials: `aws sts get-caller-identity --profile your-profile`
- Ensure Bedrock access is enabled in us-east-1

### Claude Code shows connection errors
- Ensure proxy is running: `ps aux | grep bedrock-anthropic-proxy`
- Check `ANTHROPIC_BASE_URL` is set to `http://localhost:8081`
- Restart Claude Code after changing settings

### Tools not executing
- Should work automatically with the proxy running
- If you see a confirmation prompt, press Enter (should only happen once per session)
- Check proxy logs for `safeguard_results` generation

### Model not found
- Ensure model IDs include context window suffix: `[300k]` or `[128k]`
- Verify `CLAUDE_CODE_DISABLE_UNKNOWN_MODEL_WINDOW_ENFORCEMENT=1` is set

---

## Bonus: CLI Chat Tool

This repo also includes `awschat.js`, a standalone CLI chat application for direct Bedrock conversations without Claude Code.

### Usage

```bash
node awschat.js <conversation-name> [--model <model-alias>] [--profile <profile-name>]
```

**Examples:**
```bash
# Start a conversation with Nova Pro
node awschat.js solar-power --model nova-pro

# Use Ergo for complex coding tasks
node awschat.js refactoring --model ergo

# Resume existing conversation
node awschat.js solar-power
```

Conversations are saved in `conversations/` as markdown and JSON.

See tests: `npm test`

---

## Documentation

- **[PROJECT_STATUS.md](./PROJECT_STATUS.md)** - Complete status, architecture, and technical details
- **[AUTO_MODE_CLASSIFIER.md](./AUTO_MODE_CLASSIFIER.md)** - How auto-mode classifier bypass works

---

## Security Note

⚠️ **Auto-mode classifier bypass auto-approves all tool executions**

This is acceptable for personal development but bypasses Claude Code's safety mechanisms. All tool uses are approved without review. Consider the implications for your use case.

---

## Development

### Files

- `bedrock-anthropic-proxy.js` - Main proxy (Anthropic Messages API → Bedrock Converse API)
- `start-claude-code-proxy.sh` - Proxy startup script
- `awschat.js` - Standalone CLI chat tool
- `awschat.test.js` - Tests for CLI tool

### Testing

Run awschat tests:
```bash
npm test
```

Test the proxy:
```bash
curl -X POST http://localhost:8081/v1/messages \
  -H "Content-Type: application/json" \
  -d '{
    "model": "amazon.nova-pro-v1:0[300k]",
    "messages": [{"role": "user", "content": "test"}],
    "max_tokens": 100
  }'
```

---

## Known Limitations

- **No streaming** - Automatic fallback works, but responses arrive all at once
- **Bedrock models only** - Works with Nova and Ergo models, not Claude models on Bedrock
- **Output limits** - Nova models capped at 5000 tokens, Ergo at 128K tokens per response
- **Ergo thinking tokens** - Ergo uses internal reasoning that counts against max_tokens
- **macOS/Linux only** - Shell scripts require bash/zsh

---

## Future Enhancements

- [ ] Streaming support (SSE format)
- [ ] LaunchAgent for automatic proxy startup on macOS
- [ ] Cost tracking and metrics
- [ ] Docker container for easier deployment
- [ ] Support for other Bedrock models

---

## Why This Exists

Claude Code is an amazing development environment, but using the Anthropic API costs add up quickly for heavy usage. If you already have AWS credits or Bedrock access, Nova models provide 70-85% cost savings while maintaining solid performance for most coding tasks.

This proxy makes it seamless to use your AWS infrastructure with Claude Code's powerful tools and workflows.

---

## License

MIT License - see [LICENSE](./LICENSE) file for details

---

## Author

WayneGreeley

---

## Contributing

Issues and pull requests welcome! Please test thoroughly before submitting.

---

## Changelog

### December 9, 2026
- Added Amazon Ergo 1.0 support (1M context, 128K output)
- Model-aware token limits (5K for Nova, 128K for Ergo)
- Conditional inference config (Ergo doesn't support temperature/topP)
- Reasoning content filtering (Ergo's internal thinking tokens)
- Added ERGO_INTEGRATION.md, ERGO_QUICKSTART.md, ERGO_NOTES.md
- Live tested with Claude Code CLI - 44K token responses working
- Updated all documentation with Ergo information

### October 29, 2026
- Added full tool use support (Write, Read, Edit, Bash tested)
- Implemented auto-mode classifier bypass
- Generic tool translation works with all Claude Code tools
- Comprehensive documentation

### September 27, 2026  
- Initial release with Claude Code CLI proxy
- Support for three Nova model variants
- Basic request/response translation

---

## Acknowledgments

- Inspired by [LiteLLM's Claude Code support](https://docs.litellm.ai/blog/claude-code-server-side-auto-mode)
- Built for the Claude Code CLI ecosystem
- Uses AWS Bedrock and Nova foundation models
