import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

type Credits = { owner?: { amount_ves_credited?: number; bank_reference_id?: string } } | null | undefined;

/**
 * Las dos fases son estados DISTINTOS y se guardan por separado:
 *  - fase 1: status (pending -> paid). Aquí ya se puede entregar el producto.
 *  - fase 2: accredited + bankReferenceId. 'accredited' nunca es un valor de status.
 * Webhook y consulta de status usan estas mismas funciones: son idempotentes y no retroceden.
 */
@Injectable()
export class SpidiPaymentStateService {
  constructor(private readonly prisma: PrismaService) {}

  /** bank_reference_id llega como "<referencia>|<comisión>": solo la izquierda casa con el banco. */
  static bankReference(raw?: string): string | null {
    return raw ? String(raw).split('|')[0] : null;
  }

  markPaid(sessionId: string) {
    return this.prisma.spidiPayment.updateMany({
      where: { sessionId, status: 'pending' },
      data: { status: 'paid', paidAt: new Date() },
    });
  }

  markTerminal(sessionId: string, status: 'failed' | 'expired') {
    return this.prisma.spidiPayment.updateMany({ where: { sessionId, status: 'pending' }, data: { status } });
  }

  async markAccredited(sessionId: string, credits: Credits) {
    const now = new Date();
    // Una acreditación implica que el pago ya ocurrió, aunque su aviso llegue desordenado.
    await this.prisma.spidiPayment.updateMany({
      where: { sessionId, status: 'pending' },
      data: { status: 'paid', paidAt: now },
    });
    return this.prisma.spidiPayment.updateMany({
      where: { sessionId, accredited: false },
      data: {
        accredited: true,
        accreditedAt: now,
        amountVesCredited: credits?.owner?.amount_ves_credited ?? null,
        bankReferenceId: SpidiPaymentStateService.bankReference(credits?.owner?.bank_reference_id),
      },
    });
  }

  markAccreditationFailed(sessionId: string) {
    return this.prisma.spidiPayment.updateMany({
      where: { sessionId },
      data: { accreditationFailedAt: new Date() },
    });
  }
}
