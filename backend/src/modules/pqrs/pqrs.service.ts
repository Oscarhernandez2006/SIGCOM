import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, ILike, In, Repository } from 'typeorm';
import { baseCompanyId } from '../../common/companies';
import { ClientRecord } from '../clients/entities/client-record.entity';
import { Order } from '../orders/entities/order.entity';
import { User } from '../users/entities/user.entity';
import { UsersService } from '../users/users.service';
import { CreatePqrsDto, UpdatePqrsDto } from './pqrs.dto';
import { Pqrs, PqrsAttachment } from './pqrs.entity';

export const PQRS_MANAGE_PERMISSION = '/admin/pqrs';
const ALLOWED_FILE_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
  'video/mp4',
  'video/quicktime',
  'video/webm',
]);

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
  ) {}

  canManage(companyId: string, user: User): Promise<boolean> {
    return this.usersService.hasPermissionInCompany(
      user.id,
      companyId,
      PQRS_MANAGE_PERMISSION,
    );
  }

  async searchOrders(companyId: string, user: User, search: string) {
    const query = this.orders
      .createQueryBuilder('orders')
      .innerJoinAndSelect('orders.customer', 'customer')
      .leftJoinAndSelect('orders.items', 'items')
      .where(
        'orders.company_id = :companyId AND orders.seller_id = :sellerId',
        {
          companyId,
          sellerId: user.id,
        },
      );
    if (search.trim()) {
      query.andWhere(
        `(orders.order_number ILIKE :search OR customer.name ILIKE :search OR customer.code ILIKE :search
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
      .take(50)
      .getMany();
    return orders.map((order) => ({
      id: order.id,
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
      customer: order.customer,
      items: order.items.map((item) => ({
        sku: item.sku,
        name: item.productName,
        quantity: item.quantity,
        unitOfMeasure: item.unitOfMeasure,
        unitPrice: item.unitPrice,
        lineTotal: item.lineTotal,
      })),
    }));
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
      createdBy: { id: record.createdBy.id, name: record.createdBy.name },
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
    if (
      files.reduce((total, file) => total + file.size, 0) >
      20 * 1024 * 1024
    ) {
      throw new BadRequestException(
        'Las evidencias no pueden superar 20 MB en total.',
      );
    }
    if (files.some((file) => !ALLOWED_FILE_TYPES.has(file.mimetype))) {
      throw new BadRequestException(
        'Las evidencias deben ser imágenes, PDF o videos MP4, MOV o WebM.',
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
      order = await this.orders.findOne({
        where: { id: dto.orderId, companyId, seller: { id: user.id } },
      });
      if (!order)
        throw new NotFoundException(
          'El pedido no existe o no pertenece al vendedor.',
        );
      customer = order.customer;
    } else if (dto.customerId) {
      customer = await this.clients.findOne({
        where: { id: dto.customerId, companyId: baseCompanyId(companyId) },
      });
      if (!customer)
        throw new NotFoundException('El cliente no pertenece a esta compañía.');
    }
    return this.dataSource.transaction(async (manager) => {
      const record = manager.getRepository(Pqrs).create({
        companyId,
        createdBy: { id: user.id },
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
            mimeType: file.mimetype,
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
      record.createdBy.id !== user.id &&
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
