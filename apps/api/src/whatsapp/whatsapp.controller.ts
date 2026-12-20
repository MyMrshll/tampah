import { BadRequestException, Body, Controller, Get, Post, Req, UnauthorizedException } from '@nestjs/common';
import type { Request } from 'express';
import { WhatsappService } from './whatsapp.service';
import { tokenAdminSah } from '../keamanan/keamanan';

@Controller('whatsapp')
export class WhatsappController {
  constructor(private readonly svc: WhatsappService) {}
  @Get('status') status(@Req() req: Request) {
    if (!tokenAdminSah(req)) throw new UnauthorizedException('Token tidak sah');
    return this.svc.status();
  }
  @Post('rekap') rekap(@Req() req: Request, @Body() b: unknown) {
    if (!tokenAdminSah(req)) throw new UnauthorizedException('Token tidak sah');
    const { shiftId, teks } = (b ?? {}) as { shiftId?: unknown; teks?: unknown };
    if (typeof shiftId !== 'string' || !/^[A-Za-z0-9_-]{1,80}$/.test(shiftId)
      || typeof teks !== 'string' || !teks || teks.length > 4000)
      throw new BadRequestException('shiftId/teks tidak sah');
    return this.svc.antreRekap(shiftId, teks);
  }
}
