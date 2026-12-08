// Pure helpers of the native messaging host, kept apart from process I/O so they can be tested.

export const HOST_NAME = 'me.haythamasalama.pr_sift'

// Aliases for the latest of each family, or a full model name such as claude-opus-5-5.
const MODEL = /^(fable|opus|sonnet|haiku|claude-[a-z0-9-]{3,40})$/
const EFFORTS = ['low', 'medium', 'high', 'xhigh', 'max']

/** Chrome frames every native message as a 32-bit length in the machine's byte order (little-endian here) and UTF-8 JSON. */
export function encodeMessage(value) {
  const body = Buffer.from(JSON.stringify(value), 'utf8')
  const head = Buffer.alloc(4)
  head.writeUInt32LE(body.length, 0)
  return Buffer.concat([head, body])
}

/** Reads every complete message from `buffer`, returning them and the bytes left for the next chunk. */
export function decodeMessages(buffer) {
  const messages = []
  let rest = buffer
  while (rest.length >= 4) {
    const size = rest.readUInt32LE(0)
    if (rest.length < 4 + size) break
    messages.push(JSON.parse(rest.subarray(4, 4 + size).toString('utf8')))
    rest = rest.subarray(4 + size)
  }
  return { messages, rest }
}

/**
 * Arguments for one answer from Claude Code in print mode. Tools and MCP servers are off: the pull request is in the
 * prompt, and Claude only talks. The prompt itself goes on stdin, so its size is not limited by the command line.
 */
export function chatArgs({ system, sessionId, model, effort }) {
  const args = ['-p', '--output-format', 'stream-json', '--verbose', '--include-partial-messages', '--tools', '', '--strict-mcp-config']
  if (system) args.push('--system-prompt', system)
  if (typeof model === 'string' && MODEL.test(model)) args.push('--model', model)
  if (EFFORTS.includes(effort)) args.push('--effort', effort)
  if (typeof sessionId === 'string' && /^[0-9a-f-]{36}$/i.test(sessionId)) args.push('--resume', sessionId)
  return args
}

/** Turns one line of Claude Code's stream-json output into the few events the extension needs. */
export function reduceLine(line) {
  let event
  try {
    event = JSON.parse(line)
  } catch {
    return []
  }
  if (!event || typeof event !== 'object') return []
  if (event.type === 'system' && event.subtype === 'init' && event.session_id) return [{ kind: 'session', sessionId: event.session_id }]
  if (event.type === 'stream_event') {
    const inner = event.event
    if (inner?.type === 'content_block_delta' && inner.delta?.type === 'text_delta' && inner.delta.text)
      return [{ kind: 'text', text: inner.delta.text }]
    return []
  }
  if (event.type === 'result') {
    const text = typeof event.result === 'string' ? event.result : ''
    return [{ kind: 'done', sessionId: event.session_id ?? '', isError: Boolean(event.is_error), text }]
  }
  return []
}

/** `claude auth status` prints JSON; only whether it is signed in, and how, leaves the host. */
export function readStatus(stdout) {
  try {
    const data = JSON.parse(stdout)
    return { loggedIn: Boolean(data.loggedIn), method: typeof data.authMethod === 'string' ? data.authMethod : 'none' }
  } catch {
    return { loggedIn: false, method: 'none' }
  }
}
