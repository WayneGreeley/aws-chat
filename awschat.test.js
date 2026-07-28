import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execSync } from 'child_process';

// Given no arguments, When the app runs, Then it exits with code 1 and prints the required error
test('missing conversation argument exits with error', () => {
  try {
    execSync('node awschat.js', { cwd: process.cwd(), encoding: 'utf-8', stdio: 'pipe' });
    assert.fail('Expected process to exit with code 1');
  } catch (err) {
    assert.equal(err.status, 1);
    assert.match(err.stderr, /Error: conversation parameter required/);
  }
});

// Given an invalid model alias, When the app runs, Then it exits with code 1 and prints the invalid model error
test('invalid model alias exits with error', () => {
  try {
    execSync('node awschat.js test --model badmodel', { cwd: process.cwd(), encoding: 'utf-8', stdio: 'pipe' });
    assert.fail('Expected process to exit with code 1');
  } catch (err) {
    assert.equal(err.status, 1);
    assert.match(err.stderr, /Error: invalid model\. Valid options: nova-micro, nova-lite, nova-pro/);
  }
});
