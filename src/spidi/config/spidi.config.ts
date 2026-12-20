import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

/** Toda la configuración viene del entorno (spidi.env en local). Nada incrustado. */
@Injectable()
export class SpidiConfig {
  constructor(private readonly config: ConfigService) {}

  private required(name: string): string {
    const v = this.config.get<string>(name);
    if (!v) throw new Error(`Falta la variable de entorno ${name}`);
    return v;
  }

  get baseUrl() { return this.required('SPIDI_BASE_URL').replace(/\/$/, ''); }
  get apiToken() { return this.required('SPIDI_API_TOKEN'); }
  get webhookSecret() { return this.required('SPIDI_WEBHOOK_SECRET'); }
  get publicBaseUrl() { return this.required('PUBLIC_BASE_URL').replace(/\/$/, ''); }
  get bankAccountId() { return this.required('SPIDI_BANK_ACCOUNT_ID'); }
  /** Opcional: si ya tienes un acuerdo, no se crea otro. */
  get agreementId() { return this.config.get<string>('SPIDI_AGREEMENT_ID'); }
}
