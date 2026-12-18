import { useState } from 'react';
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import { ArrowLeft, CalendarDays, ChevronRight, ClipboardList, ExternalLink, Eye, FilePlus2, FileText, Globe2, Paperclip, Search, UserRound, X } from 'lucide-react';
import { useCompany } from '@/company/useCompany';
import {
  BrandButton,
  BrandInput,
  BrandTextarea,
  Hero,
  Modal,
  PageBackground,
  Segmented,
  StatusPill,
} from '@/components/brand/PageShell';
import { api } from '@/lib/api';
import { PqrsAttachmentPreview } from '@/components/pqrs/PqrsAttachmentPreview';
import { formatDate, formatMoney, todayISO } from '@/lib/format';
import { BRAND } from '@/lib/brand';
import { PQRS_ATTACHMENT_ACCEPT } from '@/lib/pqrs-files';
import { orderNos } from '@/lib/utils';
import { statusStyle } from '@/components/orders/order-status';
import type { Client, DeliveryType, OrderStatus } from '@/types';

type PqrsType = 'peticion' | 'queja' | 'reclamo' | 'sugerencia' | 'felicitacion';
type PqrsStatus = 'pendiente' | 'en_gestion' | 'cerrada';
type PqrsOrder = {
  id: string;
  companyId: string;
  orderNumber: string;
  secondNumber?: string | null;
  type: string;
  status: OrderStatus;
  createdAt: string;
  deliveryDate?: string | null;
  deliveryType: DeliveryType;
  total: number | string;
  notes?: string | null;
  logisticsNote?: string | null;
  sellerName: string;
  customer: Client;
  items: {
    sku: string;
    name: string;
    quantity: number | string;
    unitOfMeasure?: string | null;
    unitPrice: number | string;
    lineTotal: number | string;
  }[];
};
type OrderInvoices = {
  missing: string[];
  ambiguous: string[];
  pending: string[];
  invoices: {
    number: string;
    date: string;
    total: number;
    items: { sku: string; name: string; unit: string; quantity: number | null }[];
  }[];
};
type Attachment = { id: string; name: string; mimeType: string; size: number };
type PqrsRecord = {
  id: string;
  createdAt: string;
  receivedDate: string;
  type: PqrsType;
  status: PqrsStatus;
  customerName: string;
  customerNit: string;
  contactName: string;
  contactPhone: string;
  contactEmail: string;
  productService: string;
  invoiceNumber: string;
  lot: string;
  deliveryDate: string | null;
  quantity: string;
  description: string;
  requestedSolution: string;
  signatureName: string;
  signatureAccepted: boolean;
  managementNote: string;
  createdBy: { id: string; name: string } | null;
  source: 'internal' | 'web';
  order: { id: string; orderNumber: string } | null;
  attachments: Attachment[];
};

const TYPE_LABELS: Record<PqrsType, string> = {
  peticion: 'Petición',
  queja: 'Queja',
  reclamo: 'Reclamo',
  sugerencia: 'Sugerencia',
  felicitacion: 'Felicitación',
};
const STATUS_LABELS: Record<PqrsStatus, string> = {
  pendiente: 'Pendiente',
  en_gestion: 'En gestión',
  cerrada: 'Cerrada',
};
const STATUS_COLORS: Record<PqrsStatus, string> = {
  pendiente: '#B45309',
  en_gestion: '#2563EB',
  cerrada: '#15803D',
};

function message(error: unknown): string {
  if (isAxiosError(error)) {
    const text = error.response?.data?.message;
    return (Array.isArray(text) ? text.join(', ') : text) || 'No se pudo completar la solicitud.';
  }
  return 'No se pudo completar la solicitud.';
}

function Label({ children, required }: { children: React.ReactNode; required?: boolean }) {
  return (
    <span className="mb-1.5 block text-xs font-bold" style={{ color: BRAND.textMuted }}>
      {children}
      {required && ' *'}
    </span>
  );
}

function OrderSummary({ order }: { order: PqrsOrder }) {
  const status = statusStyle(order.status);
  const typeLabel: Record<string, string> = {
    corte: 'Cortes',
    subproducto: 'Subproductos',
    namnam: 'Ñam Ñam',
    agroindustrial: 'Agroindustrial',
  };
  const quantity = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 3 });

  return (
    <div className="min-w-0 space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-extrabold text-gray-900">Pedido #{orderNos(order.orderNumber, order.secondNumber)}</span>
            <StatusPill label={status.label} color={status.color} />
            <span className="text-xs font-semibold text-gray-500">{typeLabel[order.type] ?? order.type}</span>
          </div>
          <p className="mt-1 break-words font-bold text-gray-800">{order.customer.name}</p>
          <p className="mt-0.5 text-xs text-gray-500">
            NIT {order.customer.code} · Sucursal {order.customer.branchName || order.customer.branch}
            {order.customer.city ? ` · ${order.customer.city}` : ''}
          </p>
        </div>
        <div className="text-left sm:text-right">
          <p className="text-base font-extrabold text-gray-900">{formatMoney(Number(order.total))}</p>
          <p className="text-xs text-gray-500">{order.items.length} producto{order.items.length === 1 ? '' : 's'}</p>
        </div>
      </div>
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-600">
        <span>Creado: <strong>{formatDate(order.createdAt)}</strong></span>
        <span>Entrega: <strong>{order.deliveryDate ? formatDate(order.deliveryDate) : 'Sin fecha'}</strong></span>
        <span>{order.deliveryType === 'recoge_en_planta' ? 'Recoge en planta' : 'Despacho'}</span>
      </div>
      <div className="border-t border-slate-200 pt-2">
        <p className="mb-1.5 text-xs font-bold uppercase text-gray-500">Productos</p>
        {order.items.length === 0 ? (
          <p className="text-xs text-gray-500">Sin productos registrados.</p>
        ) : (
          <ul className="space-y-2">
            {order.items.map((item, index) => (
              <li key={`${item.sku}-${index}`} className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1 text-xs">
                <span className="min-w-0 flex-1 break-words text-gray-800">
                  <strong>{item.name}</strong> <span className="text-gray-500">· Ref. {item.sku}</span>
                </span>
                <span className="text-gray-600">
                  {quantity.format(Number(item.quantity))} {item.unitOfMeasure || 'und'} × {formatMoney(Number(item.unitPrice))}
                </span>
                <strong className="text-gray-800">{formatMoney(Number(item.lineTotal))}</strong>
              </li>
            ))}
          </ul>
        )}
      </div>
      {(order.notes || order.logisticsNote) && (
        <div className="space-y-1 border-t border-slate-200 pt-2 text-xs text-gray-600">
          {order.notes && <p className="whitespace-pre-wrap break-words"><strong>Observaciones:</strong> {order.notes}</p>}
          {order.logisticsNote && <p className="whitespace-pre-wrap break-words"><strong>Logística:</strong> {order.logisticsNote}</p>}
        </div>
      )}
    </div>
  );
}

