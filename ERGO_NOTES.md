# Amazon Ergo - Implementation Notes

## Critical Discovery: Reasoning Content Handling

### Problem
Ergo returns `reasoningContent` blocks that contain the model's internal thinking process. These blocks are:
- Returned alongside regular `text` content
- Very large (can consume most of max_tokens)
- Not meant for end users
- In a "redacted" format (array of character codes)

### Solution Implemented
The proxy now:
1. Detects `reasoningContent` blocks in Bedrock responses
2. Filters them out before returning to Claude Code
3. Only returns actual `text` and `toolUse` content blocks

**Code:**
```javascript
// In convertContentFromBedrock()
if (bedrockContent.reasoningContent) {
  return null; // Filter out thinking tokens
}

// In convertToAnthropicResponse()
const content = bedrockResponse.output.message.content
  .map(convertContentFromBedrock)
  .filter(block => block !== null); // Remove nulls
```

### Edge Case
If Ergo hits max_tokens during reasoning and hasn't started the actual response, the content array will be empty after filtering. This is expected behavior - increase max_tokens.

## Temperature/TopP Not Supported

### Problem
Ergo's Converse API doesn't accept `temperature` or `topP` parameters. Sending them causes:
```
ValidationException: This model doesn't support the temperature field
```

### Solution Implemented
Conditional inference config based on model type:
```javascript
const inferenceConfig = { maxTokens: ... };

// Only add temperature/topP for Nova models
if (!modelId.includes('ergo')) {
  inferenceConfig.temperature = 0;
  inferenceConfig.topP = 1;
}
```

## Token Usage

### Input Tokens
Ergo counts thinking/reasoning as input tokens. A simple "Say hello" uses 72-73 input tokens vs 8 for Nova.

### Output Tokens
Thinking tokens count against max_tokens. For a 100-token limit:
- Ergo might use 60 tokens thinking, 40 tokens responding
- Nova uses all 100 tokens responding

**Recommendation:** Set high max_tokens (10K-128K) for Ergo to avoid truncation during reasoning.

## Model IDs

### Inference Profiles Required
Must use:
- `us.amazon.ergo-1.0` (US region)
- `global.amazon.ergo-1.0` (global distribution)

Do NOT use:
- `amazon.ergo-1.0` (base model ID - doesn't work for inference)

The proxy strips context window suffixes (`[1M]`) automatically.

## Performance Observations

### Ergo Characteristics
- **Slower first token**: Thinking takes time before response starts
- **Faster completion**: Once started, 400+ tokens/sec
- **Higher quality**: More thoughtful, complete responses
- **Verbose reasoning**: Can use significant tokens thinking

### When to Use Ergo
Best for:
- Complex problems requiring multi-step reasoning
- Large codebases (>100K context)
- Features from specifications
- Architectural decisions
- Long responses (>5K tokens)

Avoid for:
- Simple queries ("What is X?")
- Quick iterations
- When thinking tokens would be wasted
- Cost-sensitive workloads with simple tasks

## Comparison: Nova Pro vs Ergo

### Same Task: "Write a fibonacci function"

**Nova Pro:**
- Input: 8 tokens
- Output: 340 tokens
- Fast start, complete answer

**Ergo:**
- Input: 72 tokens (includes thinking)
- Output: 423 tokens
- Slower start, more comprehensive answer
- Includes type hints, docstrings, error handling

## Testing Notes

### Successful Tests
✅ Simple queries (with sufficient max_tokens)
✅ Coding tasks
✅ Reasoning content properly filtered
✅ Temperature/topP conditionally applied
✅ Both US and global inference profiles work

### Known Issues
⚠️ Empty responses if max_tokens too low during reasoning
⚠️ Higher input token usage due to thinking overhead
⚠️ Slower first-token latency (by design)

### Mitigation
- Set max_tokens >= 1000 for Ergo
- Use Nova for simple/quick tasks
- Use Ergo for complex/agentic workflows
- Monitor token usage to understand patterns

## Production Recommendations

1. **Default to Nova** for general coding tasks
2. **Switch to Ergo** when:
   - Response is incomplete (hit 5K limit)
   - Task requires deep reasoning
   - Working with large codebase context
   - Building complex features
3. **Monitor costs** - Ergo's thinking adds overhead
4. **Set high max_tokens** - 10K+ recommended
5. **Be patient** - First token takes longer

## Future Enhancements

Potential improvements:
- [ ] Optionally expose reasoning content (for debugging)
- [ ] Auto-adjust max_tokens based on model
- [ ] Thinking token usage metrics
- [ ] Cost tracking per model
- [ ] Automatic model selection based on query complexity

## References

- Ergo announcement: https://www.aboutamazon.com/amazon-ergo
- Model card: https://docs.aws.amazon.com/bedrock/latest/userguide/model-card-amazon-ergo-1-0.html
- Bedrock Converse API: https://docs.aws.amazon.com/bedrock/latest/APIReference/API_runtime_Converse.html

---

**Lessons Learned:**
1. Always check model-specific API requirements
2. Handle model-specific response formats gracefully
3. Filter internal/debug content before returning to client
4. Make inference parameters conditional based on model capabilities
5. Test with live API - documentation doesn't always cover edge cases

**Implementation Date:** December 9, 2026
**Model Used:** Claude Sonnet 4.5
