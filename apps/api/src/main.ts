import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import express from 'express';
import { AppModule } from './app.module';
import { middlewareKeamanan } from './keamanan/keamanan';
import { FilterGalat } from './keamanan/filter-galat';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { bodyParser: false });
  app.use(middlewareKeamanan);
  app.use(express.json({ limit: '256kb' }));
  app.use((e: { type?: string }, _req: express.Request, res: express.Response,
    next: express.NextFunction) => {
    if (e?.type === 'entity.too.large') { res.status(413).json({ pesan: 'Body terlalu besar.' }); return; }
    if (e) { res.status(400).json({ pesan: 'Body JSON tidak sah.' }); return; }
    next();
  });
  app.useGlobalFilters(new FilterGalat());
  await app.listen(process.env.PORT ?? 3000);
}
void bootstrap();
