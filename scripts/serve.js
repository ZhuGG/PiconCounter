import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'

const types = {
  js: 'text/javascript',
  css: 'text/css',
  html: 'text/html',
  webmanifest: 'application/manifest+json',
  woff2: 'font/woff2',
  svg: 'image/svg+xml',
  webp: 'image/webp',
  png: 'image/png',
}
const port = Number(process.env.PORT ?? 4173)
createServer(async (req, res) => {
  let path = new URL(req.url, 'http://localhost').pathname
  if (path === '/') path = '/index.html'
  try {
    if (!/^\/(?:(?:assets\/(?:fonts\/)?|src\/))?[\w.-]+$/.test(path)) throw Error()
    const content = await readFile(new URL('..' + path, import.meta.url))
    res.writeHead(200, {
      'Content-Type': types[path.split('.').at(-1)] ?? 'text/plain',
      'Cache-Control': 'no-cache',
    })
    res.end(content)
  } catch {
    res.writeHead(404)
    res.end()
  }
}).listen(port, '127.0.0.1', () => console.log('Picon Counter · http://127.0.0.1:' + port))
