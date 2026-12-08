import assert from 'node:assert/strict'
import { test } from 'node:test'
import { chatArgs, decodeMessages, encodeMessage, readStatus, reduceLine } from '../lib.mjs'

test('frames round-trip, also across chunks', () => {
  const both = Buffer.concat([encodeMessage({ a: 1 }), encodeMessage({ b: 'نص' })])
  const first = decodeMessages(both.subarray(0, 7))
  assert.deepEqual(first.messages, [])
  const all = decodeMessages(Buffer.concat([first.rest, both.subarray(7)]))
  assert.deepEqual(all.messages, [{ a: 1 }, { b: 'نص' }])
  assert.equal(all.rest.length, 0)
})

test('chat arguments turn tools off and only pass known values', () => {
  const args = chatArgs({ system: 'S', model: 'opus', sessionId: '39919f82-00bb-4429-986f-7707b3a9e6ec' })
  assert.deepEqual(args.slice(0, 8), [
    '-p',
    '--output-format',
    'stream-json',
    '--verbose',
    '--include-partial-messages',
    '--tools',
    '',
    '--strict-mcp-config',
  ])
  assert.ok(args.includes('--resume'))
  assert.deepEqual(args.slice(-6, -2), ['--system-prompt', 'S', '--model', 'opus'])
  assert.deepEqual(chatArgs({ model: 'claude-opus-5-5', effort: 'max' }).slice(-4), ['--model', 'claude-opus-5-5', '--effort', 'max'])
  const odd = chatArgs({ model: 'gpt; rm', effort: 'huge', sessionId: '--dangerously-skip-permissions' })
  assert.ok(!odd.includes('--effort'))
  assert.ok(!odd.includes('--model'))
  assert.ok(!odd.includes('--resume'))
  assert.ok(!odd.includes('--dangerously-skip-permissions'))
})

test('stream events become session, text and done', () => {
  assert.deepEqual(reduceLine('{"type":"system","subtype":"init","session_id":"s1"}'), [{ kind: 'session', sessionId: 's1' }])
  assert.deepEqual(reduceLine('{"type":"stream_event","event":{"type":"content_block_delta","delta":{"type":"text_delta","text":"Hi"}}}'), [
    { kind: 'text', text: 'Hi' },
  ])
  assert.deepEqual(reduceLine('{"type":"result","result":"Hi there","is_error":false,"session_id":"s1"}'), [
    { kind: 'done', sessionId: 's1', isError: false, text: 'Hi there' },
  ])
  assert.deepEqual(reduceLine('{"type":"system","subtype":"hook_started"}'), [])
  assert.deepEqual(reduceLine('not json'), [])
})

test('auth status keeps only the sign-in state', () => {
  assert.deepEqual(readStatus('{"loggedIn":true,"authMethod":"claude.ai","email":"x@y"}'), { loggedIn: true, method: 'claude.ai' })
  assert.deepEqual(readStatus('oops'), { loggedIn: false, method: 'none' })
})
