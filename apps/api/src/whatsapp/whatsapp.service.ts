import { Injectable, Logger } from '@nestjs/common';

interface Antrean { shiftId: string; teks: string; status: 'menunggu' | 'terkirim' | 'gagal';
  percobaan: number; catatan?: string }

/** Rekap WhatsApp owner per shift: idempoten per shiftId (kirim sekali),
 *  antrean + retry. Pengiriman via WhatsApp Business Cloud API resmi bila
 *  WHATSAPP_TOKEN + WHATSAPP_PHONE_ID + WHATSAPP_NOMOR_OWNER diatur;
 *  tanpa itu antrean menunggu dan statusnya jujur dilaporkan. */
@Injectable()
export class WhatsappService {
  private readonly log = new Logger(WhatsappService.name);
  private antrean = new Map<string, Antrean>();

  status() {
    return {
      terkonfigurasi: Boolean(process.env.WHATSAPP_TOKEN && process.env.WHATSAPP_PHONE_ID
        && process.env.WHATSAPP_NOMOR_OWNER),
      antrean: [...this.antrean.values()].map(({ shiftId, status, percobaan, catatan }) =>
        ({ shiftId, status, percobaan, catatan })),
    };
  }

  async antreRekap(shiftId: string, teks: string) {
    const ada = this.antrean.get(shiftId);
    if (ada) return { shiftId, status: ada.status, duplikat: true };
    const item: Antrean = { shiftId, teks, status: 'menunggu', percobaan: 0 };
    this.antrean.set(shiftId, item);
    await this.cobaKirim(item);
    return { shiftId, status: item.status, catatan: item.catatan };
  }

  private async cobaKirim(item: Antrean) {
    const { WHATSAPP_TOKEN, WHATSAPP_PHONE_ID, WHATSAPP_NOMOR_OWNER } = process.env;
    if (!WHATSAPP_TOKEN || !WHATSAPP_PHONE_ID || !WHATSAPP_NOMOR_OWNER) {
      item.catatan = 'Menunggu konfigurasi WhatsApp Business API di server';
      return;
    }
    item.percobaan++;
    try {
      const res = await fetch(
        `https://graph.facebook.com/v21.0/${WHATSAPP_PHONE_ID}/messages`, { signal: AbortSignal.timeout(10000),
          method: 'POST',
          headers: { Authorization: `Bearer ${WHATSAPP_TOKEN}`,
            'Content-Type': 'application/json' },
          body: JSON.stringify({ messaging_product: 'whatsapp', to: WHATSAPP_NOMOR_OWNER,
            type: 'text', text: { body: item.teks } }),
        });
      if (!res.ok) throw new Error(`WhatsApp API ${res.status}`);
      item.status = 'terkirim'; item.catatan = undefined;
    } catch (e) {
      item.status = item.percobaan >= 5 ? 'gagal' : 'menunggu';
      item.catatan = 'Pengiriman WhatsApp gagal, akan dicoba lagi';
      this.log.warn(`Rekap ${item.shiftId}: ${item.catatan}`);
    }
  }
}
