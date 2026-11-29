import { writeFileSync } from 'node:fs'
import { LEVELS } from '../src/engine/levels'
writeFileSync(process.argv[2], JSON.stringify(LEVELS))
