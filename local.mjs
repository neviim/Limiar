import { createServer } from 'node:http'
import { DatabaseSync } from 'node:sqlite'
import { readFileSync } from 'node:fs'
import worker from './worker/index.js'
const db = new DatabaseSync(':memory:')
db.exec(readFileSync(new URL('./drizzle/0000_requests.sql', import.meta.url), 'utf8'))
const DB = {
  prepare(sql) {
    const q = db.prepare(sql)
    return {
      bind(...a) {
        return { first: () => q.get(...a), run: () => ({ meta: q.run(...a) }) }
      }
    }
  },
  batch(list) {
    db.exec('BEGIN')
    try {
      const result = list.map((q) => q.run())
      db.exec('COMMIT')
      return result
    } catch (e) {
      db.exec('ROLLBACK')
      throw e
    }
  }
}
const port = Number(process.env.PORT || 4174)
if (!Number.isInteger(port) || port < 1024 || port > 65535) throw Error('PORT deve estar entre 1024 e 65535')
const host = 'localhost:' + port
const server = createServer({ requestTimeout: 15000, headersTimeout: 10000 }, async (req, res) => {
  const fail = (status) => {
    res.writeHead(status, { 'Cache-Control': 'no-store' })
    res.end()
  }
  if (req.headers.host !== host || !['/', '/ghost'].includes(req.url)) return fail(403)
  if (!['GET', 'POST'].includes(req.method)) return fail(405)
  try {
    let size = 0,
      chunks = []
    for await (const part of req) {
      size += part.length
      if (size > 10000) return fail(413)
      chunks.push(part)
    }
    const request = new Request('http://' + host + req.url, {
      method: req.method,
      headers: req.headers,
      body: req.method === 'POST' ? Buffer.concat(chunks) : undefined
    })
    const result = await worker.fetch(request, { DB })
    const body = Buffer.from(await result.arrayBuffer())
    res.writeHead(result.status, Object.fromEntries(result.headers))
    res.end(body)
  } catch {
    fail(400)
  }
})
server.on('error', (e) => {
  console.error(e.code, 'Tente PORT=4180 bash iniciar.sh')
  process.exitCode = 1
})
server.listen(port, '127.0.0.1', () => console.log('Limiar 0.7 • http://' + host + ' • Ctrl+C para encerrar'))
