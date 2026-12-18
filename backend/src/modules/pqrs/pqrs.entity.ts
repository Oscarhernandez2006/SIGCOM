import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { BaseEntity } from '../../common/entities/base.entity';
import { User } from '../users/entities/user.entity';
import { Order } from '../orders/entities/order.entity';
import { ClientRecord } from '../clients/entities/client-record.entity';

@Entity('pqrs')
@Index('idx_pqrs_company_created', ['companyId', 'createdAt'])
export class Pqrs extends BaseEntity {
  @Column({ name: 'company_id' })
  companyId: string;

  @ManyToOne(() => User, { nullable: true })
  @JoinColumn({ name: 'created_by_id' })
  createdBy: User | null;

  @ManyToOne(() => Order, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'order_id' })
  order: Order | null;

  @ManyToOne(() => ClientRecord, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'customer_id' })
  customer: ClientRecord | null;

  @Column({ name: 'customer_name' })
  customerName: string;

  @Column({ name: 'customer_nit' })
  customerNit: string;

  @Column({ name: 'received_date', type: 'date' })
  receivedDate: string;

  @Column({ name: 'contact_name' })
  contactName: string;

  @Column({ name: 'contact_phone' })
  contactPhone: string;

  @Column({ name: 'contact_email' })
  contactEmail: string;

  @Column()
  type: string;

  @Column({ name: 'product_service' })
  productService: string;

  @Column({ name: 'invoice_number', default: '' })
  invoiceNumber: string;

  @Column({ default: '' })
  lot: string;

  @Column({ name: 'delivery_date', type: 'date', nullable: true })
  deliveryDate: string | null;

  @Column({ default: '' })
  quantity: string;

  @Column({ type: 'text' })
  description: string;

  @Column({ name: 'requested_solution', type: 'text' })
  requestedSolution: string;

  @Column({ name: 'signature_name', default: '' })
  signatureName: string;

  @Column({ name: 'signature_accepted', default: false })
  signatureAccepted: boolean;

  @Column({ default: 'pendiente' })
  status: string;

  @Column({ name: 'management_note', type: 'text', default: '' })
  managementNote: string;
}

@Entity('pqrs_attachments')
export class PqrsAttachment extends BaseEntity {
  @ManyToOne(() => Pqrs, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'pqrs_id' })
  pqrs: Pqrs;

  @Column()
  name: string;

  @Column({ name: 'mime_type' })
  mimeType: string;

  @Column({ type: 'integer' })
  size: number;

  @Column({ type: 'bytea', select: false })
  data: Buffer;
}
