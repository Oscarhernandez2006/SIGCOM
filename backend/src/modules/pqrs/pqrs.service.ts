import { HttpService } from '@nestjs/axios';
import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { extname } from 'node:path';
import { firstValueFrom } from 'rxjs';
import { DataSource, ILike, In, Repository } from 'typeorm';
import {
  baseCompanyId,
  getOperationCenter,
  isNamNamDocType,
  virtualOperationCentersForBase,
} from '../../common/companies';
import { ClientRecord } from '../clients/entities/client-record.entity';
import { Order } from '../orders/entities/order.entity';
import { User, UserRole } from '../users/entities/user.entity';
import { UsersService } from '../users/users.service';
import { CreatePqrsDto, CreatePublicPqrsDto, UpdatePqrsDto } from './pqrs.dto';
import { Pqrs, PqrsAttachment } from './pqrs.entity';

export const PQRS_MANAGE_PERMISSION = '/admin/pqrs';
const ALLOWED_FILE_TYPES: Record<string, string> = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.pdf': 'application/pdf',
  '.doc': 'application/msword',
  '.docx':
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.xls': 'application/vnd.ms-excel',
  '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  '.ppt': 'application/vnd.ms-powerpoint',
  '.pptx':
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  '.txt': 'text/plain',
  '.csv': 'text/csv',
  '.mp4': 'video/mp4',
  '.mov': 'video/quicktime',
  '.webm': 'video/webm',
};

interface InvoiceOrderResponse {
  pedidos?: {
    cia: number;
    pedido_siesa: string;
    co_pedido: string;
    referencias_pedido?: string[];
    validacion?: { coincide: boolean };
    facturas?: {
      numero_factura: string;
      fecha_factura: string;
      factura_valor_neto: number;
      items?: {
        referencia: string;
        descripcion: string;
        unidad_medida: string;
        cantidad: number;
      }[];
    }[];
  }[];
}

@Injectable()
export class PqrsService {
  constructor(
    @InjectRepository(Pqrs) private readonly pqrsRepository: Repository<Pqrs>,
    @InjectRepository(PqrsAttachment)
    private readonly attachments: Repository<PqrsAttachment>,
    @InjectRepository(Order) private readonly orders: Repository<Order>,
    @InjectRepository(ClientRecord)
    private readonly clients: Repository<ClientRecord>,
    private readonly usersService: UsersService,
    private readonly dataSource: DataSource,
    private readonly http: HttpService,
    private readonly config: ConfigService,
  ) {}

  canManage(companyId: string, user: User): Promise<boolean> {
    return this.usersService.hasPermissionInCompany(
      user.id,
      companyId,
      PQRS_MANAGE_PERMISSION,
    );
  }

  async searchOrders(
    companyId: string,
    user: User,
    search: string,
    offset: number,
  ) {
    if (!Number.isSafeInteger(offset) || offset < 0)
      throw new BadRequestException('La página de pedidos no es válida.');
    const pageSize = 30;
    const query = this.orders
      .createQueryBuilder('orders')
      .innerJoinAndSelect('orders.customer', 'customer')
      .innerJoinAndSelect('orders.seller', 'seller')
      .leftJoinAndSelect('orders.items', 'items');
    if (user.role !== UserRole.ADMIN) {
      query.where(
        'orders.company_id = :companyId AND orders.seller_id = :sellerId',
        {
          companyId,
          sellerId: user.id,
        },
      );
    }
    if (search.trim()) {
      query.andWhere(
        `(orders.order_number ILIKE :search OR orders.second_number ILIKE :search OR customer.name ILIKE :search OR customer.code ILIKE :search
          OR EXISTS (SELECT 1 FROM order_items searched_items
            WHERE searched_items.order_id = orders.id
              AND (searched_items.sku ILIKE :search OR searched_items.product_name ILIKE :search)))`,
        {
          search: `%${search.trim()}%`,
        },
      );
    }
    const orders = await query
      .orderBy('orders.created_at', 'DESC')
      .addOrderBy('orders.id', 'DESC')
      .skip(offset)
      .take(pageSize + 1)
      .getMany();
    return {
      nextOffset: orders.length > pageSize ? offset + pageSize : null,
      items: orders.slice(0, pageSize).map((order) => ({
        id: order.id,
        companyId: order.companyId,
        orderNumber: order.orderNumber,
        secondNumber: order.secondNumber,
        type: order.type,
        status: order.status,
        createdAt: order.createdAt,
        deliveryDate: order.deliveryDate,
        deliveryType: order.deliveryType,
        total: order.total,
        notes: order.notes,
        logisticsNote: order.logisticsNote,
        sellerName: order.seller.name,
        customer: order.customer,
        items: order.items.map((item) => ({
          sku: item.sku,
          name: item.productName,
          quantity: item.quantity,
          unitOfMeasure: item.unitOfMeasure,
          unitPrice: item.unitPrice,
          lineTotal: item.lineTotal,
        })),
      })),
    };
  }