function OrderOption({ order }: { order: PqrsOrder }) {
  const { companies } = useCompany();
  const status = statusStyle(order.status);
  const quantity = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 3 });
  const remaining = order.items.length - 3;

  return (
    <div className="grid min-w-0 gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] sm:gap-4">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-1.5">
          <strong className="text-gray-900">Pedido #{orderNos(order.orderNumber, order.secondNumber)}</strong>
          <StatusPill label={status.label} color={status.color} />
        </div>
        <p className="mt-1 truncate font-bold text-gray-800">{order.customer.name}</p>
        <p className="truncate text-xs text-gray-500">
          NIT {order.customer.code} · {order.customer.branchName || order.customer.branch}
          {order.customer.city ? ` · ${order.customer.city}` : ''}
        </p>
        <p className="mt-1 text-xs text-gray-600">
          {formatDate(order.createdAt)} · Entrega: {order.deliveryDate ? formatDate(order.deliveryDate) : 'Sin fecha'}
        </p>
        <p className="truncate text-xs text-gray-500">{companies.find((item) => item.id === order.companyId)?.name ?? order.companyId} · {order.sellerName}</p>
      </div>
      <div className="min-w-0 text-xs text-gray-700">
        <p className="mb-1 font-bold uppercase text-gray-500">Productos</p>
        {order.items.length === 0 ? (
          <p>Sin productos registrados.</p>
        ) : (
          <ul className="space-y-0.5">
            {order.items.slice(0, 3).map((item, index) => (
              <li key={`${item.sku}-${index}`} className="flex min-w-0 items-baseline gap-2">
                <span className="min-w-0 flex-1 truncate"><strong>{item.name}</strong> · Ref. {item.sku}</span>
                <span className="shrink-0">{quantity.format(Number(item.quantity))} {item.unitOfMeasure || 'und'}</span>
              </li>
            ))}
          </ul>
        )}
        {remaining > 0 && <p className="mt-1 font-bold text-green-700">+{remaining} producto{remaining === 1 ? '' : 's'} más</p>}
      </div>
      <div className="flex items-baseline justify-between gap-2 sm:block sm:text-right">
        <strong className="text-gray-900">{formatMoney(Number(order.total))}</strong>
        <p className="text-xs text-gray-500">{order.items.length} producto{order.items.length === 1 ? '' : 's'}</p>
      </div>
    </div>
  );
}

function InvoiceSummary({ order, data }: { order: PqrsOrder; data: OrderInvoices }) {
  const quantity = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 3 });
  const ordered = new Map<string, { sku: string; name: string; unit: string; quantity: number }>();
  const billed = new Map<string, { sku: string; name: string; unit: string; quantity: number | null }>();
  const keyOf = (sku: string, unit: string) => `${sku.trim()}|${unit.trim().toUpperCase()}`;

  for (const item of order.items) {
    const unit = item.unitOfMeasure?.trim() || 'und';
    const key = keyOf(item.sku, unit);
    const previous = ordered.get(key);
    ordered.set(key, { sku: item.sku, name: item.name, unit, quantity: (previous?.quantity ?? 0) + Number(item.quantity) });
  }
  for (const invoice of data.invoices) {
    for (const item of invoice.items) {
      const unit = item.unit?.trim() || '';
      const key = keyOf(item.sku, unit);
      const previous = billed.get(key);
      const billedQuantity = item.quantity === null || previous?.quantity === null
        ? null
        : (previous?.quantity ?? 0) + item.quantity;
      billed.set(key, { sku: item.sku, name: item.name, unit, quantity: billedQuantity });
    }
  }

  const differences: string[] = [];
  for (const [key, item] of ordered) {
    const invoiced = billed.get(key);
    if (!invoiced) {
      const otherUnit = [...billed.values()].some((value) => value.sku.trim() === item.sku.trim());
      const unavailable = data.missing.length > 0 || data.ambiguous.length > 0;
      differences.push(`${item.name}: ${otherUnit ? 'unidad diferente en factura' : unavailable ? 'sin factura confirmada' : 'sin facturar'}`);
    } else if (invoiced.quantity === null) {
      differences.push(`${item.name}: cantidad facturada no disponible`);
    } else if (Math.abs(invoiced.quantity - item.quantity) > 0.000001) {
      const difference = invoiced.quantity - item.quantity;
      differences.push(`${item.name}: ${quantity.format(Math.abs(difference))} ${item.unit} ${difference > 0 ? 'más' : 'menos'} (${quantity.format(item.quantity)} pedido · ${quantity.format(invoiced.quantity)} facturado)`);
    }
  }
  for (const [key, item] of billed) {
    if (!ordered.has(key) && ![...ordered.values()].some((value) => value.sku.trim() === item.sku.trim())) {
      differences.push(`${item.name || item.sku}: solo en factura${item.quantity === null ? '' : ` (${quantity.format(item.quantity)} ${item.unit})`}`);
    }
  }
  const invoiceTotal = data.invoices.reduce((total, invoice) => total + Number(invoice.total || 0), 0);
  const amountDifference = invoiceTotal - Number(order.total);

  return (
    <div className="space-y-1 rounded-lg border border-green-200 bg-green-50 px-3 py-2 text-xs text-gray-700">
      <p className="font-bold text-green-800">
        {data.invoices.map((invoice) => `${invoice.number}${invoice.date ? ` · ${formatDate(invoice.date)}` : ''}`).join(' / ')}
        {' · Facturado: '}{formatMoney(invoiceTotal)}
      </p>
      <p>Pedido: {formatMoney(Number(order.total))}{amountDifference !== 0 && ` · ${formatMoney(Math.abs(amountDifference))} ${amountDifference > 0 ? 'más' : 'menos'} facturado`}</p>
      {data.missing.length > 0 && <p>No se encontró coincidencia para el pedido {data.missing.join(', ')}.</p>}
      {data.ambiguous.length > 0 && <p>Hay coincidencias ambiguas para el pedido {data.ambiguous.join(', ')}.</p>}
      {data.pending.length > 0 && <p>Pedido {data.pending.join(', ')} pendiente de facturar.</p>}
      {differences.length > 0 ? (
        <p className="break-words">{differences.join(' · ')}</p>
      ) : data.missing.length === 0 && data.ambiguous.length === 0 && data.pending.length === 0 ? (
        <p>Las cantidades facturadas coinciden con el pedido.</p>
      ) : null}
    </div>
  );
}

