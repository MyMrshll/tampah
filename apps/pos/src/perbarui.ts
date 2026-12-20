// Pembaruan PWA agresif tapi aman untuk kasir.
// Service worker baru langsung aktif (skipWaiting + clientsClaim di vite.config),
// lalu halaman dimuat ulang HANYA bila tidak ada keranjang/transaksi aktif.
// Bila kasir sedang sibuk, tampil banner tidak menghalangi; muat ulang terjadi
// otomatis begitu keranjang kosong, atau saat banner diketuk.
// Data Dexie (transaksi, outbox, stok) tidak tersentuh pembaruan cache.
let sibuk = false;
let menunggu = false;
let banner: HTMLButtonElement | null = null;

export function tandaiSibuk(nilai: boolean) {
  sibuk = nilai;
  if (!sibuk && menunggu) location.reload();
}

function tampilBanner() {
  if (banner) return;
  banner = document.createElement('button');
  banner.textContent = 'Versi baru tersedia — ketuk untuk muat ulang';
  banner.setAttribute('style',
    'position:fixed;left:50%;transform:translateX(-50%);bottom:calc(84px + env(safe-area-inset-bottom));' +
    'z-index:999;background:#14532D;color:#FAF7F0;border:0;border-radius:999px;padding:14px 20px;' +
    'font:600 14px "Plus Jakarta Sans",sans-serif;box-shadow:0 8px 24px rgba(20,83,45,.35);cursor:pointer;min-height:48px');
  banner.onclick = () => location.reload();
  document.body.appendChild(banner);
}

export function mulaiPembaruan() {
  if (!('serviceWorker' in navigator) || import.meta.env.DEV) return;
  let pertama = !navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (pertama) { pertama = false; return; } // pemasangan pertama, bukan pembaruan
    if (sibuk) { menunggu = true; tampilBanner(); }
    else location.reload();
  });
  navigator.serviceWorker.register('/sw.js').then((reg) => {
    const cek = () => { if (navigator.onLine) reg.update().catch(() => undefined); };
    cek();
    setInterval(cek, 60_000);
    window.addEventListener('online', cek);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') cek();
    });
  }).catch(() => undefined);
}
