#!/bin/bash
# Test Ergo model integration

echo "Testing Ergo via proxy..."
curl -X POST http://localhost:8081/v1/messages \
  -H "Content-Type: application/json" \
  -d '{
    "model": "us.amazon.ergo-1.0[1M]",
    "messages": [{"role": "user", "content": "Write a function to calculate fibonacci numbers"}],
    "max_tokens": 1000
  }'

echo -e "\n\nTesting Ergo via awschat..."
echo "Write a function to calculate fibonacci numbers" | node awschat.js ergo-test --model ergo

echo -e "\n\nTest complete"