function usePqrsList(all: boolean) {
  const { company } = useCompany();
  return useQuery({
    queryKey: ['pqrs', company?.id, all],
    enabled: !!company?.id,
    queryFn: async () =>
      (await api.get<PqrsRecord[]>('/pqrs', { params: all ? { all: true } : {} })).data,
  });
}

export function PqrsPage() {
  const { company } = useCompany();
  const [tab, setTab] = useState<'mine' | 'all'>('mine');
  const [creating, setCreating] = useState(false);
  const [selected, setSelected] = useState<PqrsRecord | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<PqrsStatus | 'all'>('all');
  const access = useQuery({
    queryKey: ['pqrs-access', company?.id],
    enabled: !!company?.id,
    queryFn: async () => (await api.get<{ canManage: boolean }>('/pqrs/access')).data,
  });
  const canManage = access.data?.canManage === true;
  const all = tab === 'all' && canManage;
  const records = usePqrsList(all);
  const filtered = (records.data ?? []).filter((item) =>
    (statusFilter === 'all' || item.status === statusFilter) &&
    [
      item.customerName,
      item.customerNit,
      item.order?.orderNumber,
      item.createdBy?.name,
      item.source === 'web' ? 'Página web' : 'Sistema interno',
      TYPE_LABELS[item.type],
      item.productService,
      item.invoiceNumber,
      item.description,
    ].some((value) => value?.toLowerCase().includes(search.trim().toLowerCase())),
  );

  if (creating) return <PqrsForm onBack={() => setCreating(false)} />;
  return (
    <PageBackground className="pqrs-page space-y-4 px-1 pb-20 sm:px-0">
      <Hero>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-extrabold">PQRS</h1>
            <p className="mt-1 text-sm text-white/85">
              Peticiones, quejas, reclamos, sugerencias y felicitaciones
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <a href="/public/pqrs" target="_blank" rel="noreferrer" className="inline-flex h-10 items-center gap-2 rounded-lg border border-white/60 px-4 text-sm font-bold text-white hover:bg-white/10">
              <ExternalLink className="h-4 w-4" /> Formulario público
            </a>
            <button
              type="button"
              onClick={() => setCreating(true)}
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-white px-4 text-sm font-bold text-green-800"
            >
              <FilePlus2 className="h-4 w-4" />
              Nueva PQRS
            </button>
          </div>
        </div>
      </Hero>
      <div className="flex flex-wrap items-center gap-3">
        {canManage && (
          <Segmented
            value={tab}
            onChange={setTab}
            options={[
              { value: 'mine', label: 'Mis PQRS' },
              { value: 'all', label: 'Todas' },
            ]}
          />
        )}
        <div className="relative min-w-0 flex-[1_1_220px]">
          <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Buscar cliente, pedido o contenido"
            className="brand-input h-10 w-full rounded-lg bg-white pl-9 pr-3 text-sm"
          />
        </div>
        <select aria-label="Filtrar por estado" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as PqrsStatus | 'all')} className="brand-input h-10 max-w-full rounded-lg border border-slate-200 bg-white px-3 text-sm font-semibold text-gray-700">
          <option value="all">Todos los estados</option>
          {Object.entries(STATUS_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
        <span className="text-sm font-semibold text-gray-500">{filtered.length} solicitud{filtered.length === 1 ? '' : 'es'}</span>
      </div>
      {access.isError && (
        <p role="alert" className="text-sm text-red-700">
          No se pudo verificar el acceso de gestión.
        </p>
      )}
      {records.isLoading ? (
        <p className="py-10 text-center text-sm text-gray-500">Cargando solicitudes...</p>
      ) : records.isError ? (
        <p role="alert" className="py-8 text-center text-sm text-red-700">
          {message(records.error)}
        </p>
      ) : filtered.length === 0 ? (
        <div className="py-14 text-center text-sm text-gray-500">
          <ClipboardList className="mx-auto mb-2 h-8 w-8" />
          No hay solicitudes para mostrar.
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map((item) => (
            <button
              type="button"
              key={item.id}
              onClick={() => setSelected(item)}
              className="grid w-full gap-3 rounded-lg border border-slate-200 bg-white p-4 text-left transition-colors hover:border-green-400 hover:bg-green-50/30 sm:p-5 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1.6fr)_auto] lg:items-center lg:gap-5"
            >
              <div className="flex min-w-0 items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-green-50 text-green-700"><UserRound className="h-5 w-5" /></span>
                <div className="min-w-0">
                  <p className="break-words font-bold text-gray-900">{item.customerName}</p>
                  <p className="mt-0.5 break-words text-xs text-gray-500">NIT {item.customerNit}</p>
                  <p className="mt-1 text-xs font-semibold text-gray-600">{item.order ? `Pedido #${item.order.orderNumber}` : 'PQRS general'}</p>
                </div>
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold uppercase text-green-700">{TYPE_LABELS[item.type]}</p>
                <p className="mt-1 line-clamp-2 break-words text-sm text-gray-800">{item.description}</p>
                <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-gray-500">
                  <span className="inline-flex items-center gap-1"><CalendarDays className="h-3.5 w-3.5" />{formatDate(item.receivedDate)}</span>
                  <span className="inline-flex items-center gap-1"><Globe2 className="h-3.5 w-3.5" />{item.source === 'web' ? 'Página web' : 'Sistema interno'}</span>
                  {item.createdBy && <span>{item.createdBy.name}</span>}
                  {item.attachments.length > 0 && <span className="inline-flex items-center gap-1"><Paperclip className="h-3.5 w-3.5" />{item.attachments.length}</span>}
                </div>
              </div>
              <div className="flex items-center justify-between gap-3 border-t border-slate-100 pt-3 lg:justify-end lg:border-0 lg:pt-0">
                <StatusPill label={STATUS_LABELS[item.status]} color={STATUS_COLORS[item.status]} />
                <span className="inline-flex items-center gap-1 text-xs font-bold text-green-700">Ver detalle <ChevronRight className="h-4 w-4" /></span>
              </div>
            </button>
          ))}
        </div>
      )}
      {selected && (
        <PqrsDetail
          key={selected.id}
          record={selected}
          canManage={canManage}
          onClose={() => setSelected(null)}
        />
      )}
    </PageBackground>
  );
}

