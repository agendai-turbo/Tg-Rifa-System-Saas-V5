/**
 * Gerador de ícones PWA - cria ícones PNG para todas as resoluções necessárias
 * Execute: node scripts/generate-icons.mjs
 * Requer: npm install canvas (opcional) OU usa SVG inline como fallback
 */

import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const iconsDir = path.join(__dirname, '..', 'public', 'icons')

if (!fs.existsSync(iconsDir)) {
  fs.mkdirSync(iconsDir, { recursive: true })
}

// SVG base do ícone (ticket/rifa com gradiente laranja)
const svgIcon = (size) => `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
  <defs>
    <linearGradient id="grad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:#FF6A2C;stop-opacity:1" />
      <stop offset="100%" style="stop-color:#E8431A;stop-opacity:1" />
    </linearGradient>
    <clipPath id="clip">
      <rect width="${size}" height="${size}" rx="${size * 0.22}" />
    </clipPath>
  </defs>
  <rect width="${size}" height="${size}" rx="${size * 0.22}" fill="url(#grad)" />
  <g clip-path="url(#clip)">
    <!-- Ticket icon centered -->
    <g transform="translate(${size * 0.5}, ${size * 0.5})">
      <!-- ticket body -->
      <path d="M-${size*0.28} -${size*0.16} h${size*0.56} v${size*0.32} h-${size*0.56} z" fill="none" stroke="white" stroke-width="${size*0.04}" stroke-linejoin="round"/>
      <!-- left notch -->
      <circle cx="-${size*0.28}" cy="0" r="${size*0.065}" fill="url(#grad)" stroke="white" stroke-width="${size*0.03}"/>
      <!-- right notch -->
      <circle cx="${size*0.28}" cy="0" r="${size*0.065}" fill="url(#grad)" stroke="white" stroke-width="${size*0.03}"/>
      <!-- dashed line -->
      <line x1="0" y1="-${size*0.12}" x2="0" y2="${size*0.12}" stroke="white" stroke-width="${size*0.025}" stroke-dasharray="${size*0.05} ${size*0.04}" opacity="0.7"/>
    </g>
  </g>
</svg>`

const sizes = [72, 96, 128, 144, 152, 192, 384, 512]

sizes.forEach((size) => {
  const svgContent = svgIcon(size)
  const svgPath = path.join(iconsDir, `icon-${size}x${size}.svg`)
  fs.writeFileSync(svgPath, svgContent)
  console.log(`✅ Criado: icon-${size}x${size}.svg`)
})

// Cria também favicon.ico placeholder como SVG
const faviconSvg = svgIcon(32)
fs.writeFileSync(path.join(__dirname, '..', 'public', 'favicon.svg'), faviconSvg)

console.log('\n⚠️  SVGs criados em public/icons/')
console.log('   Para gerar PNGs reais, instale "sharp" e execute:')
console.log('   npm install sharp && node scripts/generate-icons-png.mjs')
console.log('\n   Ou use https://realfavicongenerator.net para gerar todos os ícones.\n')
