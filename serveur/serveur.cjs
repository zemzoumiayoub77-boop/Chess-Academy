/* Serveur local minimal (aucune dépendance) : sert le dossier "app" sur http://localhost:PORT
   Usage : node serveur.cjs [port] [dossier]   — écoute uniquement sur 127.0.0.1 (ou 0.0.0.0 avec --reseau). */
const http = require('http'), fs = require('fs'), path = require('path')
const args = process.argv.slice(2)
const network = args.includes('--reseau')
const pos = args.filter((a) => !a.startsWith('--'))
const port = Number(pos[0]) || 4173
const root = path.resolve(pos[1] || path.join(__dirname, 'app'))
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.wasm': 'application/wasm', '.txt': 'text/plain; charset=utf-8' }
if (!fs.existsSync(path.join(root, 'index.html'))) { console.error('Dossier introuvable ou sans index.html : ' + root); process.exit(1) }
const server = http.createServer((req, res) => {
  let p
  try { p = decodeURIComponent(new URL(req.url, 'http://x').pathname) } catch { res.writeHead(400); return res.end('Bad request') }
  if (p.endsWith('/')) p += 'index.html'
  const file = path.normalize(path.join(root, p))
  if (file !== root && !file.startsWith(root + path.sep)) { res.writeHead(403); return res.end('Forbidden') }
  fs.stat(file, (e, st) => {
    if (e || !st.isFile()) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); return res.end('Not found') }
    const ext = path.extname(file).toLowerCase()
    res.writeHead(200, { 'Content-Type': TYPES[ext] || 'application/octet-stream', 'Content-Length': st.size, 'Cache-Control': file.endsWith('sw.js') || file.endsWith('index.html') ? 'no-cache' : 'public, max-age=3600' })
    fs.createReadStream(file).pipe(res)
  })
})
server.on('error', (e) => { console.error(e.code === 'EADDRINUSE' ? 'Le port ' + port + ' est déjà utilisé (l’application est peut-être déjà lancée).' : e.message); process.exit(1) })
server.listen(port, network ? '0.0.0.0' : '127.0.0.1', () => {
  console.log('Chess Academy Offline : http://localhost:' + port + '/')
  if (network) console.log('Accessible depuis le réseau local (tablettes/téléphones) — attention : le mode « installation » PWA exige https ou localhost.')
  console.log('Fermez cette fenêtre pour arrêter.')
})