  async getOrderInvoices(companyId: string, user: User, id: string) {
    const order = await this.orders.findOne({
      where: {
        id,
        companyId,
        ...(user.role === UserRole.ADMIN ? {} : { seller: { id: user.id } }),
      },
      relations: { customer: true, items: true },
    });
    if (!order) throw new NotFoundException('Pedido no encontrado.');

    const baseUrl = this.config.get<string>('priceLists.baseUrl');
    const token = this.config.get<string>('priceLists.token');
    if (!baseUrl || !token)
      throw new ServiceUnavailableException(
        'No está configurada la consulta de facturas.',
      );

    const references = [
      ...new Set(order.items.map((item) => item.sku.trim()).filter(Boolean)),
    ];
    const numbers = [order.orderNumber, order.secondNumber].filter(
      (number): number is string => Boolean(number),
    );
    const invoices: NonNullable<
      NonNullable<InvoiceOrderResponse['pedidos']>[number]['facturas']
    > = [];
    const missing: string[] = [];
    const ambiguous: string[] = [];
    const pending: string[] = [];

    for (const [index, number] of numbers.entries()) {
      let data: InvoiceOrderResponse;
      try {
        const response = await firstValueFrom(
          this.http.get<InvoiceOrderResponse>(
            `${baseUrl.replace(/\/$/, '')}/ventas/factura-pedido-sigcom`,
            {
              params: {
                pedido: number,
                cia: baseCompanyId(companyId),
                nit: order.customer.code,
                ...(order.deliveryDate ? { fecha: order.deliveryDate } : {}),
                ...(!order.secondNumber
                  ? {
                      valor: Number(order.total),
                      referencias: references.join(','),
                    }
                  : {}),
              },
              headers: { 'X-API-Key': token },
              timeout: this.config.get<number>('priceLists.timeoutMs') ?? 30000,
              validateStatus: (status) => status === 200 || status === 404,
            },
          ),
        );
        data = response.data;
        if (response.status === 404) {
          missing.push(number);
          continue;
        }
        if (!Array.isArray(data?.pedidos))
          throw new Error('Respuesta inválida');
      } catch {
        throw new ServiceUnavailableException(
          'No se pudo consultar la factura en Siesa.',
        );
      }

      const operationCenter = getOperationCenter(companyId);
      const excludedCenters = virtualOperationCentersForBase(
        baseCompanyId(companyId),
      );
      const matches = data.pedidos.filter((candidate) => {
        const documentType = (candidate.pedido_siesa ?? '')
          .split('-')[0]
          .trim()
          .toUpperCase();
        const typeMatches =
          order.type === 'namnam'
            ? isNamNamDocType(documentType)
            : order.type === 'subproducto'
              ? order.secondNumber
                ? documentType === (index === 0 ? 'SPB' : 'SPP')
                : ['SPB', 'SPP'].includes(documentType)
              : documentType === 'PVA';
        const center = String(candidate.co_pedido ?? '').trim();
        return (
          String(candidate.cia) === baseCompanyId(companyId) &&
          candidate.validacion?.coincide === true &&
          typeMatches &&
          Boolean(center) &&
          (operationCenter
            ? center === operationCenter
            : !excludedCenters.includes(center)) &&
          (!order.secondNumber ||
            ((candidate.referencias_pedido ?? []).length > 0 &&
              (candidate.referencias_pedido ?? []).every((reference) =>
                references.includes(String(reference).trim()),
              )))
        );
      });
      if (matches.length > 1) {
        ambiguous.push(number);
      } else if (matches.length === 0) {
        missing.push(number);
      } else {
        const foundInvoices = matches[0].facturas ?? [];
        if (!Array.isArray(foundInvoices))
          throw new ServiceUnavailableException(
            'La respuesta de facturas de Siesa no es válida.',
          );
        if (foundInvoices.some((invoice) => !invoice.numero_factura?.trim()))
          throw new ServiceUnavailableException(
            'Siesa devolvió una factura sin número.',
          );
        if (!foundInvoices.length) pending.push(number);
        invoices.push(...foundInvoices);
      }
    }

    return {
      missing,
      ambiguous,
      pending,
      invoices: [
        ...new Map(
          invoices.map((invoice) => [invoice.numero_factura, invoice]),
        ).values(),
      ].map((invoice) => ({
        number: invoice.numero_factura,
        date: invoice.fecha_factura,
        total: invoice.factura_valor_neto,
        items: (invoice.items ?? []).map((item) => ({
          sku: String(item.referencia ?? '').trim(),
          name: item.descripcion,
          unit: item.unidad_medida,
          quantity:
            item.cantidad == null || !Number.isFinite(Number(item.cantidad))
              ? null
              : Number(item.cantidad),
        })),
      })),
    };
  }

