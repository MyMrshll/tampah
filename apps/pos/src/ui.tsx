import { ArrowUpRight, X } from 'lucide-react';
import type { ReactNode } from 'react';

export const rp = (n: number) => 'Rp' + Math.round(n).toLocaleString('id-ID');

/** Penanda visual perubahan UI gelombang audit 20 Des 2026 (dipakai verifikasi bundle). */
export const PENANDA_UI = 'tampah-ui-donezo-v2';

export function Skeleton({ jumlah = 4 }: { jumlah?: number }) {
  return (
    <div className="bento" role="status" aria-label="Memuat data">
      {Array.from({ length: jumlah }, (_, i) => (
        <div key={i} className={'skeleton' + (i === 0 ? ' tile-hero' : '')} />
      ))}
    </div>
  );
}

export function Banner({ jenis = 'sukses', children, onTutup }: {
  jenis?: 'sukses' | 'peringatan' | 'error'; children: ReactNode; onTutup?: () => void;
}) {
  return (
    <div className={`banner banner-${jenis}`} role={jenis === 'error' ? 'alert' : 'status'}>
      <span>{children}</span>
      {onTutup && (
        <button className="tutup" onClick={onTutup} aria-label="Tutup pesan">
          <X size={20} />
        </button>
      )}
    </div>
  );
}

/** Panah ↗ ala referensi — selalu tombol detail nyata, area sentuh 48px. */
export function PanahDetail({ label }: { label: string }) {
  return (
    <span className="panah-detail" aria-hidden="true" title={label}>
      <span><ArrowUpRight size={18} /></span>
    </span>
  );
}

export function KepalaSheet({ judul, onTutup }: { judul: ReactNode; onTutup: () => void }) {
  return (
    <>
      <div className="gagang" aria-hidden="true" />
      <div className="sheet-kepala">
        <h2>{judul}</h2>
        <button className="btn-tutup" onClick={onTutup} aria-label="Tutup">
          <X size={22} />
        </button>
      </div>
    </>
  );
}
