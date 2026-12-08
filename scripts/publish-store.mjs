// Uploads the packaged zip to the Chrome Web Store and submits it for review, through the Chrome Web Store API.
// Run by the Release workflow. Needs CWS_CLIENT_ID, CWS_CLIENT_SECRET, CWS_REFRESH_TOKEN and CWS_PUBLISHER_ID.
import { readFileSync, readdirSync } from 'node:fs'

const ITEM = 'kdbgdnoafohnnojmoaaabdomgfigdhln'
const API = 'https://chromewebstore.googleapis.com'
const { CWS_CLIENT_ID, CWS_CLIENT_SECRET, CWS_REFRESH_TOKEN, CWS_PUBLISHER_ID } = process.env

if (!CWS_CLIENT_ID || !CWS_CLIENT_SECRET || !CWS_REFRESH_TOKEN || !CWS_PUBLISHER_ID) {
  console.log('Chrome Web Store secrets are not set; skipping the store upload.')
  process.exit(0)
}

async function call(url, init) {
  const res = await fetch(url, init)
  const body = await res.text()
  if (!res.ok) throw new Error(`${init.method} ${url} failed: ${res.status} ${body}`)
  return body ? JSON.parse(body) : {}
}

const { access_token: token } = await call('https://oauth2.googleapis.com/token', {
  method: 'POST',
  headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
  body: new URLSearchParams({
    client_id: CWS_CLIENT_ID,
    client_secret: CWS_CLIENT_SECRET,
    refresh_token: CWS_REFRESH_TOKEN,
    grant_type: 'refresh_token',
  }),
})
const auth = { Authorization: `Bearer ${token}` }
const name = `publishers/${CWS_PUBLISHER_ID}/items/${ITEM}`

const zip = readdirSync('apps/extension').find((f) => /^pr-sift-.*\.zip$/.test(f))
if (!zip) throw new Error('No pr-sift-*.zip in apps/extension; run pnpm package first.')

let upload = await call(`${API}/upload/v2/${name}:upload`, {
  method: 'POST',
  headers: { ...auth, 'Content-Type': 'application/zip' },
  body: readFileSync(`apps/extension/${zip}`),
})
// Large packages finish uploading in the background.
for (let i = 0; i < 30 && upload.uploadState === 'IN_PROGRESS'; i++) {
  await new Promise((r) => setTimeout(r, 5000))
  upload = await call(`${API}/v2/${name}:fetchStatus`, { method: 'GET', headers: auth })
  upload = { uploadState: upload.lastAsyncUploadState ?? upload.uploadState }
}
if (upload.uploadState !== 'SUCCEEDED') throw new Error(`Upload did not succeed: ${JSON.stringify(upload)}`)
console.log(`Uploaded ${zip}.`)

const published = await call(`${API}/v2/${name}:publish`, { method: 'POST', headers: auth })
console.log(`Submitted for review: ${published.state ?? JSON.stringify(published)}`)