  async searchClients(companyId: string, search: string) {
    const term = search.trim();
    if (term.length < 2) return [];
    return this.clients.find({
      select: {
        id: true,
        name: true,
        code: true,
        branch: true,
        phone: true,
        email: true,
      },
      where: [
        { companyId: baseCompanyId(companyId), name: ILike(`%${term}%`) },
        { companyId: baseCompanyId(companyId), code: ILike(`%${term}%`) },
      ],
      order: { name: 'ASC' },
      take: 30,
    });
  }

  async list(companyId: string, user: User, all: boolean) {
    if (all && !(await this.canManage(companyId, user)))
      throw new ForbiddenException();
    const records = await this.pqrsRepository.find({
      where: all ? { companyId } : { companyId, createdBy: { id: user.id } },
      relations: { createdBy: true, order: true },
      order: { createdAt: 'DESC' },
      take: 500,
    });
    const files = records.length
      ? await this.attachments.find({
          where: { pqrs: { id: In(records.map((record) => record.id)) } },
          relations: { pqrs: true },
        })
      : [];
    return records.map((record) => ({
      ...record,
      createdBy: record.createdBy
        ? { id: record.createdBy.id, name: record.createdBy.name }
        : null,
      source: record.createdBy ? 'internal' : 'web',
      order: record.order
        ? { id: record.order.id, orderNumber: record.order.orderNumber }
        : null,
      attachments: files
        .filter((file) => file.pqrs.id === record.id)
        .map((file) => ({
          id: file.id,
          name: file.name,
          mimeType: file.mimeType,
          size: file.size,
        })),
    }));
  }

  async create(
    companyId: string,
    user: User,
    dto: CreatePqrsDto,
    files: Express.Multer.File[],
  ) {
    return this.createRecord(companyId, user, dto, files);
  }

  async createPublic(dto: CreatePublicPqrsDto, files: Express.Multer.File[]) {
    return this.createRecord(
      '3',
      null,
      {
        customerName: dto.customerName,
        customerNit: dto.customerNit,
        contactName: dto.contactName,
        contactPhone: dto.contactPhone,
        contactEmail: dto.contactEmail,
        type: dto.type,
        productService: dto.productService,
        deliveryDate: dto.deliveryDate,
        quantity: dto.quantity,
        description: dto.description,
        requestedSolution: dto.requestedSolution,
        signatureName: dto.signatureName,
        signatureAccepted: dto.signatureAccepted,
        receivedDate: new Date().toLocaleDateString('sv-SE', {
          timeZone: 'America/Bogota',
        }),
      },
      files,
    );
  }

