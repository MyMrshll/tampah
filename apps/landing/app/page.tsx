const CTA = "https://tampah.vercel.app";

function MarkT({ size = 40 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 512 512" aria-hidden="true" focusable="false">
      <path d="M96 150 Q256 205 416 150 L416 205 Q256 260 96 205 Z" fill="#A3E635" />
      <path d="M150 168 L150 222 M256 182 L256 237 M362 168 L362 222" stroke="#14532D" strokeWidth="14" strokeLinecap="round" opacity="0.35" />
      <path d="M216 245 L296 245 L282 400 Q256 414 230 400 Z" fill="#14532D" />
      <path d="M256 245 C256 200 285 175 325 172 C322 212 298 240 256 245 Z" fill="#F59E0B" />
    </svg>
  );
}

const fitur = [
  { judul: "Kasir offline-first", isi: "Jualan tetap jalan tanpa internet. Transaksi tersimpan di HP dan tersinkron otomatis saat koneksi kembali.", lebar: true },
  { judul: "Satuan campuran", isi: "Cabai per ons, kangkung per ikat, tomat per kilo — dalam satu transaksi, dengan tombol berat cepat 100g sampai 1kg." },
  { judul: "Harga Hari Ini", isi: "Setiap pagi ada saran harga dari harga beli terakhir dan acuan pasar harian. Owner yang memutuskan, sekali ketuk untuk semua." },
  { judul: "Stok FIFO + susut", isi: "Stok tercatat per batch pembelian, yang tertua keluar dulu. Sayur layu dan busuk dicatat dengan alasannya, nilainya kelihatan." },
  { judul: "Kasbon tercatat", isi: "Pelanggan, batas kasbon, dan pelunasan sebagian tercatat rapi. Yang lewat 7 hari ditandai jelas." },
  { judul: "Shift + rekap WhatsApp", isi: "Buka-tutup shift dengan hitung kas. Rekap per shift terkirim ke WhatsApp owner, selisih kas langsung kelihatan.", lebar: true },
  { judul: "Laporan harian", isi: "Omzet, margin kotor dari modal FIFO, barang terlaris, susut, dan piutang — terpisah jelas antara omzet dan kas masuk." },
];

const langkah = [
  { judul: "Pagi: acuan harga masuk", isi: "Sistem mengambil data harga pasar harian terkini dari sumber resmi dan lokal, lengkap dengan sumber dan tanggalnya." },
  { judul: "Tetapkan harga hari ini", isi: "Owner meninjau saran harga per komoditas lalu menerapkannya. Harga tidak pernah berubah tanpa persetujuan owner." },
  { judul: "Jual sepanjang hari", isi: "Kasir melayani tunai dan kasbon dari HP, online atau offline. Stok berkurang mengikuti batch tertua." },
  { judul: "Tutup shift, rekap terkirim", isi: "Kas dihitung, selisih terlihat, dan rekap shift masuk ke WhatsApp owner. Besok pagi mulai lagi dari harga baru." },
];

const faq = [
  { t: "Apakah harus selalu online?", j: "Tidak. Kasir, harga hari ini, stok terakhir, dan shift aktif berfungsi penuh offline. Data tersinkron otomatis dan aman dari dobel saat koneksi kembali." },
  { t: "Perangkat apa yang dibutuhkan?", j: "HP Android atau iOS biasa. Tampah adalah aplikasi web yang bisa dipasang di layar utama, tanpa perlu tablet atau mesin kasir khusus. Timbangan tetap manual seperti sekarang." },
  { t: "Pembayaran apa saja yang diterima?", j: "Saat ini tunai dan kasbon pelanggan. QRIS dan transfer direncanakan menyusul." },
  { t: "Dari mana acuan harga pasarnya?", j: "Dari sumber resmi seperti PIHPS Bank Indonesia dan panel harga pangan, ditambah berita harga pasar lokal. Sumber, wilayah, dan tanggal selalu ditampilkan, dan harga beli terakhir kedaimu tetap acuan utama." },
  { t: "Berapa biayanya?", j: "Tampah masih tahap pilot bersama kedai pertama di Meulaboh, Aceh. Paket dan harga untuk kedai lain belum ditetapkan — coba dulu aplikasinya lewat tombol Coba Tampah." },
];

