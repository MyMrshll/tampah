import { BadRequestException, Body, Controller, Get, Post, Req, UnauthorizedException } from '@nestjs/common';
import type { Request } from 'express';
import { SinkronService, type Operasi } from './sinkron.service';
import { modeAuth, tokenAdminSah, tokenSinkronSah } from '../keamanan/keamanan';

@Controller('sinkron')
export class SinkronController {
  constructor(private readonly svc: SinkronService) {}
  @Get('status') status(@Req() req: Request) {
    if (!tokenAdminSah(req) && !tokenSinkronSah(req)) throw new UnauthorizedException('Token tidak sah');
    return { ...this.svc.status(), auth: modeAuth() };
  }
  @Post('operasi') terima(@Req() req: Request, @Body() body: unknown) {
    if (!tokenSinkronSah(req)) throw new UnauthorizedException('Token perangkat tidak sah');
    if (!body || typeof body !== 'object' || Array.isArray(body))
      throw new BadRequestException('Body harus objek JSON');
    const kunci = Object.keys(body as object);
    if (kunci.length !== 1 || kunci[0] !== 'operasi')
      throw new BadRequestException('Field tidak dikenal');
    const operasi = (body as { operasi?: unknown }).operasi;
    if (!Array.isArray(operasi) || operasi.length > 100)
      throw new BadRequestException('operasi harus array maks 100');
    return this.svc.terima(operasi as Operasi[]);
  }
}
