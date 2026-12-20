// Entry serverless Vercel: membungkus aplikasi NestJS (dist) sebagai handler.
require('reflect-metadata');
const express = require('express');
const { NestFactory } = require('@nestjs/core');
const { ExpressAdapter } = require('@nestjs/platform-express');
const { AppModule } = require('../dist/app.module');
const { middlewareKeamanan } = require('../dist/keamanan/keamanan');
const { FilterGalat } = require('../dist/keamanan/filter-galat');
let siap;
async function buat() {
  const server = express();
  server.disable('x-powered-by');
  const app = await NestFactory.create(AppModule, new ExpressAdapter(server), { bodyParser: false });
  app.use(middlewareKeamanan);
  app.use(express.json({ limit: '256kb' }));
  app.use((e, _req, res, next) => {
    if (e && e.type === 'entity.too.large') { res.status(413).json({ pesan: 'Body terlalu besar.' }); return; }
    if (e) { res.status(400).json({ pesan: 'Body JSON tidak sah.' }); return; }
    next();
  });
  app.useGlobalFilters(new FilterGalat());
  await app.init();
  return server;
}
module.exports = async (req, res) => {
  siap ??= buat();
  const server = await siap;
  server(req, res);
};
