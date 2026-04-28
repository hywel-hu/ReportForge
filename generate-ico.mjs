import sharp from 'sharp';
import fs from 'fs';

// 从PNG生成ICO (包含16, 32, 48, 256尺寸)
const sizes = [16, 32, 48, 256];
const pngBuffers = [];

for (const size of sizes) {
  const buf = await sharp('resources/icons/icon.png')
    .resize(size, size)
    .png()
    .toBuffer();
  pngBuffers.push({ size, buf });
}

// ICO文件格式
const headerSize = 6;
const entrySize = 16;
const dataSize = pngBuffers.reduce((acc, p) => acc + p.buf.length, 0);
const totalSize = headerSize + entrySize * pngBuffers.length + dataSize;

const ico = Buffer.alloc(totalSize);
let offset = 0;

// ICO Header
ico.writeUInt16LE(0, offset); offset += 2; // reserved
ico.writeUInt16LE(1, offset); offset += 2; // type: ICO
ico.writeUInt16LE(pngBuffers.length, offset); offset += 2; // image count

// Directory entries
let dataOffset = headerSize + entrySize * pngBuffers.length;
for (const { size, buf } of pngBuffers) {
  ico.writeUInt8(size === 256 ? 0 : size, offset); offset += 1; // width
  ico.writeUInt8(size === 256 ? 0 : size, offset); offset += 1; // height
  ico.writeUInt8(0, offset); offset += 1; // color palette
  ico.writeUInt8(0, offset); offset += 1; // reserved
  ico.writeUInt16LE(1, offset); offset += 2; // color planes
  ico.writeUInt16LE(32, offset); offset += 2; // bits per pixel
  ico.writeUInt32LE(buf.length, offset); offset += 4; // image size
  ico.writeUInt32LE(dataOffset, offset); offset += 4; // image offset
  dataOffset += buf.length;
}

// Image data
for (const { buf } of pngBuffers) {
  buf.copy(ico, offset);
  offset += buf.length;
}

fs.writeFileSync('resources/icons/icon.ico', ico);
console.log('ICO generated: resources/icons/icon.ico');
