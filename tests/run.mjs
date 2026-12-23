import { preview } from 'vite'
import { readdirSync } from 'node:fs'
import { spawn } from 'node:child_process'

const api = new URL(process.env.ERP_API || process.env.VITE_API_BASE_URL).origin
const server = await preview({ preview: { port: 14179, strictPort: true, host: 'localhost' } })
try {
  const env = { ...process.env, ERP_API: api, ERP_WEB: 'http://localhost:14179',
    ERP_FIXTURE: process.env.ERP_FIXTURE || 'tests/report.fixture.json' }
  for (const file of readdirSync('tests').filter(name => name.endsWith('.mjs') && name !== 'run.mjs')) {
    console.log('Running', file)
    const child = spawn(process.execPath, ['tests/' + file], { env, stdio: ['ignore', 'pipe', 'pipe'] })
    let output = ''
    for (const stream of [child.stdout, child.stderr]) {
      stream.on('data', chunk => {
        process.stdout.write(chunk)
        output = (output + chunk).slice(-1800)
      })
    }
    const code = await new Promise((resolve, reject) => {
      child.once('error', reject)
      child.once('close', resolve)
    })
    if (code !== 0) {
      process.exitCode = 1
      if (process.env.GITHUB_ACTIONS) {
        const diagnostic = output.replaceAll('%', '%25').replaceAll('\r', '%0D').replaceAll('\n', '%0A')
        console.log(`::error file=tests/${file}::${file} failed (exit ${code}) ${diagnostic}`)
      }
    }
  }
} finally {
  server.httpServer.close()
}
