import { Module } from '@nestjs/common';
import { SinkronController } from './sinkron.controller';
import { SinkronService } from './sinkron.service';
import { WhatsappModule } from '../whatsapp/whatsapp.module';

@Module({ imports: [WhatsappModule], controllers: [SinkronController],
  providers: [SinkronService] })
export class SinkronModule {}
