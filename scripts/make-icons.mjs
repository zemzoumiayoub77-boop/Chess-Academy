// Génère les icônes PWA (PNG) à partir d'un SVG local. Aucune ressource externe.
import sharp from 'sharp'
import { mkdirSync } from 'node:fs'

const knight = `
  <path d="M182 372h148l-10-34c42-24 62-64 54-112-6-38-30-70-66-86l-10-34-34 22c-52 6-92 42-102 92l-14 62 40 14 22-34 14 6-30 54z" fill="#d4af37"/>
  <rect x="164" y="372" width="184" height="30" rx="8" fill="#d4af37"/>`

const svg = (pad, radius) => `
<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <rect width="512" height="512" rx="${radius}" fill="#14211b"/>
  <g transform="translate(${pad} ${pad}) scale(${1 - pad / 256})">
    <circle cx="256" cy="256" r="230" fill="#1f3a2e" stroke="#d4af37" stroke-width="8"/>
    ${knight}
  </g>
</svg>`

mkdirSync('public/icons', { recursive: true })
const jobs = [
  ['icon-192.png', 192, svg(0, 96)],
  ['icon-512.png', 512, svg(0, 96)],
  ['icon-maskable-512.png', 512, svg(60, 0)],
]
for (const [name, size, markup] of jobs) {
  await sharp(Buffer.from(markup)).resize(size, size).png().toFile(`public/icons/${name}`)
  console.log('écrit', name)
}
