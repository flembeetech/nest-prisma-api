import { Injectable, Logger, BadGatewayException } from '@nestjs/common';
import { SpidiConfig } from '../config/spidi.config';

export interface SpidiSessionStatus {
  session_id: string;
  status: 'pending' | 'paid' | 'failed' | 'expired';
  session_payment?: {
    receiver_credits?: null | {
      owner?: { amount_ves_credited?: number; bank_reference_id?: string };
      partners?: unknown[];
    };
  };
}

/** Cliente mínimo de la API Productos de SPIDI (Bearer = token de API). */
@Injectable()
export class SpidiClientService {
  private readonly logger = new Logger(SpidiClientService.name);
  constructor(private readonly cfg: SpidiConfig) {}

  private async call<T>(method: 'GET' | 'POST', path: string, body?: unknown): Promise<T> {
    const res = await (globalThis as any).fetch(`${this.cfg.baseUrl}${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${this.cfg.apiToken}`,
        'Content-Type': 'application/json',
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const text = await res.text();
    if (!res.ok) {
      this.logger.error(`SPIDI ${method} ${path} -> ${res.status}: ${text.slice(0, 300)}`);
      throw new BadGatewayException(`SPIDI respondió ${res.status}`);
    }
    return JSON.parse(text) as T;
  }

  async createAgreement(): Promise<string> {
    const r = await this.call<{ data: { agreement_id: string } }>('POST', '/api/v1/ext/agreements', {
      title: 'Cobros de la aplicación',
      description: 'Sin distribución de fondos',
      split: false,
      payment_methods: { immediate_debit: true, crypto: false, mobile_payment: true },
      default_bank_account_id: this.cfg.bankAccountId,
    });
    return r.data.agreement_id;
  }

  async createButtonSession(input: {
    agreement_id: string;
    amount_reference: number;
    currency_reference: string;
    identifier_label: string;
    identifier: string;
    description: string;
    success_url: string;
    failure_url: string;
    webhook_url: string;
    internal_reference?: string;
  }): Promise<{ session_id: string; payment_url: string }> {
    const r = await this.call<{ data: { session_id: string; payment_url: string } }>(
      'POST',
      '/api/v1/ext/payment-sessions/buttons',
      input,
    );
    return r.data;
  }

  async getStatus(sessionId: string): Promise<SpidiSessionStatus> {
    const r = await this.call<{ data: SpidiSessionStatus }>(
      'GET',
      `/api/v1/ext/payment-sessions/status/${encodeURIComponent(sessionId)}`,
    );
    return r.data;
  }
}
