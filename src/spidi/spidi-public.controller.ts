import { Controller, Get, HttpCode, Post, Query, Req, Res } from '@nestjs/common';
import { ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { SpidiService } from './services/spidi.service';
import { SpidiWebhookService } from './services/spidi-webhook.service';

/** Rutas sin API key: las llama SPIDI o el navegador del pagador. */
@Controller('spidi')
@ApiTags('spidi')
export class SpidiPublicController {
  constructor(
    private readonly spidi: SpidiService,
    private readonly webhooks: SpidiWebhookService,
  ) {}

  /** success_url / failure_url: la redirección no prueba el pago; se confirma en el servidor. */
  @Get('return')
  async back(@Query('identifier') identifier: string, @Res() res: any) {
    const { redirectUrl, result } = await this.spidi.handleReturn(identifier);
    return redirectUrl ? res.redirect(302, redirectUrl) : res.json(result);
  }

  /** Cuerpo CRUDO (Buffer): lo deja así express.raw registrado en main.ts. */
  @Post('webhooks')
  @HttpCode(200)
  @ApiOkResponse({ description: 'Aviso verificado' })
  webhook(@Req() req: any) {
    return this.webhooks.handle(req.body as Buffer, req.headers);
  }
}
