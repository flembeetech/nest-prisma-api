import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, Project } from '@prisma/client';
import { randomBytes } from 'crypto';
import { PrismaService } from '../../prisma/prisma.service';
import { SpidiClientService } from './spidi-client.service';
import { SpidiConfig } from '../config/spidi.config';
import { SpidiPaymentStateService } from './spidi-payment-state.service';
import { CreateSpidiPaymentDto } from '../dto/create-spidi-payment.dto';
import { ListSpidiPaymentsDto } from '../dto/list-spidi-payments.dto';
import { isAllowedReturnUrl } from '../../project/utils/api-key.util';

const SHARED_AGREEMENT_KEY = 'shared_agreement_id';

@Injectable()
export class SpidiService {
  private sharedAgreementId?: string;

  constructor(
    private readonly prisma: PrismaService,
    private readonly client: SpidiClientService,
    private readonly cfg: SpidiConfig,
    private readonly state: SpidiPaymentStateService,
  ) {}

  /**
   * Acuerdo del proyecto si tiene uno propio; si no, el acuerdo compartido de Flembee:
   * variable de entorno -> guardado en base de datos -> se crea una vez y se guarda.
   */
  private async ensureAgreement(project: Project): Promise<string> {
    if (project.agreementId) return project.agreementId;
    if (this.cfg.agreementId) return this.cfg.agreementId;
    if (this.sharedAgreementId) return this.sharedAgreementId;

    const saved = await this.prisma.spidiSetting.findUnique({ where: { key: SHARED_AGREEMENT_KEY } });
    if (saved) return (this.sharedAgreementId = saved.value);

    const created = await this.client.createAgreement();
    try {
      await this.prisma.spidiSetting.create({ data: { key: SHARED_AGREEMENT_KEY, value: created } });
      return (this.sharedAgreementId = created);
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
        const winner = await this.prisma.spidiSetting.findUnique({ where: { key: SHARED_AGREEMENT_KEY } });
        return (this.sharedAgreementId = winner.value); // otra petición se adelantó: se usa el suyo
      }
      throw e;
    }
  }

  async createPayment(project: Project, dto: CreateSpidiPaymentDto) {
    if (dto.returnUrl && !isAllowedReturnUrl(dto.returnUrl, project.allowedReturnUrls)) {
      throw new BadRequestException('returnUrl: su origen no está permitido para este proyecto');
    }
    const agreementId = await this.ensureAgreement(project);
    // El prefijo del proyecto se ve en SPIDI Center, en la traza y al conciliar el banco.
    const identifier = `${project.code}-${randomBytes(6).toString('hex').toUpperCase()}`;
    const base = this.cfg.publicBaseUrl;
    const back = `${base}/spidi/return?identifier=${identifier}`;

    const session = await this.client.createButtonSession({
      agreement_id: agreementId,
      amount_reference: dto.amount,
      currency_reference: dto.currency,
      identifier_label: 'Pedido',
      identifier,
      description: dto.description,
      // La redirección NO confirma nada: /spidi/return verifica el status en el servidor.
      success_url: back,
      failure_url: back,
      webhook_url: `${base}/spidi/webhooks`,
      internal_reference: project.slug,
    });

    // El session_id es la única llave de vuelta (no hay forma de listar sesiones): se guarda ya.
    return this.prisma.spidiPayment.create({
      data: {
        projectId: project.id,
        sessionId: session.session_id,
        agreementId,
        identifier,
        description: dto.description,
        amountReference: dto.amount,
        currencyReference: dto.currency,
        paymentUrl: session.payment_url,
        returnUrl: dto.returnUrl,
        externalReference: dto.externalReference,
      },
    });
  }

  /** Histórico del proyecto, más reciente primero, paginado por cursor. */
  async listPayments(project: Project, q: ListSpidiPaymentsDto) {
    const limit = Math.min(Math.max(parseInt(q.limit ?? '20', 10) || 20, 1), 100);
    const cursor = q.cursor ? parseInt(q.cursor, 10) : undefined;
    if (q.cursor && !Number.isInteger(cursor)) throw new BadRequestException('cursor inválido');
    const createdAt: Prisma.DateTimeFilter = {};
    for (const [k, v] of [['gte', q.from], ['lte', q.to]] as const) {
      if (!v) continue;
      const d = new Date(v);
      if (isNaN(d.getTime())) throw new BadRequestException(`Fecha inválida: ${v}`);
      createdAt[k] = d;
    }

    const rows = await this.prisma.spidiPayment.findMany({
      where: {
        projectId: project.id, // el proyecto nunca ve pagos de otro
        status: q.status,
        accredited: q.accredited === undefined ? undefined : q.accredited === 'true',
        externalReference: q.externalReference,
        ...(q.from || q.to ? { createdAt } : {}),
        ...(cursor ? { id: { lt: cursor } } : {}),
      },
      orderBy: { id: 'desc' },
      take: limit + 1,
    });
    const items = rows.slice(0, limit);
    return { items, nextCursor: rows.length > limit ? String(items[items.length - 1].id) : null };
  }

  async getPayment(project: Project, sessionId: string) {
    const p = await this.prisma.spidiPayment.findFirst({ where: { sessionId, projectId: project.id } });
    if (!p) throw new NotFoundException('Pago no encontrado');
    return p;
  }

  async syncPayment(project: Project, sessionId: string) {
    await this.getPayment(project, sessionId); // 404 si es de otro proyecto
    return this.syncFromStatus(sessionId);
  }

  /** Confirma contra SPIDI (pull) y actualiza las dos fases. Respaldo del webhook. */
  private async syncFromStatus(sessionId: string) {
    const s = await this.client.getStatus(sessionId);
    if (s.status === 'paid') await this.state.markPaid(sessionId);
    else if (s.status === 'failed' || s.status === 'expired') await this.state.markTerminal(sessionId, s.status);
    // La fase 2 NO está en status: está en receiver_credits (null hasta que ocurre).
    const credits = s.session_payment?.receiver_credits;
    if (credits) await this.state.markAccredited(sessionId, credits);
    return this.prisma.spidiPayment.findUnique({ where: { sessionId } });
  }

  /** success_url / failure_url: confirma en el servidor y, si procede, devuelve al usuario a su front. */
  async handleReturn(identifier: string) {
    const found = await this.prisma.spidiPayment.findUnique({ where: { identifier }, include: { project: true } });
    if (!found) throw new NotFoundException('Pago no encontrado');
    const payment = await this.syncFromStatus(found.sessionId);

    let redirectUrl: string | null = null;
    if (found.returnUrl && isAllowedReturnUrl(found.returnUrl, found.project.allowedReturnUrls)) {
      const u = new URL(found.returnUrl);
      u.searchParams.set('identifier', payment.identifier);
      u.searchParams.set('status', payment.status);
      if (payment.externalReference) u.searchParams.set('reference', payment.externalReference);
      redirectUrl = u.toString();
    }
    return {
      redirectUrl,
      result: { identifier: payment.identifier, status: payment.status, accredited: payment.accredited },
    };
  }
}
