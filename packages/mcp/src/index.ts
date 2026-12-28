import { McpServer } from '@modelcontextprotocol/server'
import { StdioServerTransport } from '@modelcontextprotocol/server/stdio'
import { sharedKey } from './key'
import { openLink } from './link'
import { INSTRUCTIONS, registerTools } from './tools'

declare const __VERSION__: string

const link = await openLink({ key: await sharedKey() })
const server = new McpServer({ name: 'pr-sift', title: 'PR Sift', version: __VERSION__ }, { instructions: INSTRUCTIONS })
registerTools(server, link)

const stop = () => {
  link.close()
  process.exit(0)
}
// The assistant ends a session by closing the pipe; without this the port would stay taken.
process.stdin.on('end', stop)
process.stdin.on('close', stop)
process.on('SIGINT', stop)
process.on('SIGTERM', stop)

await server.connect(new StdioServerTransport())
