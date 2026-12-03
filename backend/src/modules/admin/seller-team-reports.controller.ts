import {
  Controller,
  ForbiddenException,
  Get,
  Query,
  Res,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { CompanyId } from '../../common/decorators/company-id.decorator';
import { CompanyAccessGuard } from '../../common/guards/company-access.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { UsersService } from '../users/users.service';
import { AdminReportsService } from './admin-reports.service';
import { CALL_CENTER_SELLER_CODES } from './seller-sales-report';

const CALL_CENTER_REPORT_PERMISSION = '/equipo/ventas';

@ApiTags('team-reports')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, CompanyAccessGuard)
@Controller('team-reports')
export class SellerTeamReportsController {
  constructor(
    private readonly reportsService: AdminReportsService,
    private readonly usersService: UsersService,
  ) {}

  private async assertCallCenterAccess(userId: string, companyId: string) {
    if (
      companyId !== '3' ||
      !(await this.usersService.hasPermissionInCompany(
        userId,
        companyId,
        CALL_CENTER_REPORT_PERMISSION,
      ))
    ) {
      throw new ForbiddenException('No tienes acceso al informe del equipo.');
    }
  }

  private period(month?: string, year?: string) {
    const now = new Date();
    return {
      month: Number(month) || now.getMonth() + 1,
      year: Number(year) || now.getFullYear(),
    };
  }

  @Get('call-center/seller-sales')
  async sellerSales(
    @CompanyId() companyId: string,
    @CurrentUser('id') userId: string,
    @Query('month') month?: string,
    @Query('year') year?: string,
  ) {
    await this.assertCallCenterAccess(userId, companyId);
    const period = this.period(month, year);
    return this.reportsService.getSellerSalesReport(
      companyId,
      period.month,
      period.year,
      CALL_CENTER_SELLER_CODES,
    );
  }

  @Get('call-center/seller-sales/pdf')
  async sellerSalesPdf(
    @CompanyId() companyId: string,
    @CurrentUser('id') userId: string,
    @Query('month') month: string,
    @Query('year') year: string,
    @Res() res: Response,
  ) {
    await this.assertCallCenterAccess(userId, companyId);
    const period = this.period(month, year);
    const { buffer } = await this.reportsService.getSellerSalesReportPdf(
      companyId,
      period.month,
      period.year,
      CALL_CENTER_SELLER_CODES,
    );
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="ventas-call-center-${period.year}-${String(period.month).padStart(2, '0')}.pdf"`,
    );
    res.send(buffer);
  }

  @Get('call-center/seller-sales/excel')
  async sellerSalesExcel(
    @CompanyId() companyId: string,
    @CurrentUser('id') userId: string,
    @Query('month') month: string,
    @Query('year') year: string,
    @Res() res: Response,
  ) {
    await this.assertCallCenterAccess(userId, companyId);
    const period = this.period(month, year);
    const { buffer } = await this.reportsService.getSellerSalesReportExcel(
      companyId,
      period.month,
      period.year,
      CALL_CENTER_SELLER_CODES,
    );
    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    );
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="ventas-call-center-${period.year}-${String(period.month).padStart(2, '0')}.xlsx"`,
    );
    res.send(buffer);
  }
}