type FormFields = {
  receivedDate: string;
  orderId: string;
  customerId: string;
  customerName: string;
  customerNit: string;
  contactName: string;
  contactPhone: string;
  contactEmail: string;
  type: PqrsType;
  productService: string;
  invoiceNumber: string;
  deliveryDate: string;
  quantity: string;
  description: string;
  requestedSolution: string;
  signatureName: string;
  signatureAccepted: boolean;
};
const newForm = (): FormFields => ({
  receivedDate: todayISO(),
  orderId: '',
  customerId: '',
  customerName: '',
  customerNit: '',
  contactName: '',
  contactPhone: '',
  contactEmail: '',
  type: 'peticion',
  productService: '',
  invoiceNumber: '',
  deliveryDate: '',
  quantity: '',
  description: '',
  requestedSolution: '',
  signatureName: '',
  signatureAccepted: false,
});

function PqrsForm({ onBack }: { onBack: () => void }) {
  const { company, companies, selectCompany } = useCompany();
  const queryClient = useQueryClient();
  const [mode, setMode] = useState<'order' | 'general'>('order');
  const [form, setForm] = useState<FormFields>(newForm);
  const [orderSearch, setOrderSearch] = useState('');
  const [clientSearch, setClientSearch] = useState('');
  const [orderSearchOpen, setOrderSearchOpen] = useState(false);
  const [clientSearchOpen, setClientSearchOpen] = useState(false);
  const [productSearchOpen, setProductSearchOpen] = useState(false);
  const [order, setOrder] = useState<PqrsOrder | null>(null);
  const [orderDetailOpen, setOrderDetailOpen] = useState(false);
  const [switchedCompany, setSwitchedCompany] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [error, setError] = useState('');
  const set = <K extends keyof FormFields>(key: K, value: FormFields[K]) =>
    setForm((previous) => ({ ...previous, [key]: value }));
  const productParts = form.productService.split(',');
  const productTerm = (productParts[productParts.length - 1] ?? '').trim().toLocaleLowerCase();
  const selectedProducts = productParts.slice(0, -1).map((part) => part.trim().toLocaleLowerCase());
  const productOptions = (order?.items ?? []).filter((item) => {
    const option = `${item.sku} · ${item.name}`.toLocaleLowerCase();
    return !selectedProducts.includes(option) && option.includes(productTerm);
  });
  const orders = useInfiniteQuery({
    queryKey: ['pqrs-orders', company?.id, orderSearch],
    enabled: mode === 'order' && !order && orderSearch.trim().length > 0,
    initialPageParam: 0,
    queryFn: async ({ pageParam }) =>
      (await api.get<{ items: PqrsOrder[]; nextOffset: number | null }>('/pqrs/orders', { params: { search: orderSearch, offset: pageParam } })).data,
    getNextPageParam: (lastPage) => lastPage.nextOffset ?? undefined,
  });
  const clients = useQuery({
    queryKey: ['pqrs-clients', company?.id, clientSearch],
    enabled: mode === 'general' && clientSearch.trim().length >= 2,
    queryFn: async () =>
      (await api.get<Client[]>('/pqrs/clients', { params: { search: clientSearch } })).data,
  });
  const orderInvoices = useQuery({
    queryKey: ['pqrs-order-invoices', company?.id, order?.id],
    enabled: mode === 'order' && !!order,
    retry: false,
    queryFn: async () => (await api.get<OrderInvoices>(`/pqrs/orders/${order!.id}/invoices`)).data,
  });
  const create = useMutation({
    mutationFn: async () => {
      const body = new FormData();
      const invoiceNumber = mode === 'order'
        ? (orderInvoices.data?.invoices ?? []).map((invoice) => invoice.number).join(', ')
        : form.invoiceNumber;
      for (const [key, value] of Object.entries({ ...form, invoiceNumber })) {
        if (value !== '') body.append(key, String(value));
      }
      files.forEach((file) => body.append('files', file));
      await api.post('/pqrs', body);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['pqrs'] });
      onBack();
    },
    onError: (cause) => setError(message(cause)),
  });
  const chooseOrder = (value: PqrsOrder) => {
    if (value.companyId !== company?.id) {
      const nextCompany = companies.find((item) => item.id === value.companyId);
      if (!nextCompany) {
        setError('No tienes acceso a la compañía de este pedido.');
        return;
      }
      selectCompany(nextCompany);
      setSwitchedCompany(nextCompany.name);
    } else {
      setSwitchedCompany('');
    }
    setError('');
    setOrder(value);
    setOrderSearch('');
    setOrderSearchOpen(false);
    setForm((previous) => ({
      ...previous,
      orderId: value.id,
      customerId: value.customer.id,
      customerName: value.customer.name,
      customerNit: value.customer.code,
      contactPhone: value.customer.phone ?? '',
      contactEmail: value.customer.email ?? '',
      deliveryDate: value.deliveryDate ?? '',
    }));
  };
  const chooseClient = (value: Client) => {
    setForm((previous) => ({
      ...previous,
      customerId: value.id,
      customerName: value.name,
      customerNit: value.code,
      contactPhone: value.phone ?? '',
      contactEmail: value.email ?? '',
    }));
    setClientSearch('');
    setClientSearchOpen(false);
  };
  const changeMode = (value: 'order' | 'general') => {
    setMode(value);
    setOrder(null);
    setSwitchedCompany('');
    setOrderSearch('');
    setClientSearch('');
    setOrderSearchOpen(false);
    setClientSearchOpen(false);
    setForm(newForm());
    setError('');
  };
  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (mode === 'order' && orderInvoices.isFetching) return;
    if (mode === 'order' && !order) {
      setError('Selecciona uno de tus pedidos.');
      return;
    }
    if (files.length > 5 || files.some((file) => file.size > 10 * 1024 * 1024)) {
      setError('Puedes adjuntar hasta 5 archivos de máximo 10 MB cada uno.');
      return;
    }
    if (files.reduce((total, file) => total + file.size, 0) > 20 * 1024 * 1024) {
      setError('Las evidencias no pueden superar 20 MB en total.');
      return;
    }
    setError('');
    create.mutate();
  };
  return (
    <PageBackground className="pqrs-page space-y-4 px-1 pb-24 sm:px-0">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 text-sm font-bold text-green-800"
      >
        <ArrowLeft className="h-4 w-4" />
        Volver a PQRS
      </button>
      <Hero>
        <h1 className="text-xl font-extrabold">Nueva PQRS</h1>
        <p className="mt-1 text-sm text-white/85">Registro de solicitud</p>
      </Hero>
      <form onSubmit={submit} className="space-y-4">
        <section className="rounded-lg border border-slate-200 bg-white p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-bold">Origen y cliente</h2>
            <Segmented
              value={mode}
              onChange={changeMode}
              options={[
                { value: 'order', label: 'Con pedido' },
                { value: 'general', label: 'General' },
              ]}
            />
          </div>
          {mode === 'order' ? (
            <div className="mt-4">
              <Label required>Pedido</Label>
              {order ? (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-green-200 bg-green-50/50 p-3 text-sm">
                  <div className="min-w-0">
                    <p className="font-bold text-gray-900">Pedido #{orderNos(order.orderNumber, order.secondNumber)}</p>
                    <p className="break-words text-xs text-gray-600">{order.customer.name} · {company?.name}</p>
                    {switchedCompany && <p className="mt-1 text-xs font-semibold text-green-700">Compañía activa cambiada a {switchedCompany}.</p>}
                  </div>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setOrderDetailOpen(true)}
                      className="inline-flex items-center gap-1 font-bold text-green-700"
                    >
                      Ver detalle <ChevronRight className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      className="font-bold text-green-700"
                      onClick={() => {
                        setOrder(null);
                        setSwitchedCompany('');
                        set('orderId', '');
                      }}
                    >
                      Cambiar pedido
                    </button>
                  </div>
                </div>
              ) : (
                <div
                  className="relative"
                  onFocus={() => setOrderSearchOpen(true)}
                  onBlur={(event) => {
                    if (!event.currentTarget.contains(event.relatedTarget)) setOrderSearchOpen(false);
                  }}
                  onKeyDown={(event) => {
                    if (event.key === 'Escape') setOrderSearchOpen(false);
                  }}
                >
                  <BrandInput
                    value={orderSearch}
                    onChange={(event) => {
                      setOrderSearch(event.target.value);
                      setOrderSearchOpen(true);
                    }}
                    placeholder="Buscar por número, cliente, NIT o producto"
                    aria-expanded={orderSearchOpen && orderSearch.trim().length > 0}
                    aria-controls="pqrs-order-results"
                  />
                  {orderSearchOpen && orderSearch.trim().length > 0 && (
                    <div
                      id="pqrs-order-results"
                      className="absolute inset-x-0 top-full z-30 mt-1 max-h-[min(24rem,50vh)] overflow-y-auto rounded-lg border border-slate-200 bg-white shadow-lg"
                    >
                      {orders.isLoading ? (
                        <p className="p-3 text-sm text-gray-500">Cargando pedidos...</p>
                      ) : orders.isError && !orders.data ? (
                        <p className="p-3 text-sm text-red-700">{message(orders.error)}</p>
                      ) : (orders.data?.pages[0]?.items ?? []).length === 0 ? (
                        <p className="p-3 text-sm text-gray-500">No se encontraron pedidos.</p>
                      ) : (
                        <>
                          {orders.data?.pages.flatMap((page) => page.items).map((item) => (
                            <button
                              type="button"
                              key={item.id}
                              onClick={() => chooseOrder(item)}
                              className="block w-full border-b border-slate-200 bg-white px-3 py-2.5 text-left text-sm even:bg-slate-50 last:border-b-0 hover:bg-green-50 sm:px-4"
                            >
                              <OrderOption order={item} />
                            </button>
                          ))}
                          {orders.hasNextPage && (
                            <button type="button" disabled={orders.isFetchingNextPage} onClick={() => void orders.fetchNextPage()} className="w-full px-3 py-3 text-sm font-bold text-green-700 hover:bg-green-50 disabled:opacity-50">
                              {orders.isFetchingNextPage ? 'Cargando...' : orders.isFetchNextPageError ? 'Reintentar' : 'Ver más pedidos'}
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : (
            <div className="mt-4">
              <Label>Buscar cliente</Label>
              <div
                className="relative"
                onFocus={() => setClientSearchOpen(true)}
                onBlur={(event) => {
                  if (!event.currentTarget.contains(event.relatedTarget)) setClientSearchOpen(false);
                }}
                onKeyDown={(event) => {
                  if (event.key === 'Escape') setClientSearchOpen(false);
                }}
              >
                <BrandInput
                  value={clientSearch}
                  onChange={(event) => {
                    setClientSearch(event.target.value);
                    setClientSearchOpen(true);
                  }}
                  placeholder="Nombre o NIT"
                  aria-expanded={clientSearchOpen && clientSearch.trim().length >= 2}
                  aria-controls="pqrs-client-results"
                />
                {clientSearchOpen && clientSearch.trim().length >= 2 && (
                  <div
                    id="pqrs-client-results"
                    className="absolute inset-x-0 top-full z-30 mt-1 max-h-44 overflow-y-auto rounded-lg border border-slate-200 bg-white shadow-lg"
                  >
                    {clients.isFetching ? (
                      <p className="p-3 text-sm text-gray-500">Buscando...</p>
                    ) : clients.isError ? (
                      <p className="p-3 text-sm text-red-700">{message(clients.error)}</p>
                    ) : (clients.data ?? []).length === 0 ? (
                      <p className="p-3 text-sm text-gray-500">
                        Sin coincidencias; puedes registrar los datos manualmente.
                      </p>
                    ) : (
                      clients.data?.map((client) => (
                        <button
                          type="button"
                          key={client.id}
                          onClick={() => chooseClient(client)}
                          className="block w-full border-b border-slate-100 px-3 py-2 text-left text-sm hover:bg-green-50"
                        >
                          {client.name} · {client.code} · Sucursal {client.branch}
                        </button>
                      ))
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <label>
              <Label required>Fecha de recepción</Label>
              <BrandInput
                type="date"
                required
                value={form.receivedDate}
                onChange={(event) => set('receivedDate', event.target.value)}
              />
            </label>
            <label>
              <Label required>Razón social o nombre</Label>
              <BrandInput
                required
                disabled={mode === 'order'}
                value={form.customerName}
                onChange={(event) => {
                  set('customerId', '');
                  set('customerName', event.target.value);
                }}
              />
            </label>
            <label>
              <Label required>NIT</Label>
              <BrandInput
                required
                disabled={mode === 'order'}
                value={form.customerNit}
                onChange={(event) => {
                  set('customerId', '');
                  set('customerNit', event.target.value);
                }}
              />
            </label>
            <label>
              <Label required>Nombre del contacto</Label>
              <BrandInput
                required
                maxLength={200}
                value={form.contactName}
                onChange={(event) => set('contactName', event.target.value)}
              />
            </label>
            <label>
              <Label required>Teléfono</Label>
              <BrandInput
                required
                type="tel"
                maxLength={50}
                value={form.contactPhone}
                onChange={(event) => set('contactPhone', event.target.value)}
              />
            </label>
            <label>
              <Label required>Correo electrónico</Label>
              <BrandInput
                required
                type="email"
                value={form.contactEmail}
                onChange={(event) => set('contactEmail', event.target.value)}
              />
            </label>
          </div>
        </section>
        <section className="rounded-lg border border-slate-200 bg-white p-4 sm:p-5">
          <h2 className="font-bold">Información de la solicitud</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <label>
              <Label required>Tipo de solicitud</Label>
              <select
                value={form.type}
                onChange={(event) => set('type', event.target.value as PqrsType)}
                className="brand-input h-11 w-full rounded-lg bg-slate-100 px-3 text-sm"
              >
                {Object.entries(TYPE_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <div className="sm:col-span-2">
              <label htmlFor="pqrs-product-service"><Label required>Producto, referencia o servicio</Label></label>
              <div
                className="relative"
                onBlur={(event) => {
                  if (!event.currentTarget.contains(event.relatedTarget)) setProductSearchOpen(false);
                }}
                onKeyDown={(event) => {
                  if (event.key === 'Escape') setProductSearchOpen(false);
                }}
              >
                <BrandInput
                  id="pqrs-product-service"
                  required
                  maxLength={300}
                  value={form.productService}
                  onFocus={() => setProductSearchOpen(true)}
                  onChange={(event) => {
                    set('productService', event.target.value);
                    setProductSearchOpen(true);
                  }}
                  placeholder="Buscar o escribir productos separados por comas"
                  aria-expanded={productSearchOpen && productOptions.length > 0}
                  aria-controls="pqrs-product-options"
                />
                {productSearchOpen && productOptions.length > 0 && (
                  <div id="pqrs-product-options" className="absolute inset-x-0 top-full z-30 mt-1 max-h-52 overflow-y-auto rounded-lg border border-slate-200 bg-white shadow-lg">
                    {productOptions.map((item, index) => (
                      <button
                        key={`${item.sku}-${index}`}
                        type="button"
                        onMouseDown={(event) => event.preventDefault()}
                        onClick={() => {
                          const prefix = productParts.slice(0, -1).map((part) => part.trim()).filter(Boolean);
                          const value = [...prefix, `${item.sku} · ${item.name}`].join(', ');
                          if (value.length <= 300) set('productService', value);
                          setProductSearchOpen(false);
                        }}
                        className="block w-full border-b border-slate-100 px-3 py-2 text-left text-sm last:border-b-0 hover:bg-green-50"
                      >
                        <span className="font-bold text-gray-800">{item.name}</span>
                        <span className="ml-2 text-xs text-gray-500">Ref. {item.sku}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
            {mode === 'general' && (
              <label>
                <Label>Número de factura</Label>
                <BrandInput
                  value={form.invoiceNumber}
                  onChange={(event) => set('invoiceNumber', event.target.value)}
                />
              </label>
            )}
            <label>
              <Label>Fecha de entrega</Label>
              <BrandInput
                type="date"
                value={form.deliveryDate}
                onChange={(event) => set('deliveryDate', event.target.value)}
              />
            </label>
            <label>
              <Label>Cantidad involucrada (KG)</Label>
              <BrandInput
                value={form.quantity}
                onChange={(event) => set('quantity', event.target.value)}
              />
            </label>
          </div>
          {mode === 'order' && order && (
            <div className="mt-3" aria-live="polite">
              {orderInvoices.isFetching ? (
                <p className="text-xs text-gray-500">Consultando factura en Siesa...</p>
              ) : orderInvoices.isError ? (
                <div className="flex flex-wrap items-center gap-2 text-xs text-red-700">
                  <span>{message(orderInvoices.error)}</span>
                  <button type="button" className="font-bold underline" onClick={() => void orderInvoices.refetch()}>Reintentar</button>
                </div>
              ) : orderInvoices.data?.invoices.length ? (
                <InvoiceSummary order={order} data={orderInvoices.data} />
              ) : (
                <p className="text-xs text-gray-500">
                  {orderInvoices.data?.ambiguous.length ? 'Hay coincidencias ambiguas; no se asignó una factura.' : orderInvoices.data?.pending.length ? 'El pedido está pendiente de facturar en Siesa.' : 'No se encontró una factura coincidente para este pedido.'}
                </p>
              )}
            </div>
          )}
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <label>
              <Label required>Descripción de la novedad</Label>
              <BrandTextarea
                required
                rows={4}
                maxLength={10000}
                value={form.description}
                onChange={(event) => set('description', event.target.value)}
              />
            </label>
            <label>
              <Label required>Solución esperada</Label>
              <BrandTextarea
                required
                rows={4}
                maxLength={10000}
                value={form.requestedSolution}
                onChange={(event) => set('requestedSolution', event.target.value)}
              />
            </label>
          </div>
        </section>
        <section className="rounded-lg border border-slate-200 bg-white p-4 sm:p-5">
          <h2 className="font-bold">Evidencias y aceptación</h2>
          <label className="mt-4 block">
              <Label>Imágenes, PDF, Office, texto o videos · 5 archivos, 10 MB cada uno y 20 MB en total</Label>
            <input
              type="file"
              multiple
              accept={PQRS_ATTACHMENT_ACCEPT}
              onChange={(event) => setFiles(Array.from(event.target.files ?? []))}
              className="block w-full text-sm text-gray-600 file:mr-3 file:rounded-lg file:border-0 file:bg-green-50 file:px-3 file:py-2 file:font-bold file:text-green-800"
            />
          </label>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <label>
              <Label>Nombre de quien acepta</Label>
              <BrandInput
                required={form.signatureAccepted}
                value={form.signatureName}
                onChange={(event) => set('signatureName', event.target.value)}
              />
            </label>
            <label className="flex items-center gap-2 self-end pb-3 text-sm font-semibold">
              <input
                type="checkbox"
                checked={form.signatureAccepted}
                onChange={(event) => set('signatureAccepted', event.target.checked)}
              />
              El cliente acepta la solicitud
            </label>
          </div>
        </section>
        {error && (
          <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
            {error}
          </p>
        )}
        <div className="flex justify-end gap-2">
          <BrandButton variant="outlined" onClick={onBack}>
            Cancelar
          </BrandButton>
          <BrandButton type="submit" disabled={create.isPending || (mode === 'order' && orderInvoices.isFetching)}>
            {create.isPending ? 'Guardando...' : 'Guardar PQRS'}
          </BrandButton>
        </div>
      </form>
      {order && orderDetailOpen && (
        <Modal onClose={() => setOrderDetailOpen(false)} className="mx-3 max-w-3xl self-center rounded-lg sm:rounded-lg">
          <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
            <h2 className="text-lg font-extrabold">Detalle del pedido</h2>
            <button
              type="button"
              onClick={() => setOrderDetailOpen(false)}
              aria-label="Cerrar detalle del pedido"
              className="rounded-lg p-2 text-gray-500 hover:bg-slate-100"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          <div className="min-h-0 overflow-y-auto p-5">
            <OrderSummary order={order} />
          </div>
        </Modal>
      )}
    </PageBackground>
  );
}

function PqrsDetail({
  record,
  canManage,
  onClose,
}: {
  record: PqrsRecord;
  canManage: boolean;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState(record.status);
  const [note, setNote] = useState(record.managementNote);
  const [error, setError] = useState('');
  const [previewFile, setPreviewFile] = useState<Attachment | null>(null);
  const update = useMutation({
    mutationFn: async () => {
      await api.patch(`/pqrs/${record.id}`, { status, managementNote: note });
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['pqrs'] });
      onClose();
    },
    onError: (cause) => setError(message(cause)),
  });
  const customerFields: [string, string | undefined | null][] = [
    ['Cliente', record.customerName],
    ['NIT', record.customerNit],
    ['Contacto', record.contactName],
    ['Teléfono', record.contactPhone],
    ['Correo', record.contactEmail],
  ];
  const requestFields: [string, string | undefined | null][] = [
    ['Pedido', record.order ? `#${record.order.orderNumber}` : 'General'],
    ['Registrado por', record.createdBy?.name || 'Cliente'],
    ['Producto o servicio', record.productService],
    ['Factura', record.invoiceNumber],
    ...(record.lot ? [['Lote', record.lot] as [string, string]] : []),
    ['Entrega', record.deliveryDate ? formatDate(record.deliveryDate) : ''],
    ['Cantidad', record.quantity],
    ...(record.signatureAccepted || record.signatureName ? [[
      'Aceptación',
      record.signatureAccepted
        ? `Aceptada por ${record.signatureName}`
        : 'Sin aceptación registrada',
    ] as [string, string]] : []),
  ];
  return (
    <>
    <Modal onClose={onClose} className="max-w-3xl">
      <div className="flex items-start gap-3 border-b border-slate-200 px-5 py-4">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-green-50 text-green-700"><ClipboardList className="h-5 w-5" /></span>
        <div className="min-w-0 flex-1">
          <h2 className="text-lg font-extrabold">Detalle de PQRS</h2>
          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-semibold text-gray-500">
            <span>{TYPE_LABELS[record.type]}</span><span>·</span><span>{formatDate(record.receivedDate)}</span><span>·</span><span>{record.source === 'web' ? 'Página web' : 'Sistema interno'}</span>
          </div>
        </div>
        <button type="button" onClick={onClose} aria-label="Cerrar detalle de PQRS" className="shrink-0 rounded-lg p-2 text-gray-500 hover:bg-slate-100"><X className="h-5 w-5" /></button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-extrabold text-gray-900">Información del cliente</h3>
          <StatusPill label={STATUS_LABELS[record.status]} color={STATUS_COLORS[record.status]} />
        </div>
        <dl className="mt-3 grid gap-x-5 gap-y-3 sm:grid-cols-2">
          {customerFields.map(([label, value]) => <div key={label} className="min-w-0"><dt className="text-xs font-bold text-gray-500">{label}</dt><dd className="mt-1 break-words text-sm text-gray-900">{value || '—'}</dd></div>)}
        </dl>
        <section className="mt-5 border-t border-slate-200 pt-4">
          <h3 className="font-extrabold text-gray-900">Información de la solicitud</h3>
          <dl className="mt-3 grid gap-x-5 gap-y-3 sm:grid-cols-2">
            {requestFields.map(([label, value]) => <div key={label} className="min-w-0"><dt className="text-xs font-bold text-gray-500">{label}</dt><dd className="mt-1 whitespace-pre-wrap break-words text-sm text-gray-900">{value || '—'}</dd></div>)}
          </dl>
          <div className="mt-4 rounded-lg border-l-4 border-green-500 bg-green-50 px-4 py-3"><p className="text-xs font-bold text-green-800">Descripción de la novedad</p><p className="mt-1 whitespace-pre-wrap break-words text-sm text-gray-800">{record.description}</p></div>
          <div className="mt-3"><p className="text-xs font-bold text-gray-500">Solución esperada</p><p className="mt-1 whitespace-pre-wrap break-words text-sm text-gray-800">{record.requestedSolution}</p></div>
        </section>
        <h3 className="mt-5 flex items-center gap-2 border-t border-slate-200 pt-4 font-extrabold"><Paperclip className="h-4 w-4 text-green-700" /> Evidencias <span className="text-xs font-semibold text-gray-500">({record.attachments.length})</span></h3>
        {record.attachments.length === 0 ? (
          <p className="mt-2 text-sm text-gray-500">Sin archivos adjuntos.</p>
        ) : (
          <div className="mt-3 space-y-2">
            {record.attachments.map((file) => (
              <button
                type="button"
                key={file.id}
                onClick={() => setPreviewFile(file)}
                className="flex w-full items-center gap-3 rounded-lg border border-slate-200 bg-white p-3 text-left hover:border-green-400 hover:bg-green-50/50"
              >
                <FileText className="h-5 w-5 shrink-0 text-green-700" />
                <span className="min-w-0 flex-1"><span className="block break-all text-sm font-semibold text-gray-800">{file.name}</span><span className="text-xs text-gray-500">{(file.size / (1024 * 1024)).toFixed(2)} MB</span></span>
                <span className="inline-flex shrink-0 items-center gap-1 text-xs font-bold text-green-700"><Eye className="h-4 w-4" /> Ver</span>
              </button>
            ))}
          </div>
        )}
        {canManage ? (
          <div className="mt-5 space-y-3 border-t border-slate-200 pt-4">
            <h3 className="font-bold">Gestión</h3>
            <label className="block">
              <Label>Estado</Label>
              <select
                className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"
                value={status}
                onChange={(event) => setStatus(event.target.value as PqrsStatus)}
              >
                {Object.entries(STATUS_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <Label>Respuesta o seguimiento</Label>
              <BrandTextarea
                rows={3}
                value={note}
                onChange={(event) => setNote(event.target.value)}
              />
            </label>
            <BrandButton disabled={update.isPending} onClick={() => update.mutate()}>
              {update.isPending ? 'Guardando...' : 'Guardar gestión'}
            </BrandButton>
          </div>
        ) : record.managementNote ? (
          <div className="mt-4">
            <h3 className="font-bold">Seguimiento</h3>
            <p className="mt-2 whitespace-pre-wrap text-sm">{record.managementNote}</p>
          </div>
        ) : null}
        {error && (
          <p role="alert" className="mt-3 text-sm text-red-700">
            {error}
          </p>
        )}
        <div className="mt-5 flex justify-end">
          <BrandButton variant="outlined" onClick={onClose}>
            Cerrar
          </BrandButton>
        </div>
      </div>
    </Modal>
    {previewFile && <PqrsAttachmentPreview key={previewFile.id} recordId={record.id} file={previewFile} onClose={() => setPreviewFile(null)} />}
    </>
  );
}
