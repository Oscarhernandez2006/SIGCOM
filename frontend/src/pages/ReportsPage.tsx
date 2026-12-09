import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  FileBarChart,
  Building2,
  Calendar,
  Download,
  FileSpreadsheet,
  Package,
  AlertCircle,
  ShoppingCart,
  Search,
  Loader2,
  X,
  ChevronRight,
  EyeOff,
  Users,
  Trophy,
  UserSearch,
  Crown,
  BarChart3,
  ArrowLeft,
} from 'lucide-react';
import { isAxiosError } from 'axios';
import {
  downloadInventoryReport,
  downloadInventoryExcel,
  downloadProductSalesReport,
  downloadProductSalesExcel,
  downloadSalesSummaryReport,
  downloadSalesSummaryExcel,
  downloadSellerRankingReport,
  downloadSellerRankingExcel,
  downloadSellerProductReport,
  downloadSellerProductExcel,
  downloadProductSellerReport,
  downloadProductSellerExcel,
  downloadSellerSalesReport,
  downloadSellerSalesExcel,
  downloadVendorProductSalesReport,
  downloadVendorProductSalesExcel,
  useInventoryReport,
  useProductSalesReport,
  useSalesSummaryReport,
  useSellerRankingReport,
  useSellerProductReport,
  useProductSellerReport,
  useSellerSalesReport,
  useVendorProductSalesReport,
} from '@/hooks/useAdminApi';
import { COMPANIES } from '@/lib/companies';
import { cn, formatCurrency } from '@/lib/utils';
import { PageBackground, Hero, BrandButton } from '@/components/brand/PageShell';
import { FadeIn } from '@/components/dashboard/primitives';
import { BRAND } from '@/lib/brand';
import { ResponsiveTable } from '@/components/brand/ResponsiveTable';

/** Fecha de hoy en formato YYYY-MM-DD (hora local del navegador). */
function todayStr(): string {
  const d = new Date();
  const off = d.getTimezoneOffset();
  return new Date(d.getTime() - off * 60000).toISOString().slice(0, 10);
}

const DATE_INPUT =
  'brand-input h-10 w-full rounded-xl pl-9 pr-2 text-sm font-semibold outline-none disabled:opacity-60';
const SELECT_INPUT = 'brand-input h-10 w-full rounded-xl px-3 text-sm font-semibold outline-none';
const FIELD_STYLE = { backgroundColor: BRAND.field, color: BRAND.text } as const;

/** Formatea una cantidad con separador de miles colombiano. */
function num(value: number): string {
  return new Intl.NumberFormat('es-CO', { maximumFractionDigits: 3 }).format(
    value,
  );
}

function errorMessage(err: unknown): string {
  if (isAxiosError(err)) {
    const msg = err.response?.data?.message;
    return (
      (Array.isArray(msg) ? msg.join(', ') : msg) ||
      'No se pudo generar el reporte.'
    );
  }
  return 'No se pudo generar el reporte.';
}

type ReportKey =
  | 'inventory'
  | 'product-sales'
  | 'sales-summary'
  | 'seller-ranking'
  | 'seller-product'
  | 'product-seller'
  | 'seller-sales'
  | 'vendor-product-sales';

const REPORTS: {
  key: ReportKey;
  title: string;
  description: string;
  icon: typeof FileBarChart;
}[] = [
  {
    key: 'inventory',
    title: 'Resumen de inventario por día',
    description:
      'Lo vendido en el día, el stock que queda y las referencias agotadas.',
    icon: FileBarChart,
  },
  {
    key: 'product-sales',
    title: 'Productos vendidos por compañía',
    description:
      'Cantidad vendida e ingresos por producto en un rango de fechas.',
    icon: ShoppingCart,
  },
  {
    key: 'sales-summary',
    title: 'Resumen de ventas por cliente y producto',
    description:
      'Cuánto se ha vendido a cada cliente o de cada producto en un rango de fechas.',
    icon: Users,
  },
  {
    key: 'seller-ranking',
    title: 'Ranking de vendedores',
    description:
      'Los vendedores que más venden y los que menos en un rango de fechas.',
    icon: Trophy,
  },
  {
    key: 'seller-product',
    title: 'Ventas por vendedor y producto',
    description:
      'Cuánto vendió un vendedor de un producto en un rango de fechas.',
    icon: UserSearch,
  },
  {
    key: 'product-seller',
    title: 'Mejor vendedor por producto',
    description:
      'Por cada producto, quién fue el vendedor que más lo vendió (ranking).',
    icon: Crown,
  },
  {
    key: 'seller-sales',
    title: 'Ventas por vendedor (mensual)',
    description:
      'Presupuesto vs. ventas y kilos por vendedor, con cumplimiento y valor promedio por kilo.',
    icon: BarChart3,
  },
  {
    key: 'vendor-product-sales',
    title: 'Ventas acumuladas por vendedor por producto',
    description:
      'Por cada vendedor, el desglose de productos vendidos en el mes (cantidad y venta neta) con totales.',
    icon: UserSearch,
  },
];

const REPORT_BODIES: Record<ReportKey, React.ComponentType> = {
  inventory: InventoryReportBody,
  'product-sales': ProductSalesReportBody,
  'sales-summary': SalesSummaryReportBody,
  'seller-ranking': SellerRankingReportBody,
  'seller-product': SellerProductReportBody,
  'product-seller': ProductSellerReportBody,
  'seller-sales': SellerSalesReportBody,
  'vendor-product-sales': VendorProductSalesReportBody,
};

export function ReportsPage() {
  const navigate = useNavigate();
  const { reportKey } = useParams<{ reportKey?: string }>();
  const selected = REPORTS.find((report) => report.key === reportKey);

  if (selected) {
    const ReportBody = REPORT_BODIES[selected.key];
    return (
      <PageBackground className="space-y-4">
        <button
          type="button"
          onClick={() => navigate('/admin/reportes')}
          className="inline-flex h-9 items-center gap-2 rounded-lg px-2 text-sm font-bold transition-colors hover:bg-white"
          style={{ color: BRAND.primaryDark }}
        >
          <ArrowLeft className="h-4 w-4" />
          Todos los reportes
        </button>
        <Hero>
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/15">
              <selected.icon className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <h2 className="text-xl font-extrabold leading-tight sm:text-2xl">{selected.title}</h2>
              <p className="mt-1 text-sm font-semibold text-white/90">{selected.description}</p>
            </div>
          </div>
          <div className="mt-3 flex flex-wrap gap-2 text-xs font-bold">
            <span className="rounded-full bg-white/[0.16] px-3 py-1">{selected.title}</span>
            <span className="rounded-full bg-white/[0.16] px-3 py-1">PDF · Excel</span>
          </div>
        </Hero>
        <ReportBody />
      </PageBackground>
    );
  }

  if (reportKey) {
    return (
      <PageBackground className="space-y-4">
        <Hero><h2 className="text-xl font-extrabold">Reporte no encontrado</h2></Hero>
        <BrandButton variant="outline" onClick={() => navigate('/admin/reportes')}>
          <ArrowLeft className="h-4 w-4" /> Volver a reportes
        </BrandButton>
      </PageBackground>
    );
  }

  return (
    <PageBackground className="space-y-3.5">
      <Hero>
        <h2 className="text-xl font-extrabold leading-tight tracking-[-0.4px] sm:text-[22px]">Reportes</h2>
        <p className="mt-1 text-sm font-semibold text-white/90">
          Selecciona un reporte para consultarlo y exportarlo a PDF o Excel.
        </p>
        <div className="mt-3 flex flex-wrap gap-2 text-xs font-bold">
          <span className="rounded-full bg-white/[0.16] px-3 py-1">{REPORTS.length} reportes</span>
          <span className="rounded-full bg-white/[0.16] px-3 py-1">PDF · Excel</span>
        </div>
      </Hero>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {REPORTS.map((r, i) => (
          <FadeIn key={r.key} index={i}>
            <button
              type="button"
              onClick={() => navigate(`/admin/reportes/${r.key}`)}
              className="group flex h-full w-full items-start gap-3.5 rounded-2xl bg-white p-4 text-left transition-all hover:-translate-y-0.5 hover:shadow-[0_8px_24px_rgba(30,155,80,0.12)]"
              style={{ border: `1px solid ${BRAND.border}CC`, color: BRAND.text }}
            >
              <span
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-white"
                style={{ background: `linear-gradient(135deg, ${BRAND.primaryDark}, ${BRAND.primary})` }}
              >
                <r.icon className="h-[22px] w-[22px]" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[14.5px] font-extrabold leading-snug">{r.title}</span>
                <span className="mt-1 block text-[12.5px] leading-snug" style={{ color: BRAND.textSoft }}>
                  {r.description}
                </span>
              </span>
              <ChevronRight
                className="mt-3 h-5 w-5 shrink-0 transition-transform group-hover:translate-x-0.5"
                style={{ color: BRAND.textSoft }}
              />
            </button>
          </FadeIn>
        ))}
      </div>

    </PageBackground>
  );
}

/* ------------------------------------------------------------------ */
/* Resumen de inventario por día                                       */
/* ------------------------------------------------------------------ */

