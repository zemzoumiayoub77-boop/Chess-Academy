/* Assemble release/chess-academy-offline/ : dist (app), serveur, docs. Lancer après `npm run build`. */
const fs = require('fs'), path = require('path')
const root = path.resolve(__dirname, '..'), out = path.join(root, 'release', 'chess-academy-offline')
if (!fs.existsSync(path.join(root, 'dist', 'index.html'))) { console.error('Lancez d’abord : npm run build'); process.exit(1) }
fs.rmSync(path.join(root, 'release'), { recursive: true, force: true })
fs.mkdirSync(out, { recursive: true })
fs.cpSync(path.join(root, 'dist'), path.join(out, 'app'), { recursive: true })
fs.copyFileSync(path.join(root, 'serveur', 'serveur.cjs'), path.join(out, 'serveur.cjs'))
fs.copyFileSync(path.join(root, 'serveur', 'Demarrer.bat'), path.join(out, 'Demarrer.bat'))
fs.copyFileSync(path.join(root, 'docs', 'LISEZMOI.txt'), path.join(out, 'LISEZMOI.txt'))
for (const f of ['VERIFICATION-HORS-LIGNE.md', 'SAUVEGARDE.md']) fs.copyFileSync(path.join(root, 'docs', f), path.join(out, f))
console.log('Paquet prêt : ' + out)
