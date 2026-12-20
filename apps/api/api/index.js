// Entry serverless Vercel: membungkus aplikasi NestJS (dist) sebagai handler.
require('reflect-metadata');
const express = require('express');
const { NestFactory } = require('@nestjs/core');
const { ExpressAdapter } = require('@nestjs/platform-express');
const { AppModule } = require('../dist/app.module');

let siap;
async function buat() {
  const server = express();
  const app = await NestFactory.create(AppModule, new ExpressAdapter(server));
  app.enableCors();
  await app.init();
  return server;
}
module.exports = async (req, res) => {
  siap ??= buat();
  const server = await siap;
  server(req, res);
};
