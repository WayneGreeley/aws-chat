# Amazon Ergo - Quick Start Guide

## What is Ergo?

Amazon Ergo is a 1.1 trillion parameter model built for agentic coding and software engineering.

**Key Stats:**
- 1M token context window (3.3x larger than Nova)
- 128K max output (25x larger than Nova)
- 400+ tokens/second throughput
- $1/$3 per million tokens (input/output)

## Using Ergo with Claude Code CLI

### 1. Update Settings

Edit `~/.claude/settings.json` and add Ergo to modelPicker:

```json
{
  "modelPicker": {
    "options": [
      {
        "model": "us.amazon.ergo-1.0[1M]",
        "label": "Amazon Ergo",
        "behavesAs": "sonnet",
        "description": "Amazon Ergo - agentic coding model (1M context, 128K output)"
      }
    ]
  }
}
```

### 2. Start the Proxy

```bash
cd ~/git/aws-chat
./start-claude-code-proxy.sh
```

Keep this terminal open.

### 3. Use Claude Code

```bash
claude
/model us.amazon.ergo-1.0[1M]
```

That's it! Claude Code now uses Ergo through AWS Bedrock.

## Using Ergo with awschat

```bash
node awschat.js my-conversation --model ergo
```

## When to Use Ergo

### ✅ Use Ergo For:
- Large codebase analysis (>100K tokens)
- Multi-step refactoring
- Complex debugging with extensive context
- Building features from design documents
- Responses requiring >5K tokens
- Agentic workflows with many tool calls

### ✅ Use Nova For:
- Simple questions
- Quick iterations
- Short responses (<5K tokens)
- Cost optimization
- Routine coding tasks

## Model IDs

| Alias | Full Model ID | Use Case |
|-------|---------------|----------|
| `ergo` | `us.amazon.ergo-1.0` | US region (default) |
| `ergo-global` | `global.amazon.ergo-1.0` | Global distribution |

## Token Limits

- **Context Window**: 1,000,000 tokens input
- **Max Output**: 128,000 tokens output
- **Thinking Tokens**: Ergo uses internal reasoning that counts toward max_tokens

The proxy automatically sets max_tokens to 128K for Ergo.

## Cost Comparison

| Task Type | Nova Lite | Ergo | Savings |
|-----------|-----------|------|---------|
| Simple query (1K in, 500 out) | $0.0018 | $0.0025 | Nova cheaper |
| Large context (100K in, 5K out) | $0.0760 | $0.1150 | Nova cheaper |
| Long response (10K in, 50K out) | Multiple calls* | $0.1600 | Ergo cheaper |

*Nova capped at 5K output, requires splitting

**Strategy**: Use Nova for simple tasks, Ergo when you need large context or long responses.

## Troubleshooting

### "Model not found"
- Ensure model ID includes context window: `us.amazon.ergo-1.0[1M]`
- Check `CLAUDE_CODE_DISABLE_UNKNOWN_MODEL_WINDOW_ENFORCEMENT=1` in settings

### "403 Forbidden"
- Ergo may not be available in your AWS account yet
- Check AWS Bedrock console for model access
- Try a different AWS region (us-east-1, us-west-2)

### "503 Service Unavailable"
- Ergo is new and capacity may be limited
- Wait and retry
- Consider using Nova as fallback

### Output truncated
- Ergo's thinking tokens can use significant max_tokens
- Proxy sets 128K automatically, but very complex tasks may still truncate
- This is expected behavior, not a bug

## Examples

### Claude Code - Analyze Large Codebase
```
/model us.amazon.ergo-1.0[1M]
Analyze this entire project for security vulnerabilities
```

### Claude Code - Multi-File Refactoring
```
/model us.amazon.ergo-1.0[1M]
Refactor the authentication system to use OAuth2
```

### awschat - Complex Feature
```bash
node awschat.js oauth-migration --model ergo
# Then: Implement OAuth2 authentication with PKCE flow
```

## Learn More

- Full documentation: `ERGO_INTEGRATION.md`
- Project status: `PROJECT_STATUS.md`
- General usage: `README.md`

## Quick Command Reference

```bash
# Start proxy
./start-claude-code-proxy.sh

# Test proxy
curl http://localhost:8081/v1/models | jq '.data[].id'

# awschat with Ergo
node awschat.js test --model ergo

# awschat with Ergo global
node awschat.js test --model ergo-global

# Run tests
npm test
bash tests/ergo-test.sh
```

---

**Note**: Ergo was released December 2026 and may have limited availability. Check AWS Bedrock console for access in your region.
