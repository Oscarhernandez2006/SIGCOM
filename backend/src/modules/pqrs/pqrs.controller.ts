import {
  Body,
  Controller,
  DefaultValuePipe,
  Get,
  Param,
  ParseIntPipe,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  Res,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import type { Response } from 'express';
import { CompanyId } from '../../common/decorators/company-id.decorator';
import { CompanyAccessGuard } from '../../common/guards/company-access.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { User } from '../users/entities/user.entity';
import { CreatePqrsDto, CreatePublicPqrsDto, UpdatePqrsDto } from './pqrs.dto';
import { PqrsService } from './pqrs.service';

@Controller('public/pqrs')
@UseGuards(ThrottlerGuard)
export class PublicPqrsController {
  constructor(private readonly service: PqrsService) {}

  @Post()
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @UseInterceptors(
    FilesInterceptor('files', 5, { limits: { fileSize: 10 * 1024 * 1024 } }),
  )
  create(
    @Body() dto: CreatePublicPqrsDto,
    @UploadedFiles() files: Express.Multer.File[] = [],
  ) {
    return this.service.createPublic(dto, files);
  }
}

@Controller('pqrs')
@UseGuards(JwtAuthGuard, CompanyAccessGuard)
export class PqrsController {
  constructor(private readonly service: PqrsService) {}

  @Get('access')
  async access(@CompanyId() companyId: string, @CurrentUser() user: User) {
    return { canManage: await this.service.canManage(companyId, user) };
  }

  @Get('clients')
  clients(@CompanyId() companyId: string, @Query('search') search = '') {
    return this.service.searchClients(companyId, search);
  }

  @Get('orders')
  orders(
    @CompanyId() companyId: string,
    @CurrentUser() user: User,
    @Query('search') search = '',
    @Query('offset', new DefaultValuePipe(0), ParseIntPipe) offset = 0,
  ) {
    return this.service.searchOrders(companyId, user, search, offset);
  }

  @Get('orders/:id/invoices')
  orderInvoices(
    @CompanyId() companyId: string,
    @CurrentUser() user: User,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.service.getOrderInvoices(companyId, user, id);
  }

  @Get()
  list(
    @CompanyId() companyId: string,
    @CurrentUser() user: User,
    @Query('all') all?: string,
  ) {
    return this.service.list(companyId, user, all === 'true');
  }

  @Post()
  @UseInterceptors(
    FilesInterceptor('files', 5, { limits: { fileSize: 10 * 1024 * 1024 } }),
  )
  create(
    @CompanyId() companyId: string,
    @CurrentUser() user: User,
    @Body() dto: CreatePqrsDto,
    @UploadedFiles() files: Express.Multer.File[] = [],
  ) {
    return this.service.create(companyId, user, dto, files);
  }

  @Patch(':id')
  update(
    @CompanyId() companyId: string,
    @CurrentUser() user: User,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdatePqrsDto,
  ) {
    return this.service.update(companyId, user, id, dto);
  }

  @Get(':id/attachments/:fileId')
  async download(
    @CompanyId() companyId: string,
    @CurrentUser() user: User,
    @Param('id', ParseUUIDPipe) id: string,
    @Param('fileId', ParseUUIDPipe) fileId: string,
    @Res() response: Response,
  ) {
    const file = await this.service.download(companyId, user, id, fileId);
    response.setHeader('Content-Type', file.mimeType);
    response.setHeader('X-Content-Type-Options', 'nosniff');
    response.setHeader(
      'Content-Disposition',
      `attachment; filename*=UTF-8''${encodeURIComponent(file.name)}`,
    );
    response.send(file.data);
  }
}