function InventoryReportBody() {
  const [companyId, setCompanyId] = useState(COMPANIES[0].id);
  const [date, setDate] = useState(todayStr());

  const [applied, setApplied] = useState<{
    companyId: string;
    date: string;
  } | null>(null);
  const [showPreview, setShowPreview] = useState(false);

  const [exporting, setExporting] = useState<null | 'pdf' | 'excel'>(null);
  const [error, setError] = useState('');

  const query = useInventoryReport(
    applied?.companyId ?? '',
    applied?.date,
    !!applied,
  );

  const company = COMPANIES.find((c) => c.id === companyId)!;

  function handleToggle() {
    if (showPreview) {
      setShowPreview(false);
      return;
    }
    setError('');
    setApplied({ companyId, date: date || todayStr() });
    setShowPreview(true);
  }

  async function handleExport(kind: 'pdf' | 'excel') {
    setExporting(kind);
    setError('');
    try {
      if (kind === 'pdf') {
        await downloadInventoryReport(companyId, date || undefined);
      } else {
        await downloadInventoryExcel(companyId, date || undefined);
      }
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setExporting(null);
    }
  }

  const data = query.data;

  return (
    <>
      <p className="flex items-start gap-2 rounded-2xl border border-[#1E9B50]/20 bg-[#1E9B50]/[0.06] p-3 text-sm text-[#166534]">
        <Package className="mt-0.5 h-4 w-4 shrink-0" />
        <span>
          Por cada referencia muestra lo <strong>vendido</strong> en el día, el{' '}
          <strong>stock que queda</strong> y si tiene o no existencias.
        </span>
      </p>

      <section className="rounded-2xl border border-[#E2E8F0] bg-white p-3 sm:p-4">
        <div className="flex flex-wrap items-end gap-3">
          {/* Compañía */}
          <div className="min-w-[280px] flex-1 space-y-1.5">
            <label className="text-[12px] font-bold text-[#4B5563]">Compañía</label>
            <div className="flex flex-wrap gap-2">
          {COMPANIES.map((c) => (
            <button
              key={c.id}
              onClick={() => setCompanyId(c.id)}
              className={cn(
                'flex h-9 items-center gap-1.5 rounded-full border px-4 text-[13px] font-bold transition-colors',
                companyId === c.id
                  ? 'border-[#1E9B50] bg-[#1E9B50] text-white'
                  : 'border-[#E2E8F0] bg-white text-[#4B5563] hover:bg-[#F4FAF6]',
              )}
            >
              <Building2 className="h-4 w-4" />
              {c.name}
              <span className="text-xs opacity-70">#{c.id}</span>
            </button>
          ))}
            </div>
          </div>

          {/* Fecha */}
          <div className="w-full space-y-1.5 sm:w-[190px]">
            <label className="text-[12px] font-bold text-[#4B5563]">Día del reporte</label>
            <div className="relative">
              <Calendar className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#1E9B50]" />
              <input
                type="date"
                value={date}
                max={todayStr()}
                onChange={(e) => setDate(e.target.value)}
                className={DATE_INPUT}
                style={FIELD_STYLE}
              />
            </div>
          </div>

          {error && (
            <p className="basis-full rounded-xl bg-red-50 px-3 py-2 text-sm font-semibold text-red-700">
              <AlertCircle className="mr-2 inline h-4 w-4" />{error}
            </p>
          )}

          <div className="ml-auto flex flex-wrap items-center gap-2">
            <BrandButton className="h-10" onClick={handleToggle} disabled={query.isFetching}>
              {query.isFetching ? <Loader2 className="h-4 w-4 animate-spin" /> : showPreview ? <EyeOff className="h-4 w-4" /> : <Search className="h-4 w-4" />}
              {showPreview ? 'Ocultar' : 'Consultar'}
            </BrandButton>
            <BrandButton className="h-10" variant="outline" onClick={() => handleExport('pdf')} disabled={exporting !== null}>
              <Download className={cn('h-4 w-4', exporting === 'pdf' && 'animate-pulse')} />PDF
            </BrandButton>
            <BrandButton className="h-10" variant="outline" onClick={() => handleExport('excel')} disabled={exporting !== null}>
              <FileSpreadsheet className={cn('h-4 w-4', exporting === 'excel' && 'animate-pulse')} />Excel
            </BrandButton>
            <span className="basis-full text-right text-xs text-[#6B7280]">{company.name} · {date || 'hoy'}</span>
          </div>
        </div>
      </section>

      {/* Vista previa */}
      {showPreview && query.isError && (
        <p className="flex items-center gap-2 rounded-xl bg-red-50 px-3 py-2 text-sm font-semibold text-red-700">
          <AlertCircle className="h-4 w-4" />
          {errorMessage(query.error)}
        </p>
      )}

      {showPreview && data && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            <SummaryTile label="Referencias" value={num(data.summary.totalRefs)} />
            <SummaryTile
              label="Con stock"
              value={num(data.summary.refsWithStock)}
              tone="ok"
            />
            <SummaryTile
              label="Sin stock"
              value={num(data.summary.refsWithoutStock)}
              tone="warn"
            />
            <SummaryTile label="Vendido" value={num(data.summary.totalSold)} />
            <SummaryTile label="Stock total" value={num(data.summary.totalStock)} />
          </div>
          <ReportBarChart
            title="Referencias con mayor venta"
            format="number"
            rows={data.rows.map((row) => ({ label: `${row.sku} · ${row.name}`, value: row.sold }))}
          />

          <ResponsiveTable className="rounded-2xl border border-[#E2E8F0] bg-white">
            <table className="w-full text-sm">
              <thead className="bg-[#F4FAF6] text-left text-[11px] font-extrabold uppercase tracking-wider text-[#15803D]">
                <tr>
                  <th className="px-4 py-2 font-medium">Referencia</th>
                  <th className="px-4 py-2 font-medium">Producto</th>
                  <th className="px-4 py-2 font-medium">UM</th>
                  <th className="px-4 py-2 text-right font-medium">Vendido</th>
                  <th className="px-4 py-2 text-right font-medium">Stock</th>
                </tr>
              </thead>
              <tbody>
                {data.rows.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-4 py-8 text-center text-[#6B7280]"
                    >
                      Sin productos para esta compañía.
                    </td>
                  </tr>
                ) : (
                  data.rows.map((r) => (
                    <tr
                      key={r.sku}
                      className="border-t border-[#E2E8F0]/80 hover:bg-[#F4FAF6]"
                    >
                      <td className="px-4 py-2 font-mono text-xs">{r.sku}</td>
                      <td className="px-4 py-2">{r.name}</td>
                      <td className="px-4 py-2 text-[#6B7280]">
                        {r.unitOfMeasure ?? '—'}
                      </td>
                      <td className="px-4 py-2 text-right tabular-nums">
                        {num(r.sold)}
                      </td>
                      <td
                        className={cn(
                          'px-4 py-2 text-right font-medium tabular-nums',
                          r.stock <= 0 && 'text-red-600',
                        )}
                      >
                        {num(r.stock)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </ResponsiveTable>
        </div>
      )}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Productos vendidos por compañía                                     */
/* ------------------------------------------------------------------ */

function ProductSalesReportBody() {
  const [companyId, setCompanyId] = useState(COMPANIES[0].id);
  const [from, setFrom] = useState(todayStr());
  const [to, setTo] = useState(todayStr());

  const [applied, setApplied] = useState<{
    from: string;
    to: string;
    companyId: string;
  } | null>(null);
  const [showPreview, setShowPreview] = useState(false);

  const [exporting, setExporting] = useState<null | 'pdf' | 'excel'>(null);
  const [error, setError] = useState('');

  const query = useProductSalesReport(
    applied?.from,
    applied?.to,
    applied?.companyId,
    !!applied,
  );

  function handleToggle() {
    if (showPreview) {
      setShowPreview(false);
      return;
    }
    if (from && to && from > to) {
      setError('La fecha inicial no puede ser mayor que la final.');
      return;
    }
    setError('');
    setApplied({ from: from || todayStr(), to: to || todayStr(), companyId });
    setShowPreview(true);
  }

  async function handleExport(kind: 'pdf' | 'excel') {
    if (from && to && from > to) {
      setError('La fecha inicial no puede ser mayor que la final.');
      return;
    }
    setExporting(kind);
    setError('');
    try {
      if (kind === 'pdf') {
        await downloadProductSalesReport(from || undefined, to || undefined, companyId);
      } else {
        await downloadProductSalesExcel(from || undefined, to || undefined, companyId);
      }
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setExporting(null);
    }
  }

  const data = query.data;

  return (
    <>
      <p className="flex items-start gap-2 rounded-2xl border border-[#1E9B50]/20 bg-[#1E9B50]/[0.06] p-3 text-sm text-[#166534]">
        <Package className="mt-0.5 h-4 w-4 shrink-0" />
        <span>
          Por cada producto vendido en el rango muestra la{' '}
          <strong>referencia</strong>, la <strong>cantidad vendida</strong> y los{' '}
          <strong>ingresos</strong> (precio × cantidad).
        </span>
      </p>

      <section className="rounded-2xl border border-[#E2E8F0] bg-white p-3 sm:p-4">
        <div className="flex flex-wrap items-end gap-3">
          {/* Compañía */}
          <div className="min-w-[280px] flex-1 space-y-1.5">
            <label className="text-[12px] font-bold text-[#4B5563]">Compañía</label>
            <div className="flex flex-wrap gap-2">
          {COMPANIES.map((c) => (
            <button
              key={c.id}
              onClick={() => setCompanyId(c.id)}
              className={cn(
                'flex h-9 items-center gap-1.5 rounded-full border px-4 text-[13px] font-bold transition-colors',
                companyId === c.id
                  ? 'border-[#1E9B50] bg-[#1E9B50] text-white'
                  : 'border-[#E2E8F0] bg-white text-[#4B5563] hover:bg-[#F4FAF6]',
              )}
            >
              <Building2 className="h-4 w-4" />
              {c.name}
              <span className="text-xs opacity-70">#{c.id}</span>
            </button>
          ))}
            </div>
          </div>

          {/* Rango de fechas */}
          <div className="w-full space-y-1.5 sm:w-[175px]">
            <label className="text-[12px] font-bold text-[#4B5563]">Desde</label>
            <div className="relative">
              <Calendar className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#1E9B50]" />
              <input type="date" value={from} max={to || todayStr()} onChange={(e) => setFrom(e.target.value)} className={DATE_INPUT} style={FIELD_STYLE} />
            </div>
          </div>
          <div className="w-full space-y-1.5 sm:w-[175px]">
            <label className="text-[12px] font-bold text-[#4B5563]">Hasta</label>
            <div className="relative">
              <Calendar className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#1E9B50]" />
              <input type="date" value={to} max={todayStr()} onChange={(e) => setTo(e.target.value)} className={DATE_INPUT} style={FIELD_STYLE} />
            </div>
          </div>

          {error && <p className="basis-full rounded-xl bg-red-50 px-3 py-2 text-sm font-semibold text-red-700"><AlertCircle className="mr-2 inline h-4 w-4" />{error}</p>}

          <div className="ml-auto flex flex-wrap items-center gap-2">
            <BrandButton className="h-10" onClick={handleToggle} disabled={query.isFetching}>
              {query.isFetching ? <Loader2 className="h-4 w-4 animate-spin" /> : showPreview ? <EyeOff className="h-4 w-4" /> : <Search className="h-4 w-4" />}
              {showPreview ? 'Ocultar' : 'Consultar'}
            </BrandButton>
            <BrandButton className="h-10" variant="outline" onClick={() => handleExport('pdf')} disabled={exporting !== null}><Download className={cn('h-4 w-4', exporting === 'pdf' && 'animate-pulse')} />PDF</BrandButton>
            <BrandButton className="h-10" variant="outline" onClick={() => handleExport('excel')} disabled={exporting !== null}><FileSpreadsheet className={cn('h-4 w-4', exporting === 'excel' && 'animate-pulse')} />Excel</BrandButton>
            <span className="basis-full text-right text-xs text-[#6B7280]">{COMPANIES.find((c) => c.id === companyId)?.name} · {from === to ? from || 'hoy' : `${from} a ${to}`}</span>
          </div>
        </div>
      </section>

      {/* Vista previa */}
      {showPreview && query.isError && (
        <p className="flex items-center gap-2 rounded-xl bg-red-50 px-3 py-2 text-sm font-semibold text-red-700">
          <AlertCircle className="h-4 w-4" />
          {errorMessage(query.error)}
        </p>
      )}

      {showPreview &&
        data &&
        data.companies.map((company) => (
          <div key={company.companyId} className="space-y-4">
            <div className="grid grid-cols-3 gap-3">
              <SummaryTile
                label="Productos"
                value={num(company.summary.totalProducts)}
              />
              <SummaryTile
                label="Cantidad"
                value={num(company.summary.totalQuantity)}
              />
              <SummaryTile
                label="Ingresos"
                value={formatCurrency(company.summary.totalRevenue)}
                tone="ok"
              />
            </div>
            <ReportBarChart
              title={`Productos con mayores ingresos · ${company.companyName}`}
              rows={company.rows.map((row) => ({ label: `${row.sku} · ${row.name}`, value: row.revenue }))}
            />

            <ResponsiveTable className="rounded-2xl border border-[#E2E8F0] bg-white">
              <table className="w-full text-sm">
                <thead className="bg-[#F4FAF6] text-left text-[11px] font-extrabold uppercase tracking-wider text-[#15803D]">
                  <tr>
                    <th className="px-4 py-2 font-medium">Referencia</th>
                    <th className="px-4 py-2 font-medium">Producto</th>
                    <th className="px-4 py-2 font-medium">UM</th>
                    <th className="px-4 py-2 text-right font-medium">Cantidad</th>
                    <th className="px-4 py-2 text-right font-medium">Ingresos</th>
                  </tr>
                </thead>
                <tbody>
                  {company.rows.length === 0 ? (
                    <tr>
                      <td
                        colSpan={5}
                        className="px-4 py-8 text-center text-[#6B7280]"
                      >
                        Sin ventas en el rango seleccionado.
                      </td>
                    </tr>
                  ) : (
                    company.rows.map((r) => (
                      <tr
                        key={r.sku}
                        className="border-t border-[#E2E8F0]/80 hover:bg-[#F4FAF6]"
                      >
                        <td className="px-4 py-2 font-mono text-xs">{r.sku}</td>
                        <td className="px-4 py-2">{r.name}</td>
                        <td className="px-4 py-2 text-[#6B7280]">
                          {r.unitOfMeasure ?? '—'}
                        </td>
                        <td className="px-4 py-2 text-right tabular-nums">
                          {num(r.quantity)}
                        </td>
                        <td className="px-4 py-2 text-right font-medium tabular-nums">
                          {formatCurrency(r.revenue)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </ResponsiveTable>
          </div>
        ))}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Resumen de ventas por cliente y producto                            */
/* ------------------------------------------------------------------ */

function SalesSummaryReportBody() {
  const [companyId, setCompanyId] = useState(COMPANIES[0].id);
  const [groupBy, setGroupBy] = useState<'customer' | 'product'>('customer');
  const [from, setFrom] = useState(todayStr());
  const [to, setTo] = useState(todayStr());
  const [search, setSearch] = useState('');

  const [applied, setApplied] = useState<{
    companyId: string;
    groupBy: 'customer' | 'product';
    from: string;
    to: string;
  } | null>(null);
  const [showPreview, setShowPreview] = useState(false);

  const [exporting, setExporting] = useState<null | 'pdf' | 'excel'>(null);
  const [error, setError] = useState('');

  const query = useSalesSummaryReport(
    applied?.companyId,
    applied?.groupBy ?? 'customer',
    applied?.from,
    applied?.to,
    !!applied,
  );

  const byCustomer = groupBy === 'customer';

  function handleToggle() {
    if (showPreview) {
      setShowPreview(false);
      return;
    }
    if (from && to && from > to) {
      setError('La fecha inicial no puede ser mayor que la final.');
      return;
    }
    setError('');
    setApplied({
      companyId,
      groupBy,
      from: from || todayStr(),
      to: to || todayStr(),
    });
    setShowPreview(true);
  }

  async function handleExport(kind: 'pdf' | 'excel') {
    if (from && to && from > to) {
      setError('La fecha inicial no puede ser mayor que la final.');
      return;
    }
    setExporting(kind);
    setError('');
    try {
      if (kind === 'pdf') {
        await downloadSalesSummaryReport(
          companyId,
          groupBy,
          from || undefined,
          to || undefined,
        );
      } else {
        await downloadSalesSummaryExcel(
          companyId,
          groupBy,
          from || undefined,
          to || undefined,
        );
      }
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setExporting(null);
    }
  }

  const data = query.data;
  const term = search.trim().toLowerCase();
  const rows = data
    ? term
      ? data.rows.filter(
          (r) =>
            r.name.toLowerCase().includes(term) ||
            r.reference.toLowerCase().includes(term),
        )
      : data.rows
    : [];

  return (
    <>
      <p className="flex items-start gap-2 rounded-2xl border border-[#1E9B50]/20 bg-[#1E9B50]/[0.06] p-3 text-sm text-[#166534]">
        <Users className="mt-0.5 h-4 w-4 shrink-0" />
        <span>
          Filtra un rango de fechas y consulta{' '}
          <strong>cuánto se ha vendido a cada cliente</strong> o{' '}
          <strong>cuánto se ha vendido de cada producto</strong>, ordenado de
          mayor a menor por ingresos.
        </span>
      </p>

      <section className="rounded-2xl border border-[#E2E8F0] bg-white p-3 sm:p-4">
        <div className="flex flex-wrap items-end gap-3">
      {/* Agrupar por */}
      <div className="min-w-[170px] space-y-1.5">
        <label className="text-[12px] font-bold text-[#4B5563]">Ver ventas por</label>
        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: 'customer', label: 'Cliente', icon: Users },
              { id: 'product', label: 'Producto', icon: Package },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              onClick={() => setGroupBy(opt.id)}
              className={cn(
                'flex h-9 items-center gap-1.5 rounded-full border px-4 text-[13px] font-bold transition-colors',
                groupBy === opt.id
                  ? 'border-[#1E9B50] bg-[#1E9B50] text-white'
                  : 'border-[#E2E8F0] bg-white text-[#4B5563] hover:bg-[#F4FAF6]',
              )}
            >
              <opt.icon className="h-4 w-4" />
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Compañía */}
      <div className="min-w-[280px] flex-1 space-y-1.5">
        <label className="text-[12px] font-bold text-[#4B5563]">Compañía</label>
        <div className="flex flex-wrap gap-2">
          {COMPANIES.map((c) => (
            <button
              key={c.id}
              onClick={() => setCompanyId(c.id)}
              className={cn(
                'flex h-9 items-center gap-1.5 rounded-full border px-4 text-[13px] font-bold transition-colors',
                companyId === c.id
                  ? 'border-[#1E9B50] bg-[#1E9B50] text-white'
                  : 'border-[#E2E8F0] bg-white text-[#4B5563] hover:bg-[#F4FAF6]',
              )}
            >
              <Building2 className="h-4 w-4" />
              {c.name}
              <span className="text-xs opacity-70">#{c.id}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Rango de fechas */}
      <div className="flex flex-wrap gap-2">
        <div className="w-full space-y-1.5 sm:w-[165px]">
          <label className="text-[12px] font-bold text-[#4B5563]">Desde</label>
          <div className="relative">
            <Calendar className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#1E9B50]" />
            <input
              type="date"
              value={from}
              max={to || todayStr()}
              onChange={(e) => setFrom(e.target.value)}
              className={DATE_INPUT}
            style={FIELD_STYLE}
            />
          </div>
        </div>
        <div className="w-full space-y-1.5 sm:w-[165px]">
          <label className="text-[12px] font-bold text-[#4B5563]">Hasta</label>
          <div className="relative">
            <Calendar className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#1E9B50]" />
            <input
              type="date"
              value={to}
              max={todayStr()}
              onChange={(e) => setTo(e.target.value)}
              className={DATE_INPUT}
            style={FIELD_STYLE}
            />
          </div>
        </div>
      </div>

      {error && (
        <p className="basis-full rounded-xl bg-red-50 px-3 py-2 text-sm font-semibold text-red-700">
          <AlertCircle className="h-4 w-4" />
          {error}
        </p>
      )}

      {/* Acciones */}
      <div className="ml-auto flex flex-wrap items-center gap-2">
        <BrandButton className="h-10" onClick={handleToggle} disabled={query.isFetching}>
          {query.isFetching ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : showPreview ? (
            <EyeOff className="h-4 w-4" />
          ) : (
            <Search className="h-4 w-4" />
          )}
          {showPreview ? 'Ocultar' : 'Consultar'}
        </BrandButton>
        <BrandButton
          className="h-10"
          variant="outline"
          onClick={() => handleExport('pdf')}
          disabled={exporting !== null}
        >
          <Download
            className={cn('h-4 w-4', exporting === 'pdf' && 'animate-pulse')}
          />
          Exportar PDF
        </BrandButton>
        <BrandButton
          className="h-10"
          variant="outline"
          onClick={() => handleExport('excel')}
          disabled={exporting !== null}
        >
          <FileSpreadsheet
            className={cn('h-4 w-4', exporting === 'excel' && 'animate-pulse')}
          />
          Exportar Excel
        </BrandButton>
        <span className="text-xs text-[#6B7280]">
          {COMPANIES.find((c) => c.id === companyId)?.name} ·{' '}
          {byCustomer ? 'por cliente' : 'por producto'} ·{' '}
          {from === to ? from || 'hoy' : `${from} a ${to}`}
        </span>
      </div>
        </div>
      </section>

      {/* Vista previa */}
      {showPreview && query.isError && (
        <p className="flex items-center gap-2 rounded-xl bg-red-50 px-3 py-2 text-sm font-semibold text-red-700">
          <AlertCircle className="h-4 w-4" />
          {errorMessage(query.error)}
        </p>
      )}

      {showPreview && data && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <SummaryTile
              label={byCustomer ? 'Clientes' : 'Productos'}
              value={num(data.summary.totalRows)}
            />
            <SummaryTile label="Pedidos" value={num(data.summary.totalOrders)} />
            <SummaryTile
              label="Unidades"
              value={num(data.summary.totalUnits)}
            />
            <SummaryTile
              label="Ingresos"
              value={formatCurrency(data.summary.totalRevenue)}
              tone="ok"
            />
          </div>
          <ReportBarChart
            title={byCustomer ? 'Clientes con mayores ingresos' : 'Productos con mayores ingresos'}
            rows={data.rows.map((row) => ({ label: row.name, value: row.revenue }))}
          />

          {/* Búsqueda local */}
          <div className="relative max-w-xs">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7280]" />
            <input
              placeholder={
                byCustomer ? 'Buscar cliente…' : 'Buscar producto…'
              }
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className={DATE_INPUT}
            style={FIELD_STYLE}
            />
          </div>

          <ResponsiveTable className="rounded-2xl border border-[#E2E8F0] bg-white">
            <table className="w-full text-sm">
              <thead className="bg-[#F4FAF6] text-left text-[11px] font-extrabold uppercase tracking-wider text-[#15803D]">
                <tr>
                  <th className="px-4 py-2 font-medium">
                    {byCustomer ? 'Código' : 'Referencia'}
                  </th>
                  <th className="px-4 py-2 font-medium">
                    {byCustomer ? 'Cliente' : 'Producto'}
                  </th>
                  <th className="px-4 py-2 text-right font-medium">
                    {byCustomer ? 'Pedidos' : 'UM'}
                  </th>
                  <th className="px-4 py-2 text-right font-medium">
                    {byCustomer ? 'Unidades' : 'Cantidad'}
                  </th>
                  <th className="px-4 py-2 text-right font-medium">Ingresos</th>
                </tr>
              </thead>
              <tbody>
                {rows.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-4 py-8 text-center text-[#6B7280]"
                    >
                      {term
                        ? 'Sin resultados para la búsqueda.'
                        : 'Sin ventas en el rango seleccionado.'}
                    </td>
                  </tr>
                ) : (
                  rows.map((r) => (
                    <tr
                      key={r.reference}
                      className="border-t border-[#E2E8F0]/80 hover:bg-[#F4FAF6]"
                    >
                      <td className="px-4 py-2 font-mono text-xs">
                        {r.reference}
                      </td>
                      <td className="px-4 py-2">{r.name}</td>
                      <td className="px-4 py-2 text-right tabular-nums text-[#6B7280]">
                        {byCustomer ? num(r.orders ?? 0) : r.unitOfMeasure ?? '—'}
                      </td>
                      <td className="px-4 py-2 text-right tabular-nums">
                        {num(r.units)}
                      </td>
                      <td className="px-4 py-2 text-right font-medium tabular-nums">
                        {formatCurrency(r.revenue)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </ResponsiveTable>
        </div>
      )}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Ranking de vendedores                                               */
/* ------------------------------------------------------------------ */

function SellerRankingReportBody() {
  const [companyId, setCompanyId] = useState(COMPANIES[0].id);
  const [from, setFrom] = useState(todayStr());
  const [to, setTo] = useState(todayStr());

  const [applied, setApplied] = useState<{
    companyId: string;
    from: string;
    to: string;
  } | null>(null);
  const [showPreview, setShowPreview] = useState(false);

  const [exporting, setExporting] = useState<null | 'pdf' | 'excel'>(null);
  const [error, setError] = useState('');

  const query = useSellerRankingReport(
    applied?.companyId,
    applied?.from,
    applied?.to,
    !!applied,
  );

  function handleToggle() {
    if (showPreview) {
      setShowPreview(false);
      return;
    }
    if (from && to && from > to) {
      setError('La fecha inicial no puede ser mayor que la final.');
      return;
    }
    setError('');
    setApplied({ companyId, from: from || todayStr(), to: to || todayStr() });
    setShowPreview(true);
  }

  async function handleExport(kind: 'pdf' | 'excel') {
    if (from && to && from > to) {
      setError('La fecha inicial no puede ser mayor que la final.');
      return;
    }
    setExporting(kind);
    setError('');
    try {
      if (kind === 'pdf') {
        await downloadSellerRankingReport(
          companyId,
          from || undefined,
          to || undefined,
        );
      } else {
        await downloadSellerRankingExcel(
          companyId,
          from || undefined,
          to || undefined,
        );
      }
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setExporting(null);
    }
  }

  const data = query.data;

  return (
    <>
      <p className="flex items-start gap-2 rounded-2xl border border-[#1E9B50]/20 bg-[#1E9B50]/[0.06] p-3 text-sm text-[#166534]">
        <Trophy className="mt-0.5 h-4 w-4 shrink-0" />
        <span>
          Lista los vendedores ordenados del{' '}
          <strong>que más vende al que menos</strong>, con sus pedidos, unidades
          e ingresos en el rango de fechas.
        </span>
      </p>

      <section className="rounded-2xl border border-[#E2E8F0] bg-white p-3 sm:p-4">
        <div className="flex flex-wrap items-end gap-3">
      {/* Compañía */}
      <div className="min-w-[280px] flex-1 space-y-1.5">
        <label className="text-[12px] font-bold text-[#4B5563]">Compañía</label>
        <div className="flex flex-wrap gap-2">
          {COMPANIES.map((c) => (
            <button
              key={c.id}
              onClick={() => setCompanyId(c.id)}
              className={cn(
                'flex h-9 items-center gap-1.5 rounded-full border px-4 text-[13px] font-bold transition-colors',
                companyId === c.id
                  ? 'border-[#1E9B50] bg-[#1E9B50] text-white'
                  : 'border-[#E2E8F0] bg-white text-[#4B5563] hover:bg-[#F4FAF6]',
              )}
            >
              <Building2 className="h-4 w-4" />
              {c.name}
              <span className="text-xs opacity-70">#{c.id}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Rango de fechas */}
      <div className="flex flex-wrap gap-2">
        <div className="w-full space-y-1.5 sm:w-[165px]">
          <label className="text-[12px] font-bold text-[#4B5563]">Desde</label>
          <div className="relative">
            <Calendar className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#1E9B50]" />
            <input
              type="date"
              value={from}
              max={to || todayStr()}
              onChange={(e) => setFrom(e.target.value)}
              className={DATE_INPUT}
            style={FIELD_STYLE}
            />
          </div>
        </div>
        <div className="w-full space-y-1.5 sm:w-[165px]">
          <label className="text-[12px] font-bold text-[#4B5563]">Hasta</label>
          <div className="relative">
            <Calendar className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#1E9B50]" />
            <input
              type="date"
              value={to}
              max={todayStr()}
              onChange={(e) => setTo(e.target.value)}
              className={DATE_INPUT}
            style={FIELD_STYLE}
            />
          </div>
        </div>
      </div>

      {error && (
        <p className="basis-full rounded-xl bg-red-50 px-3 py-2 text-sm font-semibold text-red-700">
          <AlertCircle className="h-4 w-4" />
          {error}
        </p>
      )}

      {/* Acciones */}
      <div className="ml-auto flex flex-wrap items-center gap-2">
        <BrandButton className="h-10" onClick={handleToggle} disabled={query.isFetching}>
          {query.isFetching ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : showPreview ? (
            <EyeOff className="h-4 w-4" />
          ) : (
            <Search className="h-4 w-4" />
          )}
          {showPreview ? 'Ocultar' : 'Consultar'}
        </BrandButton>
        <BrandButton
          className="h-10"
          variant="outline"
          onClick={() => handleExport('pdf')}
          disabled={exporting !== null}
        >
          <Download
            className={cn('h-4 w-4', exporting === 'pdf' && 'animate-pulse')}
          />
          Exportar PDF
        </BrandButton>
        <BrandButton
          className="h-10"
          variant="outline"
          onClick={() => handleExport('excel')}
          disabled={exporting !== null}
        >
          <FileSpreadsheet
            className={cn('h-4 w-4', exporting === 'excel' && 'animate-pulse')}
          />
          Exportar Excel
        </BrandButton>
        <span className="text-xs text-[#6B7280]">
          {COMPANIES.find((c) => c.id === companyId)?.name} ·{' '}
          {from === to ? from || 'hoy' : `${from} a ${to}`}
        </span>
      </div>
        </div>
      </section>

      {/* Vista previa */}
      {showPreview && query.isError && (
        <p className="flex items-center gap-2 rounded-xl bg-red-50 px-3 py-2 text-sm font-semibold text-red-700">
          <AlertCircle className="h-4 w-4" />
          {errorMessage(query.error)}
        </p>
      )}

      {showPreview && data && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <SummaryTile
              label="Vendedores"
              value={num(data.summary.totalSellers)}
            />
            <SummaryTile label="Pedidos" value={num(data.summary.totalOrders)} />
            <SummaryTile
              label="Unidades"
              value={num(data.summary.totalUnits)}
            />
            <SummaryTile
              label="Ingresos"
              value={formatCurrency(data.summary.totalRevenue)}
              tone="ok"
            />
          </div>
          <ReportBarChart
            title="Ranking de ingresos por vendedor"
            rows={data.rows.map((row) => ({ label: row.name, value: row.revenue }))}
          />

          <ResponsiveTable className="rounded-2xl border border-[#E2E8F0] bg-white">
            <table className="w-full text-sm">
              <thead className="bg-[#F4FAF6] text-left text-[11px] font-extrabold uppercase tracking-wider text-[#15803D]">
                <tr>
                  <th className="px-4 py-2 font-medium">#</th>
                  <th className="px-4 py-2 font-medium">Vendedor</th>
                  <th className="px-4 py-2 font-medium">Cédula</th>
                  <th className="px-4 py-2 font-medium">Código</th>
                  <th className="px-4 py-2 text-right font-medium">Pedidos</th>
                  <th className="px-4 py-2 text-right font-medium">Unidades</th>
                  <th className="px-4 py-2 text-right font-medium">Ingresos</th>
                </tr>
              </thead>
              <tbody>
                {data.rows.length === 0 ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="px-4 py-8 text-center text-[#6B7280]"
                    >
                      Sin ventas en el rango seleccionado.
                    </td>
                  </tr>
                ) : (
                  data.rows.map((r) => (
                    <tr
                      key={`${r.position}-${r.name}`}
                      className="border-t border-[#E2E8F0]/80 hover:bg-[#F4FAF6]"
                    >
                      <td className="px-4 py-2 font-semibold tabular-nums">
                        {r.position <= 3 ? (
                          <span
                            className={cn(
                              'inline-flex items-center gap-1',
                              r.position === 1 && 'text-amber-500',
                              r.position === 2 && 'text-slate-400',
                              r.position === 3 && 'text-orange-700 dark:text-orange-500',
                            )}
                          >
                            <Crown className="h-4 w-4 fill-current" />
                            {r.position}
                          </span>
                        ) : (
                          r.position
                        )}
                      </td>
                      <td className="px-4 py-2">{r.name}</td>
                      <td className="px-4 py-2 font-mono text-xs text-[#6B7280]">
                        {r.documentId ?? '—'}
                      </td>
                      <td className="px-4 py-2 text-[#6B7280]">
                        {r.sellerCode ?? '—'}
                      </td>
                      <td className="px-4 py-2 text-right tabular-nums">
                        {num(r.orders)}
                      </td>
                      <td className="px-4 py-2 text-right tabular-nums">
                        {num(r.units)}
                      </td>
                      <td className="px-4 py-2 text-right font-medium tabular-nums">
                        {formatCurrency(r.revenue)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </ResponsiveTable>
        </div>
      )}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Ventas por vendedor y producto                                      */
/* ------------------------------------------------------------------ */

function SellerProductReportBody() {
  const [companyId, setCompanyId] = useState(COMPANIES[0].id);
  const [from, setFrom] = useState(todayStr());
  const [to, setTo] = useState(todayStr());
  const [sellerId, setSellerId] = useState('');
  const [sku, setSku] = useState('');

  const [applied, setApplied] = useState<{
    companyId: string;
    from: string;
    to: string;
    sellerId: string;
    sku: string;
  } | null>(null);
  const [showPreview, setShowPreview] = useState(false);

  const [exporting, setExporting] = useState<null | 'pdf' | 'excel'>(null);
  const [error, setError] = useState('');

  const query = useSellerProductReport(
    applied?.companyId,
    applied?.from,
    applied?.to,
    applied?.sellerId || undefined,
    applied?.sku || undefined,
    !!applied,
  );

  function handleToggle() {
    if (showPreview) {
      setShowPreview(false);
      return;
    }
    if (from && to && from > to) {
      setError('La fecha inicial no puede ser mayor que la final.');
      return;
    }
    setError('');
    setApplied({
      companyId,
      from: from || todayStr(),
      to: to || todayStr(),
      sellerId,
      sku,
    });
    setShowPreview(true);
  }

  async function handleExport(kind: 'pdf' | 'excel') {
    if (from && to && from > to) {
      setError('La fecha inicial no puede ser mayor que la final.');
      return;
    }
    setExporting(kind);
    setError('');
    try {
      const args = [
        companyId,
        from || undefined,
        to || undefined,
        sellerId || undefined,
        sku || undefined,
      ] as const;
      if (kind === 'pdf') {
        await downloadSellerProductReport(...args);
      } else {
        await downloadSellerProductExcel(...args);
      }
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setExporting(null);
    }
  }

  const data = query.data;
  // Vendedores y productos disponibles: los de la última consulta.
  const sellers = data?.sellers ?? [];
  const products = data?.products ?? [];

  return (
    <>
      <p className="flex items-start gap-2 rounded-2xl border border-[#1E9B50]/20 bg-[#1E9B50]/[0.06] p-3 text-sm text-[#166534]">
        <UserSearch className="mt-0.5 h-4 w-4 shrink-0" />
        <span>
          Consulta <strong>cuánto vendió un vendedor de un producto</strong> en
          el rango. Elige <strong>todos</strong> o un vendedor/producto concreto
          de las listas.
        </span>
      </p>

      <section className="rounded-2xl border border-[#E2E8F0] bg-white p-3 sm:p-4">
        <div className="flex flex-wrap items-end gap-3">
      {/* Compañía */}
      <div className="min-w-[280px] flex-1 space-y-1.5">
        <label className="text-[12px] font-bold text-[#4B5563]">Compañía</label>
        <div className="flex flex-wrap gap-2">
          {COMPANIES.map((c) => (
            <button
              key={c.id}
              onClick={() => {
                setCompanyId(c.id);
                setSellerId('');
                setSku('');
              }}
              className={cn(
                'flex h-9 items-center gap-1.5 rounded-full border px-4 text-[13px] font-bold transition-colors',
                companyId === c.id
                  ? 'border-[#1E9B50] bg-[#1E9B50] text-white'
                  : 'border-[#E2E8F0] bg-white text-[#4B5563] hover:bg-[#F4FAF6]',
              )}
            >
              <Building2 className="h-4 w-4" />
              {c.name}
              <span className="text-xs opacity-70">#{c.id}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Rango de fechas */}
      <div className="flex flex-wrap gap-2">
        <div className="w-full space-y-1.5 sm:w-[165px]">
          <label className="text-[12px] font-bold text-[#4B5563]">Desde</label>
          <div className="relative">
            <Calendar className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#1E9B50]" />
            <input
              type="date"
              value={from}
              max={to || todayStr()}
              onChange={(e) => setFrom(e.target.value)}
              className={DATE_INPUT}
            style={FIELD_STYLE}
            />
          </div>
        </div>
        <div className="w-full space-y-1.5 sm:w-[165px]">
          <label className="text-[12px] font-bold text-[#4B5563]">Hasta</label>
          <div className="relative">
            <Calendar className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#1E9B50]" />
            <input
              type="date"
              value={to}
              max={todayStr()}
              onChange={(e) => setTo(e.target.value)}
              className={DATE_INPUT}
            style={FIELD_STYLE}
            />
          </div>
        </div>
      </div>

      {/* Filtros vendedor / producto */}
      <div className="flex min-w-[360px] flex-1 flex-wrap gap-2">
        <div className="min-w-[170px] flex-1 space-y-1.5">
          <label className="text-[12px] font-bold text-[#4B5563]">Vendedor</label>
          <select
            value={sellerId}
            onChange={(e) => setSellerId(e.target.value)}
            className={SELECT_INPUT}
            style={FIELD_STYLE}
          >
            <option value="">Todos los vendedores</option>
            {sellers.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
          {sellers.length === 0 && (
            <p className="text-xs text-[#6B7280]">
              Consulta una vez para cargar la lista de vendedores con ventas.
            </p>
          )}
        </div>
        <div className="min-w-[170px] flex-1 space-y-1.5">
          <label className="text-[12px] font-bold text-[#4B5563]">Producto</label>
          <select
            value={sku}
            onChange={(e) => setSku(e.target.value)}
            className={SELECT_INPUT}
            style={FIELD_STYLE}
          >
            <option value="">Todos los productos</option>
            {products.map((p) => (
              <option key={p.sku} value={p.sku}>
                {p.name} ({p.sku})
              </option>
            ))}
          </select>
          {products.length === 0 && (
            <p className="text-xs text-[#6B7280]">
              Consulta una vez para cargar la lista de productos con ventas.
            </p>
          )}
        </div>
      </div>

      {error && (
        <p className="basis-full rounded-xl bg-red-50 px-3 py-2 text-sm font-semibold text-red-700">
          <AlertCircle className="h-4 w-4" />
          {error}
        </p>
      )}

      {/* Acciones */}
      <div className="ml-auto flex flex-wrap items-center gap-2">
        <BrandButton className="h-10" onClick={handleToggle} disabled={query.isFetching}>
          {query.isFetching ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : showPreview ? (
            <EyeOff className="h-4 w-4" />
          ) : (
            <Search className="h-4 w-4" />
          )}
          {showPreview ? 'Ocultar' : 'Consultar'}
        </BrandButton>
        <BrandButton
          className="h-10"
          variant="outline"
          onClick={() => handleExport('pdf')}
          disabled={exporting !== null}
        >
          <Download
            className={cn('h-4 w-4', exporting === 'pdf' && 'animate-pulse')}
          />
          Exportar PDF
        </BrandButton>
        <BrandButton
          className="h-10"
          variant="outline"
          onClick={() => handleExport('excel')}
          disabled={exporting !== null}
        >
          <FileSpreadsheet
            className={cn('h-4 w-4', exporting === 'excel' && 'animate-pulse')}
          />
          Exportar Excel
        </BrandButton>
        <span className="text-xs text-[#6B7280]">
          {COMPANIES.find((c) => c.id === companyId)?.name} ·{' '}
          {from === to ? from || 'hoy' : `${from} a ${to}`}
        </span>
      </div>
        </div>
      </section>

      {/* Vista previa */}
      {showPreview && query.isError && (
        <p className="flex items-center gap-2 rounded-xl bg-red-50 px-3 py-2 text-sm font-semibold text-red-700">
          <AlertCircle className="h-4 w-4" />
          {errorMessage(query.error)}
        </p>
      )}

      {showPreview && data && (
        <div className="space-y-4">
          <div className="grid grid-cols-3 gap-3">
            <SummaryTile label="Líneas" value={num(data.summary.totalRows)} />
            <SummaryTile
              label="Unidades"
              value={num(data.summary.totalQuantity)}
            />
            <SummaryTile
              label="Ingresos"
              value={formatCurrency(data.summary.totalRevenue)}
              tone="ok"
            />
          </div>
          <ReportBarChart
            title="Ingresos por producto"
            rows={combineReportChartRows(data.rows.map((row) => ({ label: row.productName, value: row.revenue })))}
          />

          <ResponsiveTable className="rounded-2xl border border-[#E2E8F0] bg-white">
            <table className="w-full text-sm">
              <thead className="bg-[#F4FAF6] text-left text-[11px] font-extrabold uppercase tracking-wider text-[#15803D]">
                <tr>
                  <th className="px-4 py-2 font-medium">Vendedor</th>
                  <th className="px-4 py-2 font-medium">Referencia</th>
                  <th className="px-4 py-2 font-medium">Producto</th>
                  <th className="px-4 py-2 text-right font-medium">Cantidad</th>
                  <th className="px-4 py-2 text-right font-medium">Ingresos</th>
                </tr>
              </thead>
              <tbody>
                {data.rows.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-4 py-8 text-center text-[#6B7280]"
                    >
                      Sin ventas con los filtros seleccionados.
                    </td>
                  </tr>
                ) : (
                  data.rows.map((r) => (
                    <tr
                      key={`${r.sellerId}-${r.sku}`}
                      className="border-t border-[#E2E8F0]/80 hover:bg-[#F4FAF6]"
                    >
                      <td className="px-4 py-2">{r.sellerName}</td>
                      <td className="px-4 py-2 font-mono text-xs">{r.sku}</td>
                      <td className="px-4 py-2">{r.productName}</td>
                      <td className="px-4 py-2 text-right tabular-nums">
                        {num(r.quantity)}
                        {r.unitOfMeasure ? (
                          <span className="ml-1 text-xs text-[#6B7280]">
                            {r.unitOfMeasure}
                          </span>
                        ) : null}
                      </td>
                      <td className="px-4 py-2 text-right font-medium tabular-nums">
                        {formatCurrency(r.revenue)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </ResponsiveTable>
        </div>
      )}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Reporte: mejor vendedor por producto                                */
/* ------------------------------------------------------------------ */
function ProductSellerReportBody() {
  const [companyId, setCompanyId] = useState(COMPANIES[0].id);
  const [from, setFrom] = useState(todayStr());
  const [to, setTo] = useState(todayStr());
  const [sku, setSku] = useState('');

  const [applied, setApplied] = useState<{
    companyId: string;
    from: string;
    to: string;
    sku: string;
  } | null>(null);
  const [showPreview, setShowPreview] = useState(false);

  const [exporting, setExporting] = useState<null | 'pdf' | 'excel'>(null);
  const [error, setError] = useState('');

  const query = useProductSellerReport(
    applied?.companyId,
    applied?.from,
    applied?.to,
    applied?.sku || undefined,
    !!applied,
  );

  function handleToggle() {
    if (showPreview) {
      setShowPreview(false);
      return;
    }
    if (from && to && from > to) {
      setError('La fecha inicial no puede ser mayor que la final.');
      return;
    }
    setError('');
    setApplied({
      companyId,
      from: from || todayStr(),
      to: to || todayStr(),
      sku,
    });
    setShowPreview(true);
  }

  async function handleExport(kind: 'pdf' | 'excel') {
    if (from && to && from > to) {
      setError('La fecha inicial no puede ser mayor que la final.');
      return;
    }
    setExporting(kind);
    setError('');
    try {
      const args = [
        companyId,
        from || undefined,
        to || undefined,
        sku || undefined,
      ] as const;
      if (kind === 'pdf') {
        await downloadProductSellerReport(...args);
      } else {
        await downloadProductSellerExcel(...args);
      }
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setExporting(null);
    }
  }

  const data = query.data;
  // Productos disponibles: los de la última consulta (con ventas en el rango).
  const products = data?.products ?? [];

  return (
    <>
      <p className="flex items-start gap-2 rounded-2xl border border-[#1E9B50]/20 bg-[#1E9B50]/[0.06] p-3 text-sm text-[#166534]">
        <Crown className="mt-0.5 h-4 w-4 shrink-0" />
        <span>
          Por cada producto verás el <strong>ranking de vendedores</strong>{' '}
          ordenado por unidades: el <strong>#1</strong> es quien más lo vendió.
          Consulta todos o filtra un producto concreto.
        </span>
      </p>

      <section className="rounded-2xl border border-[#E2E8F0] bg-white p-3 sm:p-4">
        <div className="flex flex-wrap items-end gap-3">
      {/* Compañía */}
      <div className="min-w-[280px] flex-1 space-y-1.5">
        <label className="text-[12px] font-bold text-[#4B5563]">Compañía</label>
        <div className="flex flex-wrap gap-2">
          {COMPANIES.map((c) => (
            <button
              key={c.id}
              onClick={() => {
                setCompanyId(c.id);
                setSku('');
              }}
              className={cn(
                'flex h-9 items-center gap-1.5 rounded-full border px-4 text-[13px] font-bold transition-colors',
                companyId === c.id
                  ? 'border-[#1E9B50] bg-[#1E9B50] text-white'
                  : 'border-[#E2E8F0] bg-white text-[#4B5563] hover:bg-[#F4FAF6]',
              )}
            >
              <Building2 className="h-4 w-4" />
              {c.name}
              <span className="text-xs opacity-70">#{c.id}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Rango de fechas */}
      <div className="flex flex-wrap gap-2">
        <div className="w-full space-y-1.5 sm:w-[165px]">
          <label className="text-[12px] font-bold text-[#4B5563]">Desde</label>
          <div className="relative">
            <Calendar className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#1E9B50]" />
            <input
              type="date"
              value={from}
              max={to || todayStr()}
              onChange={(e) => setFrom(e.target.value)}
              className={DATE_INPUT}
            style={FIELD_STYLE}
            />
          </div>
        </div>
        <div className="w-full space-y-1.5 sm:w-[165px]">
          <label className="text-[12px] font-bold text-[#4B5563]">Hasta</label>
          <div className="relative">
            <Calendar className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#1E9B50]" />
            <input
              type="date"
              value={to}
              max={todayStr()}
              onChange={(e) => setTo(e.target.value)}
              className={DATE_INPUT}
            style={FIELD_STYLE}
            />
          </div>
        </div>
      </div>

      {/* Filtro de producto */}
      <div className="min-w-[220px] flex-1 space-y-1.5">
        <label className="text-[12px] font-bold text-[#4B5563]">Producto</label>
          <select
            value={sku}
            onChange={(e) => setSku(e.target.value)}
            className={SELECT_INPUT}
            style={FIELD_STYLE}
          >
            <option value="">Todos los productos</option>
            {products.map((p) => (
              <option key={p.sku} value={p.sku}>
                {p.name} ({p.sku})
              </option>
            ))}
          </select>
          {products.length === 0 && (
            <p className="text-xs text-[#6B7280]">
              Consulta una vez para cargar la lista de productos con ventas.
            </p>
          )}
        </div>

      {error && (
        <p className="basis-full rounded-xl bg-red-50 px-3 py-2 text-sm font-semibold text-red-700">
          <AlertCircle className="h-4 w-4" />
          {error}
        </p>
      )}

      {/* Acciones */}
      <div className="ml-auto flex flex-wrap items-center gap-2">
        <BrandButton className="h-10" onClick={handleToggle} disabled={query.isFetching}>
          {query.isFetching ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : showPreview ? (
            <EyeOff className="h-4 w-4" />
          ) : (
            <Search className="h-4 w-4" />
          )}
          {showPreview ? 'Ocultar' : 'Consultar'}
        </BrandButton>
        <BrandButton
          className="h-10"
          variant="outline"
          onClick={() => handleExport('pdf')}
          disabled={exporting !== null}
        >
          <Download
            className={cn('h-4 w-4', exporting === 'pdf' && 'animate-pulse')}
          />
          Exportar PDF
        </BrandButton>
        <BrandButton
          className="h-10"
          variant="outline"
          onClick={() => handleExport('excel')}
          disabled={exporting !== null}
        >
          <FileSpreadsheet
            className={cn('h-4 w-4', exporting === 'excel' && 'animate-pulse')}
          />
          Exportar Excel
        </BrandButton>
        <span className="text-xs text-[#6B7280]">
          {COMPANIES.find((c) => c.id === companyId)?.name} ·{' '}
          {from === to ? from || 'hoy' : `${from} a ${to}`}
        </span>
      </div>
        </div>
      </section>

      {/* Vista previa */}
      {showPreview && query.isError && (
        <p className="flex items-center gap-2 rounded-xl bg-red-50 px-3 py-2 text-sm font-semibold text-red-700">
          <AlertCircle className="h-4 w-4" />
          {errorMessage(query.error)}
        </p>
      )}

      {showPreview && data && (
        <div className="space-y-4">
          <div className="grid grid-cols-3 gap-3">
            <SummaryTile
              label="Productos"
              value={num(data.summary.totalProducts)}
            />
            <SummaryTile
              label="Unidades"
              value={num(data.summary.totalQuantity)}
            />
            <SummaryTile
              label="Ingresos"
              value={formatCurrency(data.summary.totalRevenue)}
              tone="ok"
            />
          </div>
          <ReportBarChart
            title="Ingresos por vendedor"
            rows={combineReportChartRows(data.rows.map((row) => ({ label: row.sellerName, value: row.revenue })))}
          />

          <ResponsiveTable className="rounded-2xl border border-[#E2E8F0] bg-white">
            <table className="w-full text-sm">
              <thead className="bg-[#F4FAF6] text-left text-[11px] font-extrabold uppercase tracking-wider text-[#15803D]">
                <tr>
                  <th className="px-4 py-2 font-medium">Producto</th>
                  <th className="px-4 py-2 text-right font-medium">#</th>
                  <th className="px-4 py-2 font-medium">Vendedor</th>
                  <th className="px-4 py-2 text-right font-medium">Cantidad</th>
                  <th className="px-4 py-2 text-right font-medium">Ingresos</th>
                </tr>
              </thead>
              <tbody>
                {data.rows.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-4 py-8 text-center text-[#6B7280]"
                    >
                      Sin ventas con los filtros seleccionados.
                    </td>
                  </tr>
                ) : (
                  data.rows.map((r, idx) => {
                    const prev = data.rows[idx - 1];
                    const firstOfProduct = !prev || prev.sku !== r.sku;
                    return (
                      <tr
                        key={`${r.sku}-${r.sellerId}`}
                        className={cn(
                          'border-t border-[#E2E8F0]/80 hover:bg-[#F4FAF6]',
                          firstOfProduct && 'border-t-2 border-[#E2E8F0]',
                        )}
                      >
                        <td className="px-4 py-2">
                          {firstOfProduct ? (
                            <span>
                              <span className="font-medium">
                                {r.productName}
                              </span>{' '}
                              <span className="font-mono text-xs text-[#6B7280]">
                                {r.sku}
                              </span>
                            </span>
                          ) : null}
                        </td>
                        <td className="px-4 py-2 text-right tabular-nums">
                          {r.isTop ? (
                            <span className="inline-flex items-center gap-1 font-semibold text-amber-600">
                              <Crown className="h-3.5 w-3.5" />
                              {r.position}
                            </span>
                          ) : (
                            <span className="text-[#6B7280]">
                              {r.position}
                            </span>
                          )}
                        </td>
                        <td
                          className={cn(
                            'px-4 py-2',
                            r.isTop && 'font-medium',
                          )}
                        >
                          {r.sellerName}
                        </td>
                        <td className="px-4 py-2 text-right tabular-nums">
                          {num(r.quantity)}
                          {r.unitOfMeasure ? (
                            <span className="ml-1 text-xs text-[#6B7280]">
                              {r.unitOfMeasure}
                            </span>
                          ) : null}
                        </td>
                        <td className="px-4 py-2 text-right font-medium tabular-nums">
                          {formatCurrency(r.revenue)}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </ResponsiveTable>
        </div>
      )}
    </>
  );
}

/** Tarjeta pequeña de resumen (KPI) usada en las vistas previas. */
function SummaryTile({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone?: 'ok' | 'warn';
}) {
  return (
    <div
      className="rounded-2xl bg-white p-3.5"
      style={{
        border: `1px solid ${tone === 'ok' ? '#86EFAC' : tone === 'warn' ? '#FCD34D' : BRAND.border}`,
      }}
    >
      <p className="text-[11px] font-bold uppercase tracking-wide" style={{ color: BRAND.textSoft }}>
        {label}
      </p>
      <p
        className={cn(
          'mt-0.5 truncate text-lg font-extrabold tracking-[-0.3px] tabular-nums',
          tone === 'ok' && 'text-emerald-600',
          tone === 'warn' && 'text-amber-600',
        )}
      >
        {value}
      </p>
    </div>
  );
}

function ReportBarChart({
  title,
  rows,
  format = 'money',
}: {
  title: string;
  rows: { label: string; value: number }[];
  format?: 'money' | 'number';
}) {
  const top = [...rows]
    .filter((row) => Number.isFinite(row.value) && row.value > 0)
    .sort((a, b) => b.value - a.value)
    .slice(0, 7);
  const max = Math.max(...top.map((row) => row.value), 1);

  return (
    <section
      className="rounded-2xl bg-white p-4 sm:p-5"
      style={{ border: `1px solid ${BRAND.border}` }}
      aria-label={title}
    >
      <h3 className="mb-4 text-sm font-extrabold" style={{ color: BRAND.text }}>
        {title}
      </h3>
      {top.length === 0 ? (
        <p className="py-4 text-center text-sm" style={{ color: BRAND.textSoft }}>
          Sin datos para graficar.
        </p>
      ) : (
        <div className="space-y-3">
          {top.map((row) => (
            <div key={row.label} className="grid grid-cols-[minmax(90px,1fr)_2fr_auto] items-center gap-3">
              <span className="truncate text-xs font-semibold" style={{ color: BRAND.textMuted }} title={row.label}>
                {row.label}
              </span>
              <span className="h-2.5 overflow-hidden rounded-full" style={{ backgroundColor: BRAND.field }}>
                <span
                  className="block h-full rounded-full"
                  style={{
                    width: `${Math.max(3, (row.value / max) * 100)}%`,
                    background: `linear-gradient(90deg, ${BRAND.primaryDark}, ${BRAND.primary})`,
                  }}
                />
              </span>
              <span className="min-w-[82px] text-right text-xs font-extrabold tabular-nums" style={{ color: BRAND.text }}>
                {format === 'money' ? formatCurrency(row.value) : num(row.value)}
              </span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

function combineReportChartRows(
  rows: { label: string; value: number }[],
): { label: string; value: number }[] {
  const totals = new Map<string, number>();
  for (const row of rows) {
    totals.set(row.label, (totals.get(row.label) ?? 0) + row.value);
  }
  return [...totals].map(([label, value]) => ({ label, value }));
}

/* ------------------------------------------------------------------ */
/* Ventas por vendedor (mensual)                                       */
/* ------------------------------------------------------------------ */

/** Mes actual en formato YYYY-MM (hora local). */
function currentMonthStr(): string {
  return todayStr().slice(0, 7);
}

/** Formatea un porcentaje o "—" si es nulo. */
function pctText(value: number | null): string {
  if (value == null) return '—';
  return `${value.toFixed(2)}%`;
}

function SellerSalesReportBody() {
  const [companyId, setCompanyId] = useState(COMPANIES[0].id);
  const [monthStr, setMonthStr] = useState(currentMonthStr());

  const [applied, setApplied] = useState<{
    companyId: string;
    month: number;
    year: number;
  } | null>(null);
  const [showPreview, setShowPreview] = useState(false);
  const [exporting, setExporting] = useState<null | 'pdf' | 'excel'>(null);
  const [error, setError] = useState('');

  const query = useSellerSalesReport(
    applied?.companyId,
    applied?.month,
    applied?.year,
    !!applied,
  );

  function parseMonth(): { month: number; year: number } {
    const [y, m] = monthStr.split('-').map(Number);
    return { month: m || 1, year: y || new Date().getFullYear() };
  }

  function handleToggle() {
    if (showPreview) {
      setShowPreview(false);
      return;
    }
    setError('');
    const { month, year } = parseMonth();
    setApplied({ companyId, month, year });
    setShowPreview(true);
  }

  async function handleExport(kind: 'pdf' | 'excel') {
    setExporting(kind);
    setError('');
    try {
      const { month, year } = parseMonth();
      if (kind === 'pdf') {
        await downloadSellerSalesReport(companyId, month, year);
      } else {
        await downloadSellerSalesExcel(companyId, month, year);
      }
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setExporting(null);
    }
  }

  const data = query.data;

  return (
    <>
      <p className="flex items-start gap-2 rounded-2xl border border-[#1E9B50]/20 bg-[#1E9B50]/[0.06] p-3 text-sm text-[#166534]">
        <BarChart3 className="mt-0.5 h-4 w-4 shrink-0" />
        <span>
          Por cada vendedor: <strong>presupuesto vs. ventas y kilos</strong>,
          cumplimiento y valor promedio por kilo del mes anterior y del actual.
          La venta esperada es el presupuesto en pesos prorrateado a la fecha.
        </span>
      </p>

      <section className="rounded-2xl border border-[#E2E8F0] bg-white p-3 sm:p-4">
        <div className="flex flex-wrap items-end gap-3">
      {/* Compañía */}
      <div className="min-w-[280px] flex-1 space-y-1.5">
        <label className="text-[12px] font-bold text-[#4B5563]">Compañía</label>
        <div className="flex flex-wrap gap-2">
          {COMPANIES.map((c) => (
            <button
              key={c.id}
              onClick={() => setCompanyId(c.id)}
              className={cn(
                'flex h-9 items-center gap-1.5 rounded-full border px-4 text-[13px] font-bold transition-colors',
                companyId === c.id
                  ? 'border-[#1E9B50] bg-[#1E9B50] text-white'
                  : 'border-[#E2E8F0] bg-white text-[#4B5563] hover:bg-[#F4FAF6]',
              )}
            >
              <Building2 className="h-4 w-4" />
              {c.name}
              <span className="text-xs opacity-70">#{c.id}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Mes */}
      <div className="w-full space-y-1.5 sm:w-[200px]">
        <label className="text-[12px] font-bold text-[#4B5563]">Mes</label>
        <div className="relative">
          <Calendar className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#1E9B50]" />
          <input
            type="month"
            value={monthStr}
            max={currentMonthStr()}
            onChange={(e) => setMonthStr(e.target.value || currentMonthStr())}
            className={DATE_INPUT}
            style={FIELD_STYLE}
          />
        </div>
      </div>

      {error && (
        <p className="basis-full rounded-xl bg-red-50 px-3 py-2 text-sm font-semibold text-red-700">
          <AlertCircle className="h-4 w-4" />
          {error}
        </p>
      )}

      {/* Acciones */}
      <div className="ml-auto flex flex-wrap items-center gap-2">
        <BrandButton className="h-10" onClick={handleToggle} disabled={query.isFetching}>
          {query.isFetching ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : showPreview ? (
            <EyeOff className="h-4 w-4" />
          ) : (
            <Search className="h-4 w-4" />
          )}
          {showPreview ? 'Ocultar' : 'Consultar'}
        </BrandButton>
        <BrandButton
          className="h-10"
          variant="outline"
          onClick={() => handleExport('pdf')}
          disabled={exporting !== null}
        >
          <Download
            className={cn('h-4 w-4', exporting === 'pdf' && 'animate-pulse')}
          />
          Exportar PDF
        </BrandButton>
        <BrandButton
          className="h-10"
          variant="outline"
          onClick={() => handleExport('excel')}
          disabled={exporting !== null}
        >
          <FileSpreadsheet
            className={cn('h-4 w-4', exporting === 'excel' && 'animate-pulse')}
          />
          Exportar Excel
        </BrandButton>
      </div>
        </div>
      </section>

      {showPreview && data && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <SummaryTile
              label="Kilos vendidos"
              value={num(data.totals.kilosSold)}
            />
            <SummaryTile label="Facturas" value={num(data.totals.invoices)} />
            <SummaryTile label="Notas crédito" value={num(data.totals.creditNotes)} />
            <SummaryTile label="Cortes · kg" value={num(data.totals.cutsKilos)} />
            <SummaryTile label="Canales · kg" value={num(data.totals.channelsKilos)} />
            <SummaryTile
              label="Venta acumulada"
              value={formatCurrency(data.totals.revenue)}
              tone="ok"
            />
            <SummaryTile
              label="% Cump. pesos"
              value={pctText(data.totals.revenuePct)}
            />
            <SummaryTile
              label="% Ideal a la fecha"
              value={`${data.idealPct.toFixed(2)}%`}
            />
          </div>
          <ReportBarChart
            title="Venta por grupo"
            rows={data.groups.map((group) => ({ label: group.group, value: group.revenue }))}
          />

          <ResponsiveTable className="rounded-2xl border border-[#E2E8F0] bg-white">
            <table className="w-full text-sm">
              <thead className="bg-[#F4FAF6] text-left text-[11px] font-extrabold uppercase text-[#15803D]">
                <tr>
                  <th className="px-3 py-2">Grupo</th>
                  <th className="px-3 py-2 text-right">Vend.</th>
                  <th className="px-3 py-2 text-right">Fact.</th>
                  <th className="px-3 py-2 text-right">NC</th>
                  <th className="px-3 py-2 text-right">Ppto kg</th>
                  <th className="px-3 py-2 text-right">Cortes kg</th>
                  <th className="px-3 py-2 text-right">Canales kg</th>
                  <th className="px-3 py-2 text-right">Subprod. kg</th>
                  <th className="px-3 py-2 text-right">Total kg</th>
                  <th className="px-3 py-2 text-right">Cortes $</th>
                  <th className="px-3 py-2 text-right">Canales $</th>
                  <th className="px-3 py-2 text-right">Subprod. $</th>
                  <th className="px-3 py-2 text-right">Total $</th>
                </tr>
              </thead>
              <tbody>
                {data.groups.map((group) => (
                  <tr key={group.group} className="border-t border-[#E2E8F0] font-bold">
                    <td className="px-3 py-2">{group.group}</td>
                    <td className="px-3 py-2 text-right">{num(group.sellers)}</td>
                    <td className="px-3 py-2 text-right">{num(group.invoices)}</td>
                    <td className="px-3 py-2 text-right">{num(group.creditNotes)}</td>
                    <td className="px-3 py-2 text-right">{num(group.budgetKilos)}</td>
                    <td className="px-3 py-2 text-right">{num(group.cutsKilos)}</td>
                    <td className="px-3 py-2 text-right">{num(group.channelsKilos)}</td>
                    <td className="px-3 py-2 text-right">{num(group.subproductsKilos)}</td>
                    <td className="px-3 py-2 text-right">{num(group.kilosSold)}</td>
                    <td className="px-3 py-2 text-right">{formatCurrency(group.cutsRevenue)}</td>
                    <td className="px-3 py-2 text-right">{formatCurrency(group.channelsRevenue)}</td>
                    <td className="px-3 py-2 text-right">{formatCurrency(group.subproductsRevenue)}</td>
                    <td className="px-3 py-2 text-right">{formatCurrency(group.revenue)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </ResponsiveTable>

          <ResponsiveTable className="rounded-2xl border border-[#E2E8F0] bg-white">
            <table className="w-full text-sm">
              <thead className="bg-[#F4FAF6] text-left text-[11px] font-extrabold uppercase tracking-wider text-[#15803D]">
                <tr>
                  <th className="px-3 py-2 text-left font-medium">Grupo</th>
                  <th className="px-3 py-2 font-medium">Vendedor</th>
                  <th className="px-3 py-2 text-right font-medium">Fact.</th>
                  <th className="px-3 py-2 text-right font-medium">NC</th>
                  <th className="px-3 py-2 text-right font-medium">
                    V. Kilo {data.prevMonthLabel}
                  </th>
                  <th className="px-3 py-2 text-right font-medium">Ppto Kilo</th>
                  <th className="px-3 py-2 text-right font-medium">Cortes kg</th>
                  <th className="px-3 py-2 text-right font-medium">Canales kg</th>
                  <th className="px-3 py-2 text-right font-medium">Subprod. kg</th>
                  <th className="px-3 py-2 text-right font-medium">
                    Kilos vend.
                  </th>
                  <th className="px-3 py-2 text-right font-medium">% Cump.</th>
                  <th className="px-3 py-2 text-right font-medium">Cortes $</th>
                  <th className="px-3 py-2 text-right font-medium">Canales $</th>
                  <th className="px-3 py-2 text-right font-medium">Subprod. $</th>
                  <th className="px-3 py-2 text-right font-medium">
                    Venta acum.
                  </th>
                  <th className="px-3 py-2 text-right font-medium">
                    Venta esp.
                  </th>
                  <th className="px-3 py-2 text-right font-medium">% Cump.</th>
                  <th className="px-3 py-2 text-right font-medium">
                    V. Kilo mes
                  </th>
                </tr>
              </thead>
              <tbody>
                {data.rows.length === 0 ? (
                  <tr>
                    <td
                      colSpan={18}
                      className="px-3 py-8 text-center text-[#6B7280]"
                    >
                      No hay vendedores con datos para este mes.
                    </td>
                  </tr>
                ) : (
                  data.rows.map((r) => (
                    <tr key={r.sellerCode + r.name} className="border-t border-[#E2E8F0]">
                      <td className="px-3 py-2 font-semibold">{r.group}</td>
                      <td className="px-3 py-2">{r.name}</td>
                      <td className="px-3 py-2 text-right tabular-nums">{num(r.invoices)}</td>
                      <td className="px-3 py-2 text-right tabular-nums">{num(r.creditNotes)}</td>
                      <td className="px-3 py-2 text-right tabular-nums">
                        {formatCurrency(r.avgKiloPrev)}
                      </td>
                      <td className="px-3 py-2 text-right tabular-nums">
                        {num(r.budgetKilos)}
                      </td>
                      <td className="px-3 py-2 text-right tabular-nums">{num(r.cutsKilos)}</td>
                      <td className="px-3 py-2 text-right tabular-nums">{num(r.channelsKilos)}</td>
                      <td className="px-3 py-2 text-right tabular-nums">{num(r.subproductsKilos)}</td>
                      <td className="px-3 py-2 text-right tabular-nums">
                        {num(r.kilosSold)}
                      </td>
                      <td className="px-3 py-2 text-right tabular-nums">
                        {pctText(r.kilosPct)}
                      </td>
                      <td className="px-3 py-2 text-right tabular-nums">{formatCurrency(r.cutsRevenue)}</td>
                      <td className="px-3 py-2 text-right tabular-nums">{formatCurrency(r.channelsRevenue)}</td>
                      <td className="px-3 py-2 text-right tabular-nums">{formatCurrency(r.subproductsRevenue)}</td>
                      <td className="px-3 py-2 text-right tabular-nums">
                        {formatCurrency(r.revenue)}
                      </td>
                      <td className="px-3 py-2 text-right tabular-nums">
                        {formatCurrency(r.expectedRevenue)}
                      </td>
                      <td className="px-3 py-2 text-right tabular-nums">
                        {pctText(r.revenuePct)}
                      </td>
                      <td className="px-3 py-2 text-right tabular-nums">
                        {formatCurrency(r.avgKiloCur)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
              {data.rows.length > 0 && (
                <tfoot>
                  <tr className="border-t-2 border-[#E2E8F0] bg-[#F4FAF6] font-semibold">
                    <td className="px-3 py-2">TOTAL</td>
                    <td />
                    <td className="px-3 py-2 text-right tabular-nums">{num(data.totals.invoices)}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{num(data.totals.creditNotes)}</td>
                    <td className="px-3 py-2 text-right tabular-nums">
                      {formatCurrency(data.totals.avgKiloPrev)}
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums">
                      {num(data.totals.budgetKilos)}
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums">{num(data.totals.cutsKilos)}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{num(data.totals.channelsKilos)}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{num(data.totals.subproductsKilos)}</td>
                    <td className="px-3 py-2 text-right tabular-nums">
                      {num(data.totals.kilosSold)}
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums">
                      {pctText(data.totals.kilosPct)}
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums">{formatCurrency(data.totals.cutsRevenue)}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{formatCurrency(data.totals.channelsRevenue)}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{formatCurrency(data.totals.subproductsRevenue)}</td>
                    <td className="px-3 py-2 text-right tabular-nums">
                      {formatCurrency(data.totals.revenue)}
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums">
                      {formatCurrency(data.totals.expectedRevenue)}
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums">
                      {pctText(data.totals.revenuePct)}
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums">
                      {formatCurrency(data.totals.avgKiloCur)}
                    </td>
                  </tr>
                </tfoot>
              )}
            </table>
          </ResponsiveTable>
        </div>
      )}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Ventas acumuladas por vendedor por producto (ERP, mensual)          */
/* ------------------------------------------------------------------ */

function VendorProductSalesReportBody() {
  const [monthStr, setMonthStr] = useState(currentMonthStr());
  // Día opcional (YYYY-MM-DD). Si está vacío se muestra el mes completo.
  const [dayStr, setDayStr] = useState('');
  const [applied, setApplied] = useState<{
    periodo: string;
    fecha?: string;
  } | null>(null);
  const [showPreview, setShowPreview] = useState(false);
  const [exporting, setExporting] = useState<null | 'pdf' | 'excel'>(null);
  const [error, setError] = useState('');
  const [expanded, setExpanded] = useState<Set<string>>(new Set());

  // Si hay día, el período se deriva de ese día; si no, del selector de mes.
  const periodo = dayStr
    ? dayStr.slice(0, 4) + dayStr.slice(5, 7)
    : monthStr.replace('-', '');
  const fecha = dayStr || undefined;
  const query = useVendorProductSalesReport(
    applied?.periodo,
    applied?.fecha,
    !!applied,
  );

  function handleToggle() {
    if (showPreview) {
      setShowPreview(false);
      return;
    }
    setError('');
    setApplied({ periodo, fecha });
    setShowPreview(true);
  }

  async function handleExport(kind: 'pdf' | 'excel') {
    setExporting(kind);
    setError('');
    try {
      if (kind === 'pdf') {
        await downloadVendorProductSalesReport(periodo, fecha);
      } else {
        await downloadVendorProductSalesExcel(periodo, fecha);
      }
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setExporting(null);
    }
  }

  function toggleSeller(nit: string) {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(nit)) next.delete(nit);
      else next.add(nit);
      return next;
    });
  }

  const data = query.data;

  return (
    <>
      <p className="flex items-start gap-2 rounded-2xl border border-[#1E9B50]/20 bg-[#1E9B50]/[0.06] p-3 text-sm text-[#166534]">
        <UserSearch className="mt-0.5 h-4 w-4 shrink-0" />
        <span>
          Ventas del mes tomadas del ERP (cortes, subproductos y canales).
          Por cada vendedor se muestra el <strong>desglose de productos</strong>{' '}
          con cantidad y <strong>venta neta</strong>, más los totales.
        </span>
      </p>

      <section className="rounded-2xl border border-[#E2E8F0] bg-white p-3 sm:p-4">
        <div className="flex flex-wrap items-end gap-3">
        {/* Mes y día */}
        <div className="w-full space-y-1.5 sm:w-[190px]">
          <label className="text-[12px] font-bold text-[#4B5563]">Mes (período)</label>
          <div className="relative">
            <Calendar className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#1E9B50]" />
            <input
              type="month"
              value={monthStr}
              max={currentMonthStr()}
              disabled={!!dayStr}
              onChange={(e) => setMonthStr(e.target.value || currentMonthStr())}
              className={DATE_INPUT}
            style={FIELD_STYLE}
            />
          </div>
        </div>
        <div className="w-full space-y-1.5 sm:w-[190px]">
          <label className="text-[12px] font-bold text-[#4B5563]">Día (opcional)</label>
          <div className="relative">
            <Calendar className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#1E9B50]" />
            <input
              type="date"
              value={dayStr}
              max={todayStr()}
              onChange={(e) => setDayStr(e.target.value)}
              className={DATE_INPUT}
            style={FIELD_STYLE}
            />
          </div>
        </div>
        {dayStr && (
          <BrandButton variant="outline" className="h-10" onClick={() => setDayStr('')}>
            <X className="h-4 w-4" />
            Mes completo
          </BrandButton>
        )}

      {error && (
        <p className="basis-full rounded-xl bg-red-50 px-3 py-2 text-sm font-semibold text-red-700">
          <AlertCircle className="mr-2 inline h-4 w-4" />
          {error}
        </p>
      )}

      <div className="ml-auto flex flex-wrap items-center gap-2">
        <BrandButton className="h-10" onClick={handleToggle} disabled={query.isFetching}>
          {query.isFetching ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : showPreview ? (
            <EyeOff className="h-4 w-4" />
          ) : (
            <Search className="h-4 w-4" />
          )}
          {showPreview ? 'Ocultar' : 'Consultar'}
        </BrandButton>
        <BrandButton
          className="h-10"
          variant="outline"
          onClick={() => handleExport('pdf')}
          disabled={exporting !== null}
        >
          <Download
            className={cn('h-4 w-4', exporting === 'pdf' && 'animate-pulse')}
          />
          Exportar PDF
        </BrandButton>
        <BrandButton
          className="h-10"
          variant="outline"
          onClick={() => handleExport('excel')}
          disabled={exporting !== null}
        >
          <FileSpreadsheet
            className={cn('h-4 w-4', exporting === 'excel' && 'animate-pulse')}
          />
          Exportar Excel
        </BrandButton>
      </div>
        </div>
      </section>

      {showPreview && data && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <SummaryTile label="Vendedores" value={num(data.sellers.length)} />
            <SummaryTile
              label="Cantidad total"
              value={num(data.grandTotalQuantity)}
            />
            <SummaryTile
              label="Venta acumulada"
              value={formatCurrency(data.grandTotalNet)}
              tone="ok"
            />
          </div>
          <ReportBarChart
            title="Venta neta por vendedor"
            rows={data.sellers.map((seller) => ({ label: seller.name, value: seller.totalNet }))}
          />

          {data.sellers.length === 0 ? (
            <p className="rounded-lg border border-[#E2E8F0] px-3 py-8 text-center text-[#6B7280]">
              No hay ventas registradas para este período.
            </p>
          ) : (
            <div className="space-y-2">
              {data.sellers.map((seller) => {
                const isOpen = expanded.has(seller.nit);
                return (
                  <div
                    key={seller.nit}
                    className="overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white"
                  >
                    <button
                      onClick={() => toggleSeller(seller.nit)}
                      className="flex w-full items-center gap-3 bg-[#F4FAF6] px-3 py-2 text-left transition-colors hover:bg-[#EEF2F7]/60"
                    >
                      <ChevronRight
                        className={cn(
                          'h-4 w-4 shrink-0 text-[#6B7280] transition-transform',
                          isOpen && 'rotate-90',
                        )}
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-medium">
                          {seller.name}
                        </span>
                        <span className="block text-xs text-[#6B7280]">
                          NIT {seller.nit} · {seller.products.length} productos ·{' '}
                          {num(seller.totalQuantity)} und
                        </span>
                      </span>
                      <span className="shrink-0 font-semibold tabular-nums">
                        {formatCurrency(seller.totalNet)}
                      </span>
                    </button>

                    {isOpen && (
                      <ResponsiveTable>
                        <table className="w-full text-sm">
                          <thead className="bg-[#EEF2F7]/20 text-left text-xs uppercase tracking-wide text-[#6B7280]">
                            <tr>
                              <th className="px-3 py-2 font-medium">Ref.</th>
                              <th className="px-3 py-2 font-medium">Producto</th>
                              <th className="px-3 py-2 text-right font-medium">
                                Cantidad
                              </th>
                              <th className="px-3 py-2 text-right font-medium">
                                Venta neta
                              </th>
                            </tr>
                          </thead>
                          <tbody>
                            {seller.products.map((p) => (
                              <tr
                                key={p.referencia}
                                className="border-t border-[#E2E8F0]"
                              >
                                <td className="px-3 py-2 text-[#6B7280]">
                                  {p.referencia}
                                </td>
                                <td className="px-3 py-2">{p.descripcion}</td>
                                <td className="px-3 py-2 text-right tabular-nums">
                                  {num(p.quantity)}
                                </td>
                                <td className="px-3 py-2 text-right tabular-nums">
                                  {formatCurrency(p.net)}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </ResponsiveTable>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </>
  );
}
