import { Module } from '@nestjs/common';
import { HealthController } from './health.controller';
import { SinkronModule } from './sinkron/sinkron.module';
import { AiPasarModule } from './ai-pasar/ai-pasar.module';
import { WhatsappModule } from './whatsapp/whatsapp.module';

@Module({ imports: [SinkronModule, AiPasarModule, WhatsappModule], controllers: [HealthController] })
export class AppModule {}
