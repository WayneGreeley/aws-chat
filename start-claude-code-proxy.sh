#!/bin/bash

# Start Bedrock proxy for Claude Code CLI
# This translates Anthropic Messages API to Bedrock Converse API

echo "Starting Bedrock proxy for Claude Code CLI..."
echo "Press Ctrl+C to stop"
echo ""

export AWS_PROFILE=wmgreeley
export AWS_REGION=us-east-1

node bedrock-anthropic-proxy.js
