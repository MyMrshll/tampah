import { Body, Controller, Get, Post } from '@nestjs/common';
import { AiPasarService } from './ai-pasar.service';

@Controller('ai-pasar')
export class AiPasarController {
  constructor(private readonly svc: AiPasarService) {}
  @Get('status') status() { return this.svc.status(); }
  @Get('harga') harga() { return this.svc.hargaTerbaru(); }
  @Get('review') review() { return this.svc.antreanReview(); }
  @Post('fetch') fetch() { return this.svc.fetchSemua(); }
  @Post('ekstrak') ekstrak(@Body() b: { url: string }) {
    return this.svc.fetchBerita(b.url, 'Berita (manual)', 'Meulaboh, Aceh Barat');
  }
}
