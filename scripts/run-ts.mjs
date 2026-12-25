// Exécute un script TypeScript du projet avec Vite (aucun outil supplémentaire à installer) :
//   node scripts/run-ts.mjs scripts/export-puzzle-plan.ts plan.json
import path from 'node:path'
import { runnerImport } from 'vite'

const [script, ...args] = process.argv.slice(2)
process.argv = [process.argv[0], script, ...args]
await runnerImport(path.resolve(script), { configFile: false, logLevel: 'error' })
