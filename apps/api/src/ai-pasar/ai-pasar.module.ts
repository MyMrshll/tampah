import { Module } from '@nestjs/common';
import { AiPasarController } from './ai-pasar.controller';
import { AiPasarService } from './ai-pasar.service';

@Module({ controllers: [AiPasarController], providers: [AiPasarService] })
export class AiPasarModule {}
