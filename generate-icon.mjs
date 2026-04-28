import sharp from 'sharp';

const size = 256;

// 生成一个蓝色渐变背景 + 白色文档图标的PNG
const svgIcon = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:#2563eb"/>
      <stop offset="100%" style="stop-color:#1d4ed8"/>
    </linearGradient>
  </defs>
  <rect width="${size}" height="${size}" rx="48" fill="url(#bg)"/>
  <g transform="translate(56, 40)">
    <!-- 文档主体 -->
    <rect x="20" y="0" width="100" height="140" rx="8" fill="white" opacity="0.95"/>
    <!-- 折角 -->
    <path d="M100 0 L120 20 L100 20 Z" fill="#93c5fd"/>
    <!-- 文字线条 -->
    <rect x="36" y="36" width="68" height="6" rx="3" fill="#2563eb" opacity="0.6"/>
    <rect x="36" y="52" width="52" height="6" rx="3" fill="#2563eb" opacity="0.4"/>
    <rect x="36" y="68" width="68" height="6" rx="3" fill="#2563eb" opacity="0.4"/>
    <rect x="36" y="84" width="44" height="6" rx="3" fill="#2563eb" opacity="0.3"/>
    <rect x="36" y="100" width="56" height="6" rx="3" fill="#2563eb" opacity="0.3"/>
    <!-- 勾号 -->
    <circle cx="108" cy="120" r="24" fill="#22c55e"/>
    <path d="M97 120 L105 128 L120 112" stroke="white" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
  </g>
</svg>`;

await sharp(Buffer.from(svgIcon))
  .png()
  .toFile('resources/icons/icon.png');

console.log('Icon generated: resources/icons/icon.png');
