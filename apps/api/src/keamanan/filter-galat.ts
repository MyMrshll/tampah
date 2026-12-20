import { ArgumentsHost, Catch, ExceptionFilter, HttpException, Logger } from '@nestjs/common';
import type { Response } from 'express';
/** Error ke klien tanpa stack trace / detail internal. */
@Catch()
export class FilterGalat implements ExceptionFilter {
  private readonly log = new Logger('Galat');
  catch(e: unknown, host: ArgumentsHost) {
    const res = host.switchToHttp().getResponse<Response>();
    if (e instanceof HttpException) {
      const status = e.getStatus();
      const pesan = status >= 500 ? 'Terjadi kesalahan di server.' : e.message;
      res.status(status).json({ pesan });
      return;
    }
    this.log.error(e instanceof Error ? e.message : 'galat tak dikenal');
    res.status(500).json({ pesan: 'Terjadi kesalahan di server.' });
  }
}
