// Hasilkan ikon PNG PWA dari bentuk brand Tampah saat build (tanpa dependensi,
// tanpa berkas biner di repo). Bentuk mengikuti public/icon.svg.
import { deflateSync } from 'node:zlib';
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const keluar = join(dirname(fileURLToPath(import.meta.url)), '..', 'public');
mkdirSync(keluar, { recursive: true });

const CRC = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc32 = (buf) => {
  let c = 0xffffffff;
  for (const b of buf) c = CRC[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
function chunk(tipe, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const isi = Buffer.concat([Buffer.from(tipe), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(isi));
  return Buffer.concat([len, isi, crc]);
}
function png(size, piksel) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; ihdr[9] = 2; // 8-bit RGB
  const raw = Buffer.alloc(size * (size * 3 + 1));
  for (let y = 0; y < size; y++) {
    raw[y * (size * 3 + 1)] = 0;
    piksel.copy(raw, y * (size * 3 + 1) + 1, y * size * 3, (y + 1) * size * 3);
  }
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0)),
  ]);
}

// Ruang desain 512x512 seperti icon.svg; supersampling 2x untuk tepi halus.
function gambar(size, maskable) {
  const SS = 2, N = size * SS, buf = Buffer.alloc(N * N * 3);
  const skala = maskable ? 0.78 : 1;
  const daun = (x, y, cx, cy, rx, ry, sudut) => {
    const dx = x - cx, dy = y - cy;
    const xr = dx * Math.cos(-sudut) - dy * Math.sin(-sudut);
    const yr = dx * Math.sin(-sudut) + dy * Math.cos(-sudut);
    return (xr / rx) ** 2 + (yr / ry) ** 2 <= 1 && xr + ry * 0.4 > -rx;
  };
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    let x = (i / N) * 512, y = (j / N) * 512;
    x = 256 + (x - 256) / skala; y = 256 + (y - 256) / skala;
    let c = [20, 83, 45]; // tile hijau tua
    // Batang T krem: trapesium 216..296 di atas menyempit ke 230..282, y 245..400
    if (y >= 245 && y <= 400) {
      const t = (y - 245) / 155, kiri = 216 + 14 * t, kanan = 296 - 14 * t;
      if (x >= kiri && x <= kanan) c = [250, 247, 240];
    }
    // Palang T lime: bibir tampah melengkung, x 96..416, tebal 55
    if (x >= 96 && x <= 416) {
      const lengkung = 27.5 * (1 - ((x - 256) / 160) ** 2);
      if (y >= 150 + lengkung && y <= 205 + lengkung) {
        c = [163, 230, 53];
        // Garis anyaman vertikal, hijau tua 35%
        if ([150, 256, 362].some((gx) => Math.abs(x - gx) < 7))
          c = c.map((v, k) => Math.round(v * 0.65 + [20, 83, 45][k] * 0.35));
      }
    }
    // Daun amber di titik temu
    if (daun(x, y, 292, 208, 42, 26, -0.65)) c = [245, 158, 11];
    buf.set(c, (j * N + i) * 3);
  }
  const kecil = Buffer.alloc(size * size * 3);
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    for (let k = 0; k < 3; k++) {
      let s = 0;
      for (let a = 0; a < SS; a++) for (let b = 0; b < SS; b++)
        s += buf[(((j * SS + a) * N) + i * SS + b) * 3 + k];
      kecil[(j * size + i) * 3 + k] = Math.round(s / (SS * SS));
    }
  }
  return png(size, kecil);
}

writeFileSync(join(keluar, 'icon-192-v2.png'), gambar(192, false));
writeFileSync(join(keluar, 'icon-512-v2.png'), gambar(512, false));
writeFileSync(join(keluar, 'icon-maskable-512-v2.png'), gambar(512, true));
writeFileSync(join(keluar, 'apple-touch-icon-v2.png'), gambar(180, false));
console.log('ikon PWA dibuat');
