import { Body, Controller, Get, Post } from '@nestjs/common';
import { SinkronService, type Operasi } from './sinkron.service';

@Controller('sinkron')
export class SinkronController {
  constructor(private readonly svc: SinkronService) {}
  @Get('status') status() { return this.svc.status(); }
  @Post('operasi') terima(@Body() body: { operasi?: Operasi[] }) {
    return this.svc.terima(Array.isArray(body?.operasi) ? body.operasi : []);
  }
}
