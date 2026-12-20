import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PrismaModule } from '../prisma/prisma.module';
import { ProjectModule } from '../project/project.module';
import { SpidiPaymentsController } from './spidi-payments.controller';
import { SpidiPublicController } from './spidi-public.controller';
import { SpidiService } from './services/spidi.service';
import { SpidiClientService } from './services/spidi-client.service';
import { SpidiConfig } from './config/spidi.config';
import { SpidiWebhookService } from './services/spidi-webhook.service';
import { SpidiPaymentStateService } from './services/spidi-payment-state.service';

@Module({
  imports: [PrismaModule, ProjectModule, ConfigModule.forRoot({ envFilePath: ['spidi.env'] })],
  controllers: [SpidiPaymentsController, SpidiPublicController],
  providers: [SpidiService, SpidiClientService, SpidiConfig, SpidiWebhookService, SpidiPaymentStateService],
})
export class SpidiModule {}
