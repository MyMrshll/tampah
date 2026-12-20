import { Controller, Get, Header } from '@nestjs/common';

@Controller()
export class HealthController {
  @Get('health')
  cek() {
    return { status: 'ok', layanan: 'tampah-api', waktu: new Date().toISOString() };
  }

  @Get('.well-known/strix-verify.txt')
  @Header('Content-Type', 'text/plain')
  verifikasiStrix() {
    return 'strix-verify-eaf1e8ad9b7c726170cc584bded6ce4f';
  }
}
