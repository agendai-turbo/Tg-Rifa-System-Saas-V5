/**
 * Converte os SVGs gerados em PNGs usando sharp
 * Execute: node scripts/generate-icons-png.mjs
 */

import sharp from 'sharp'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const iconsDir = path.join(__dirname, '..', 'public', 'icons')
const sizes = [72, 96, 128, 144, 152, 192, 384, 512]

async function generatePNGs() {
  for (const size of sizes) {
    const svgPath = path.join(iconsDir, `icon-${size}x${size}.svg`)
    const pngPath = path.join(iconsDir, `icon-${size}x${size}.png`)

    if (!fs.existsSync(svgPath)) {
      console.warn(`⚠️  SVG não encontrado: ${svgPath} — rode generate-icons.mjs primeiro`)
      continue
    }

    try {
      const svgBuffer = fs.readFileSync(svgPath)
      await sharp(svgBuffer)
        .resize(size, size)
        .png({ quality: 100, compressionLevel: 9 })
        .toFile(pngPath)
      console.log(`✅ PNG gerado: icon-${size}x${size}.png`)
    } catch (err) {
      console.error(`❌ Erro ao gerar ${size}x${size}:`, err.message)
    }
  }

  // Favicon 32x32
  try {
    const faviconSvg = fs.readFileSync(path.join(__dirname, '..', 'public', 'favicon.svg'))
    await sharp(faviconSvg)
      .resize(32, 32)
      .png({ quality: 100 })
      .toFile(path.join(__dirname, '..', 'public', 'favicon.png'))
    console.log('✅ favicon.png gerado')
  } catch (err) {
    console.error('❌ Erro ao gerar favicon:', err.message)
  }

  console.log('\n🎉 Todos os ícones PWA gerados com sucesso!\n')
}

generatePNGs()
