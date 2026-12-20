import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional, IsString } from 'class-validator';

/** Todo llega como string (query); el servicio lo convierte y acota. */
export class ListSpidiPaymentsDto {
  @ApiPropertyOptional({ enum: ['pending', 'paid', 'failed', 'expired'] })
  @IsOptional()
  @IsIn(['pending', 'paid', 'failed', 'expired'])
  status?: string;

  @ApiPropertyOptional({ description: 'true = ya acreditados (fase 2)' })
  @IsOptional()
  @IsIn(['true', 'false'])
  accredited?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  externalReference?: string;

  @ApiPropertyOptional({ description: 'ISO 8601, desde' })
  @IsOptional()
  @IsString()
  from?: string;

  @ApiPropertyOptional({ description: 'ISO 8601, hasta' })
  @IsOptional()
  @IsString()
  to?: string;

  @ApiPropertyOptional({ description: '1-100, por defecto 20' })
  @IsOptional()
  @IsString()
  limit?: string;

  @ApiPropertyOptional({ description: 'nextCursor de la página anterior' })
  @IsOptional()
  @IsString()
  cursor?: string;
}
