import { Controller, Get } from '@nestjs/common';

@Controller('health')
export class HealthController {
  @Get()
  cek() {
    return { status: 'ok', layanan: 'tampah-api', waktu: new Date().toISOString() };
  }
}
