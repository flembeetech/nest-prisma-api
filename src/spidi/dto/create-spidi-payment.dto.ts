import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsNotEmpty, IsNumber, IsOptional, IsPositive, IsString, IsUrl, MaxLength } from 'class-validator';

export class CreateSpidiPaymentDto {
  @ApiProperty({ example: 50 })
  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  amount: number;

  @ApiProperty({ enum: ['USD', 'EUR', 'COP', 'USDT', 'VES'], example: 'USD' })
  @IsIn(['USD', 'EUR', 'COP', 'USDT', 'VES'])
  currency: string;

  @ApiProperty({ example: 'Pago de pedido' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  description: string;

  @ApiPropertyOptional({ example: 'order-1234', description: 'Tu id de pedido; sirve para buscar en el histórico' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  externalReference?: string;

  @ApiPropertyOptional({
    example: 'https://delivera.app/pago/resultado',
    description: 'A dónde volver tras pagar. Su origen debe estar en allowedReturnUrls del proyecto',
  })
  @IsOptional()
  @IsUrl({ require_tld: false })
  returnUrl?: string;
}