export default function Home() {
  return (
    <>
      <header className="atas">
        <a className="merek" href="#atas" aria-label="Tampah">
          <MarkT size={34} />
          <span>Tampah<i>.</i></span>
        </a>
        <nav aria-label="Utama">
          <a href="#fitur">Fitur</a>
          <a href="#cara-kerja">Cara kerja</a>
          <a href="#faq">FAQ</a>
          <a className="btn btn-kecil" href={CTA}>Coba Tampah</a>
        </nav>
      </header>

      <main id="atas">
        <section className="hero" aria-labelledby="judul-hero">
          <div className="bento">
            <div className="tile tile-hero lebar2">
              <p className="label-terang">POS untuk kedai sayur</p>
              <h1 id="judul-hero">Harga pagi, kasir rapi.</h1>
              <p className="sub">
                Tampah membantu kedai sayur menetapkan harga setiap pagi dari acuan pasar,
                melayani kasir dari HP walau offline, dan menutup hari dengan rekap yang jelas.
              </p>
              <div className="aksi">
                <a className="btn btn-terang" href={CTA}>Coba Tampah</a>
                <a className="btn btn-garis" href="#cara-kerja">Lihat cara kerjanya</a>
              </div>
            </div>
            <div className="tile tile-mark" aria-hidden="true">
              <MarkT size={120} />
            </div>
            <div className="tile">
              <p className="angka">kg · ons · ikat</p>
              <p className="ket">Satuan campuran dalam satu transaksi</p>
            </div>
            <div className="tile tile-soft">
              <p className="angka">Offline-first</p>
              <p className="ket">Kasir jalan terus, sinkron menyusul</p>
            </div>
            <div className="tile lebar2">
              <p className="angka">Rekap shift ke WhatsApp owner</p>
              <p className="ket">Omzet, kas, kasbon, dan selisih — tanpa menunggu laporan manual</p>
            </div>
          </div>
        </section>

        <section id="fitur" aria-labelledby="judul-fitur">
          <h2 id="judul-fitur">Yang sudah bisa dilakukan Tampah</h2>
          <p className="pengantar">Semua fitur di bawah ini sudah dibangun dan dipakai di pilot, bukan janji roadmap.</p>
          <div className="bento">
            {fitur.map((f) => (
              <article key={f.judul} className={f.lebar ? "tile lebar2" : "tile"}>
                <h3>{f.judul}</h3>
                <p>{f.isi}</p>
              </article>
            ))}
          </div>
        </section>

        <section id="cara-kerja" aria-labelledby="judul-cara">
          <h2 id="judul-cara">Ritme satu hari di kedai</h2>
          <ol className="langkah">
            {langkah.map((l, i) => (
              <li key={l.judul} className="tile">
                <span className="nomor" aria-hidden="true">{i + 1}</span>
                <h3>{l.judul}</h3>
                <p>{l.isi}</p>
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="judul-untuk">
          <div className="bento">
            <div className="tile lebar2">
              <h2 id="judul-untuk">Untuk kedai sayur yang harga jualnya hidup</h2>
              <p>
                Harga cabai dan bawang berubah mengikuti pasar, stok cepat layu, dan pelanggan
                langganan masih kasbon. Tampah dirancang untuk kenyataan itu: harga ditetapkan
                ulang tiap pagi, susut tercatat, dan piutang tidak lagi mengandalkan ingatan.
              </p>
            </div>
            <div className="tile tile-soft">
              <h3>Tahap pilot</h3>
              <p>
                Tampah sedang diuji bersama kedai pertama di Meulaboh, Aceh, dengan acuan
                Pasar Induk Bina Usaha. Kami membuka kedai berikutnya secara bertahap.
              </p>
            </div>
            <div className="tile">
              <h3>Biaya</h3>
              <p>Belum ada paket berbayar. Selama pilot, kedai berikutnya dibuka bertahap — coba dulu aplikasinya.</p>
            </div>
          </div>
        </section>

        <section id="faq" aria-labelledby="judul-faq">
          <h2 id="judul-faq">Sering ditanyakan</h2>
          <div className="faq">
            {faq.map((f) => (
              <details key={f.t}>
                <summary>{f.t}</summary>
                <p>{f.j}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="penutup" aria-labelledby="judul-penutup">
          <div className="tile tile-hero">
            <h2 id="judul-penutup">Besok pagi, harga kedaimu sudah ada acuannya.</h2>
            <p className="sub">Buka Tampah dari HP dan lihat sendiri alur kasirnya.</p>
            <a className="btn btn-terang" href={CTA}>Coba Tampah</a>
          </div>
        </section>
      </main>

      <footer>
        <span className="merek"><MarkT size={24} /><span>Tampah<i>.</i></span></span>
        <p>POS kedai sayur — harga pagi, kasir rapi. Tahap pilot di Meulaboh, Aceh.</p>
      </footer>
    </>
  );
}
