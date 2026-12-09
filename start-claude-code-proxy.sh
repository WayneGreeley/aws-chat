#!/bin/bash

# Start Bedrock proxy for Claude Code CLI
# This translates Anthropic Messages API to Bedrock Converse API
# Supports Nova (Pro, Lite, Micro) and Ergo models

echo "Starting Bedrock proxy for Claude Code CLI..."
echo "Supported models: Nova (Pro/Lite/Micro), Ergo (us/global)"
echo "Press Ctrl+C to stop"
echo ""

export AWS_PROFILE=${AWS_PROFILE:-default}
export AWS_REGION=us-east-1

node bedrock-anthropic-proxy.js
