import { Body, Controller, Get, Post } from '@nestjs/common';
import { WhatsappService } from './whatsapp.service';

@Controller('whatsapp')
export class WhatsappController {
  constructor(private readonly svc: WhatsappService) {}
  @Get('status') status() { return this.svc.status(); }
  @Post('rekap') rekap(@Body() b: { shiftId: string; teks: string }) {
    return this.svc.antreRekap(b.shiftId, b.teks);
  }
}
