import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ArrayMaxSize, IsArray, IsNotEmpty, IsOptional, IsString, IsUrl, Matches, MaxLength } from 'class-validator';

export class CreateProjectDto {
  @ApiProperty({ example: 'delivera', description: 'Identificador estable en minúsculas' })
  @Matches(/^[a-z0-9-]{2,40}$/, { message: 'slug: minúsculas, números y guiones (2-40)' })
  slug: string;

  @ApiProperty({ example: 'DLV', description: 'Prefijo que llevará el identifier de cada pago en SPIDI' })
  @Matches(/^[A-Z0-9]{2,8}$/, { message: 'code: mayúsculas y números (2-8)' })
  code: string;

  @ApiProperty({ example: 'Delivera' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(80)
  name: string;

  @ApiPropertyOptional({ example: ['https://delivera.app'], description: 'Orígenes a los que se puede volver tras pagar' })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(20)
  @IsUrl({ require_tld: false }, { each: true })
  allowedReturnUrls?: string[];

  @ApiPropertyOptional({ description: 'Acuerdo SPIDI propio; si no se indica usa el acuerdo compartido de Flembee' })
  @IsOptional()
  @IsString()
  agreementId?: string;
}
