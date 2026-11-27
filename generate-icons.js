import fs from 'fs';
import path from 'path';
import sharp from 'sharp';

async function generateIcons() {
  const publicDir = path.resolve('./public');
  const svgPath = path.join(publicDir, 'icon.svg');
  const maskableSvgPath = path.join(publicDir, 'icon-maskable.svg');

  const svgBuffer = fs.readFileSync(svgPath);
  const maskableSvgBuffer = fs.readFileSync(maskableSvgPath);

  const standardTargets = [
    { name: 'favicon.png', size: 64 },
    { name: 'favicon-32x32.png', size: 32 },
    { name: 'favicon-16x16.png', size: 16 },
    { name: 'pwa-192x192.png', size: 192 },
    { name: 'pwa-512x512.png', size: 512 },
  ];

  const maskableTargets = [
    { name: 'apple-touch-icon.png', size: 180 },
    { name: 'pwa-maskable-512x512.png', size: 512 },
  ];

  for (const target of standardTargets) {
    const outPath = path.join(publicDir, target.name);
    await sharp(svgBuffer, { density: 300 })
      .resize(target.size, target.size)
      .png()
      .toFile(outPath);
    console.log(`Generated: ${target.name} (${target.size}x${target.size})`);
  }

  for (const target of maskableTargets) {
    const outPath = path.join(publicDir, target.name);
    await sharp(maskableSvgBuffer, { density: 300 })
      .resize(target.size, target.size)
      .png()
      .toFile(outPath);
    console.log(`Generated maskable/iOS: ${target.name} (${target.size}x${target.size})`);
  }

  // Gerar favicon.ico a partir de 32x32
  await sharp(svgBuffer, { density: 300 })
    .resize(32, 32)
    .toFormat('png')
    .toFile(path.join(publicDir, 'favicon.ico'));

  console.log('Todos os ícones foram gerados com sucesso!');
}

generateIcons().catch(err => {
  console.error('Erro ao gerar ícones:', err);
  process.exit(1);
});
