import fs from 'node:fs'
import { createHash } from 'node:crypto'
import { Script } from 'node:vm'

const read = (path) => fs.readFileSync(new URL(path, import.meta.url), 'utf8').replaceAll('\r\n', '\n')
const hash = (source) => "'sha256-" + createHash('sha256').update(source).digest('base64') + "'"
const types = { svg: 'image/svg+xml', webp: 'image/webp', woff2: 'font/woff2' }
function embed(source) {
  return source.replace(/(["'])([a-z-]+\.(svg|webp|woff2))\1/g, (_, quote, file, ext) => {
    const data = fs.readFileSync(new URL('ui/' + file, import.meta.url)).toString('base64')
    return quote + 'data:' + types[ext] + ';base64,' + data + quote
  })
}
const styles = embed(read('ui/style.css'))
const scripts = ['app.js', 'mist.js'].map((name) => {
  const filename = 'ui/' + name
  const source = read(filename)
  new Script(source, { filename })
  return source
})
const html = embed(read('ui/index.html'))
  .replace('<link rel="stylesheet" href="style.css">', () => '<style>' + styles + '</style>')
  .replace('<script src="app.js"></script>', () => '<script>' + scripts[0] + '</script>')
  .replace('<script src="mist.js"></script>', () => '<script>' + scripts[1] + '</script>')
if (/(?:src=|href=|url\()\s*['"]?(?!['"]?data:)[\w./-]+\.(?:woff2|css|js|webp|svg)/.test(html)) {
  throw Error('Há um recurso externo na página. Confira a incorporação de scripts, fontes e imagens.')
}
const csp =
  "default-src 'none'; base-uri 'none'; form-action 'none'; img-src data:; font-src data:; style-src " +
  hash(styles) +
  '; script-src ' +
  scripts.map(hash).join(' ') +
  ';'
const onlinePolicy = csp + " connect-src 'self'; frame-ancestors 'none'"
const output =
  read('server.mjs') +
  '\nconst POLICY=' +
  JSON.stringify(onlinePolicy) +
  ';\nconst PAGE=' +
  JSON.stringify(html) +
  ';\n'
fs.writeFileSync(new URL('worker/index.js', import.meta.url), output)
if (process.argv[2]) {
  const meta =
    '<meta name="offline">\n  <meta http-equiv="Content-Security-Policy" content="' + csp + '">\n  '
  fs.writeFileSync(
    process.argv[2],
    html.replace('<title>', () => meta + '<title>')
  )
}
