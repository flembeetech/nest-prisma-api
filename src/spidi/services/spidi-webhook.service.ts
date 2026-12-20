import { Injectable, Logger, UnauthorizedException, BadRequestException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { SpidiConfig } from '../config/spidi.config';
import { isValidSpidiSignature } from '../utils/spidi-signature.util';
import { SpidiPaymentStateService } from './spidi-payment-state.service';

@Injectable()
export class SpidiWebhookService {
  private readonly logger = new Logger(SpidiWebhookService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly cfg: SpidiConfig,
    private readonly state: SpidiPaymentStateService,
  ) {}

  /**
   * 1) verifica la firma sobre el cuerpo crudo (rechaza con 401 si no cuadra),
   * 2) deduplica por idempotency-key, 3) aplica el evento. Responde 2xx rápido.
   */
  async handle(raw: Buffer, headers: Record<string, string | string[] | undefined>) {
    const h = (n: string) => (Array.isArray(headers[n]) ? headers[n][0] : (headers[n] as string | undefined));

    if (!isValidSpidiSignature(raw, h('spidi-timestamp'), h('spidi-signature'), this.cfg.webhookSecret)) {
      throw new UnauthorizedException('Firma inválida');
    }
    const key = h('idempotency-key');
    if (!key) throw new BadRequestException('Falta idempotency-key');

    let body: any;
    try {
      body = JSON.parse(raw.toString('utf8'));
    } catch {
      throw new BadRequestException('Cuerpo no es JSON');
    }
    // Se compara contra el campo `event` del payload, no contra los títulos de la OpenAPI.
    const event: string = body?.event;
    const sessionId: string | undefined = body?.data?.session_payment?.id;

    try {
      await this.prisma.$transaction(async (tx) => {
        await tx.spidiWebhookEvent.create({ data: { idempotencyKey: key, event: String(event), sessionId } });
        await this.apply(event, sessionId, body?.data);
      });
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
        this.logger.log(`Aviso repetido ${key} (${event}): ignorado`);
        return { received: true, duplicate: true };
      }
      throw e;
    }
    return { received: true };
  }

  private async apply(event: string, sessionId: string | undefined, data: any) {
    if (!sessionId) return;
    switch (event) {
      case 'payment_session.paid': // fase 1: ya se puede entregar
        await this.state.markPaid(sessionId);
        break;
      case 'payment_session.accredited': // fase 2: aquí llega bank_reference_id (en data.receiver_credits)
        await this.state.markAccredited(sessionId, data?.receiver_credits);
        break;
      case 'payment_session.accreditation_to_recipient_failed':
        await this.state.markAccreditationFailed(sessionId);
        break;
      default:
        // Evento que no conocemos (created, ..._completed...): se ignora y se responde 2xx.
        break;
    }
  }
}
