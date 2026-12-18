import {
  IsBooleanString,
  IsDateString,
  IsEmail,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
} from 'class-validator';

export class CreatePqrsDto {
  @IsOptional() @IsUUID() orderId?: string;
  @IsOptional() @IsUUID() customerId?: string;
  @IsString() @IsNotEmpty() @MaxLength(200) customerName: string;
  @IsString() @IsNotEmpty() @MaxLength(50) customerNit: string;
  @IsDateString() receivedDate: string;
  @IsString() @IsNotEmpty() @MaxLength(200) contactName: string;
  @IsString() @IsNotEmpty() @MaxLength(50) contactPhone: string;
  @IsEmail() @MaxLength(200) contactEmail: string;
  @IsIn(['peticion', 'queja', 'reclamo', 'sugerencia', 'felicitacion'])
  type: string;
  @IsString() @IsNotEmpty() @MaxLength(300) productService: string;
  @IsOptional() @IsString() @MaxLength(500) invoiceNumber?: string;
  @IsOptional() @IsString() @MaxLength(100) lot?: string;
  @IsOptional() @IsDateString() deliveryDate?: string;
  @IsOptional() @IsString() @MaxLength(100) quantity?: string;
  @IsString() @IsNotEmpty() @MaxLength(10000) description: string;
  @IsString() @IsNotEmpty() @MaxLength(10000) requestedSolution: string;
  @IsOptional() @IsString() @MaxLength(200) signatureName?: string;
  @IsOptional() @IsBooleanString() signatureAccepted?: string;
}

export class CreatePublicPqrsDto {
  @IsString() @Matches(/\S/) @MaxLength(200) customerName: string;
  @IsString() @Matches(/\S/) @MaxLength(50) customerNit: string;
  @IsString() @Matches(/\S/) @MaxLength(200) contactName: string;
  @IsString() @Matches(/\S/) @MaxLength(50) contactPhone: string;
  @IsEmail() @MaxLength(200) contactEmail: string;
  @IsIn(['peticion', 'queja', 'reclamo', 'sugerencia', 'felicitacion'])
  type: string;
  @IsString() @Matches(/\S/) @MaxLength(300) productService: string;
  @IsOptional() @IsDateString() deliveryDate?: string;
  @IsOptional() @IsString() @MaxLength(100) quantity?: string;
  @IsString() @Matches(/\S/) @MaxLength(10000) description: string;
  @IsString() @Matches(/\S/) @MaxLength(10000) requestedSolution: string;
  @IsOptional() @IsString() @MaxLength(200) signatureName?: string;
  @IsOptional() @IsBooleanString() signatureAccepted?: string;
}

export class UpdatePqrsDto {
  @IsIn(['pendiente', 'en_gestion', 'cerrada']) status: string;
  @IsOptional() @IsString() @MaxLength(10000) managementNote?: string;
}