  private async createRecord(
    companyId: string,
    user: User | null,
    dto: CreatePqrsDto,
    files: Express.Multer.File[],
  ) {
    if (
      files.reduce((total, file) => total + file.size, 0) >
      20 * 1024 * 1024
    ) {
      throw new BadRequestException(
        'Las evidencias no pueden superar 20 MB en total.',
      );
    }
    if (
      files.some(
        (file) => !ALLOWED_FILE_TYPES[extname(file.originalname).toLowerCase()],
      )
    ) {
      throw new BadRequestException(
        'Adjunta imágenes, PDF, documentos de Office, texto o videos MP4, MOV o WebM.',
      );
    }
    if (dto.signatureAccepted === 'true' && !dto.signatureName?.trim()) {
      throw new BadRequestException(
        'Escribe el nombre de quien acepta la solicitud.',
      );
    }
    let order: Order | null = null;
    let customer: ClientRecord | null = null;
    if (dto.orderId) {
      if (!user) throw new ForbiddenException();
      order = await this.orders.findOne({
        where: {
          id: dto.orderId,
          companyId,
          ...(user.role === UserRole.ADMIN ? {} : { seller: { id: user.id } }),
        },
      });
      if (!order)
        throw new NotFoundException(
          'El pedido no existe o no pertenece al vendedor.',
        );
      customer = order.customer;
    } else if (dto.customerId) {
      if (!user) throw new ForbiddenException();
      customer = await this.clients.findOne({
        where: { id: dto.customerId, companyId: baseCompanyId(companyId) },
      });
      if (!customer)
        throw new NotFoundException('El cliente no pertenece a esta compañía.');
    }
    return this.dataSource.transaction(async (manager) => {
      const record = manager.getRepository(Pqrs).create({
        companyId,
        createdBy: user ? { id: user.id } : null,
        order,
        customer,
        customerName: customer?.name ?? dto.customerName.trim(),
        customerNit: customer?.code ?? dto.customerNit.trim(),
        receivedDate: dto.receivedDate,
        contactName: dto.contactName.trim(),
        contactPhone: dto.contactPhone.trim(),
        contactEmail: dto.contactEmail.trim(),
        type: dto.type,
        productService: dto.productService.trim(),
        invoiceNumber: dto.invoiceNumber?.trim() ?? '',
        lot: dto.lot?.trim() ?? '',
        deliveryDate: dto.deliveryDate || null,
        quantity: dto.quantity?.trim() ?? '',
        description: dto.description.trim(),
        requestedSolution: dto.requestedSolution.trim(),
        signatureName: dto.signatureName?.trim() ?? '',
        signatureAccepted: dto.signatureAccepted === 'true',
      });
      const saved = await manager.getRepository(Pqrs).save(record);
      if (files.length) {
        await manager.getRepository(PqrsAttachment).save(
          files.map((file) => ({
            pqrs: { id: saved.id },
            name: file.originalname.slice(0, 255),
            mimeType:
              ALLOWED_FILE_TYPES[extname(file.originalname).toLowerCase()],
            size: file.size,
            data: file.buffer,
          })),
        );
      }
      return { id: saved.id };
    });
  }

  async update(companyId: string, user: User, id: string, dto: UpdatePqrsDto) {
    if (!(await this.canManage(companyId, user)))
      throw new ForbiddenException();
    const record = await this.pqrsRepository.findOne({
      where: { id, companyId },
    });
    if (!record) throw new NotFoundException('PQRS no encontrada.');
    record.status = dto.status;
    record.managementNote = dto.managementNote?.trim() ?? '';
    await this.pqrsRepository.save(record);
    return { id: record.id };
  }

  async download(
    companyId: string,
    user: User,
    pqrsId: string,
    fileId: string,
  ) {
    const record = await this.pqrsRepository.findOne({
      where: { id: pqrsId, companyId },
      relations: { createdBy: true },
    });
    if (!record) throw new NotFoundException('PQRS no encontrada.');
    if (
      record.createdBy?.id !== user.id &&
      !(await this.canManage(companyId, user))
    ) {
      throw new ForbiddenException();
    }
    const file = await this.attachments.findOne({
      where: { id: fileId, pqrs: { id: pqrsId } },
      select: { id: true, name: true, mimeType: true, data: true },
    });
    if (!file) throw new NotFoundException('Evidencia no encontrada.');
    return file;
  }
}
