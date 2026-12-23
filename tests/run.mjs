import { preview } from 'vite'
import { readdirSync } from 'node:fs'
import { spawn } from 'node:child_process'

const api = new URL(process.env.ERP_API || process.env.VITE_API_BASE_URL).origin
const server = await preview({ preview: { port: 14179, strictPort: true, host: 'localhost' } })
try {
  const env = { ...process.env, ERP_API: api, ERP_WEB: 'http://localhost:14179',
    ERP_FIXTURE: process.env.ERP_FIXTURE || 'tests/report.fixture.json' }
  for (const file of readdirSync('tests').filter(name => name.endsWith('.mjs') && name !== 'run.mjs')) {
    const child = spawn(process.execPath, ['tests/' + file], { env, stdio: 'inherit' })
    const code = await new Promise((resolve, reject) => {
      child.once('error', reject)
      child.once('exit', resolve)
    })
    if (code !== 0) process.exitCode = 1
  }
} finally {
  server.httpServer.close()
}
