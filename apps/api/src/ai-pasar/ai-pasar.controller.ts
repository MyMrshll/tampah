import { BadRequestException, Body, Controller, Get, Post, Req, UnauthorizedException } from '@nestjs/common';
import type { Request } from 'express';
import { AiPasarService } from './ai-pasar.service';
import { tokenAdminSah } from '../keamanan/keamanan';

@Controller('ai-pasar')
export class AiPasarController {
  constructor(private readonly svc: AiPasarService) {}
  @Get('status') status(@Req() req: Request) {
    if (!tokenAdminSah(req)) throw new UnauthorizedException('Token tidak sah');
    return this.svc.status();
  }
  @Get('harga') harga() { return this.svc.hargaTerbaru(); }
  @Get('review') review(@Req() req: Request) {
    if (!tokenAdminSah(req)) throw new UnauthorizedException('Token tidak sah');
    return this.svc.antreanReview();
  }
  @Post('fetch') fetch(@Req() req: Request) {
    if (!tokenAdminSah(req)) throw new UnauthorizedException('Token tidak sah');
    return this.svc.fetchSemua();
  }
  @Post('ekstrak') ekstrak(@Req() req: Request, @Body() b: unknown) {
    if (!tokenAdminSah(req)) throw new UnauthorizedException('Token tidak sah');
    const url = (b as { url?: unknown })?.url;
    if (typeof url !== 'string' || url.length > 2048)
      throw new BadRequestException('url tidak sah');
    return this.svc.fetchBerita(url, 'Berita (manual)', 'Meulaboh, Aceh Barat');
  }
}
