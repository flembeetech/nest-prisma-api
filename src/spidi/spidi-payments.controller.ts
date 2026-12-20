import { Body, Controller, Get, Param, Post, Query, UseGuards } from '@nestjs/common';
import { Project } from '@prisma/client';
import { ApiSecurity, ApiTags } from '@nestjs/swagger';
import { SpidiService } from './services/spidi.service';
import { CreateSpidiPaymentDto } from './dto/create-spidi-payment.dto';
import { ListSpidiPaymentsDto } from './dto/list-spidi-payments.dto';
import { ProjectApiKeyGuard } from '../project/guards/project-api-key.guard';
import { CurrentProject } from '../project/decorators/current-project.decorator';

/** Lo usa el backend de cada proyecto (Delivera, Renti...) con su x-api-key. */
@Controller('spidi/payments')
@ApiTags('spidi')
@ApiSecurity('project-key')
@UseGuards(ProjectApiKeyGuard)
export class SpidiPaymentsController {
  constructor(private readonly spidi: SpidiService) {}

  @Post()
  create(@CurrentProject() project: Project, @Body() dto: CreateSpidiPaymentDto) {
    return this.spidi.createPayment(project, dto);
  }

  @Get()
  list(@CurrentProject() project: Project, @Query() query: ListSpidiPaymentsDto) {
    return this.spidi.listPayments(project, query);
  }

  @Get(':sessionId')
  get(@CurrentProject() project: Project, @Param('sessionId') sessionId: string) {
    return this.spidi.getPayment(project, sessionId);
  }

  /** Reconciliación: pregunta a SPIDI y actualiza las dos fases. */
  @Post(':sessionId/sync')
  sync(@CurrentProject() project: Project, @Param('sessionId') sessionId: string) {
    return this.spidi.syncPayment(project, sessionId);
  }
}
