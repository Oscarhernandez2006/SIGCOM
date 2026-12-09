import {
  contentBottom,
  createPdfDocument,
} from '../../common/pdf-letterhead';

export const CALL_CENTER_SELLER_CODES = ['018', '033', '017'] as const;
export const SELLER_SALES_GROUPS: Record<string, string> = {
  '018': 'CALL CENTER',
  '033': 'CALL CENTER',
  '017': 'CALL CENTER',
  '004': 'TAT',
  '007': 'TAT',
  '006': 'TAT',
  '008': 'TAT',
  '010': 'TAT',
  '023': 'TAT',
  '015': 'TAT',
  '019': 'SUPERMAYORISTA',
  '003': 'SUPERMAYORISTA',
  '026': 'SUPERMAYORISTA',
  '014': 'SUPERMAYORISTA',
  '002': 'SUPERMAYORISTA',
  '035': 'JUAN SIERRA (APARTE)',
};

/** Una fila (un vendedor) del reporte de ventas por vendedor. */
export interface SellerSalesRow {
  /** Nombre del vendedor. */
  name: string;
  /** Grupo comercial definido para el informe gerencial. */
  group: string;
  /** Código de vendedor en Siesa. */
  sellerCode: string;
  invoices: number;
  creditNotes: number;
  /** Valor promedio por kilo del mes ANTERIOR (venta / kilos). */
  avgKiloPrev: number;
  /** Presupuesto de kilos del mes. */
  budgetKilos: number;
  /** Kilos vendidos del mes (a la fecha). */
  kilosSold: number;
  /** % de cumplimiento de kilos (kilos vendidos / ppto kilos). */
  kilosPct: number | null;
  /** Venta acumulada del mes (pesos, a la fecha). */
  revenue: number;
  cutsRevenue: number;
  cutsKilos: number;
  channelsRevenue: number;
  channelsKilos: number;
  subproductsRevenue: number;
  subproductsKilos: number;
  /** Venta esperada del mes (ppto en pesos prorrateado a la fecha). */
  expectedRevenue: number;
  /** % de cumplimiento en pesos (venta acumulada / venta esperada). */
  revenuePct: number | null;
  /** Valor promedio por kilo del mes ACTUAL (venta / kilos). */
  avgKiloCur: number;
}

/** Totales de una fila del reporte. */
export interface SellerSalesTotals {
  invoices: number;
  creditNotes: number;
  budgetKilos: number;
  kilosSold: number;
  cutsRevenue: number;
  cutsKilos: number;
  channelsRevenue: number;
  channelsKilos: number;
  subproductsRevenue: number;
  subproductsKilos: number;
  kilosPct: number | null;
  revenue: number;
  expectedRevenue: number;
  revenuePct: number | null;
  avgKiloPrev: number;
  avgKiloCur: number;
}

export interface SellerSalesGroup {
  group: string;
  sellers: number;
  invoices: number;
  creditNotes: number;
  budgetKilos: number;
  kilosSold: number;
  cutsKilos: number;
  channelsKilos: number;
  subproductsKilos: number;
  cutsRevenue: number;
  channelsRevenue: number;
  subproductsRevenue: number;
  revenue: number;
  expectedRevenue: number;
}

/** Datos consolidados del reporte de ventas por vendedor. */
export interface SellerSalesReportData {
  month: number;
  year: number;
  monthLabel: string;
  prevMonthLabel: string;
  companyId: string;
  companyName: string;
  /** Fecha de corte (YYYY-MM-DD). */
  asOfDate: string;
  /** % ideal a la fecha (días transcurridos / días del mes). */
  idealPct: number;
  rows: SellerSalesRow[];
  groups: SellerSalesGroup[];
  totals: SellerSalesTotals;
}

function num(value: number | string): string {
  const n = Number(value) || 0;
  return new Intl.NumberFormat('es-CO', { maximumFractionDigits: 3 }).format(n);
}

function money(value: number | string): string {
  const n = Number(value) || 0;
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(n);
}

function pct(value: number | null): string {
  if (value == null) return '—';
  return `${(Number(value) || 0).toFixed(2)}%`;
}

/**
 * Genera el PDF del reporte de ventas por vendedor (horizontal): por cada
 * vendedor muestra el valor promedio por kilo del mes anterior y del actual, el
 * presupuesto y los kilos vendidos con su cumplimiento, y la venta acumulada
 * frente a la esperada con su cumplimiento. Cierra con una fila de totales.
 */
export function buildSellerSalesReportPdf(
  data: SellerSalesReportData,
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = createPdfDocument(data.companyId, {
      size: 'A4',
      layout: 'landscape',
      margin: 36,
    });
    const top = doc.page.margins.top;
    const chunks: Buffer[] = [];
    doc.on('data', (c: Buffer) => chunks.push(c));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    // Columnas (x, ancho). Página horizontal A4 ≈ 770pt útiles.
    const cols = [
      { key: 'group', label: 'Grupo', x: 36, w: 74, align: 'left' as const },
      { key: 'name', label: 'Vendedor', x: 110, w: 96, align: 'left' as const },
      { key: 'invoices', label: 'Fact.', x: 206, w: 32, align: 'right' as const },
      { key: 'creditNotes', label: 'NC', x: 238, w: 28, align: 'right' as const },
      { key: 'avgPrev', label: 'Kilo ant.', x: 266, w: 54, align: 'right' as const },
      { key: 'ppto', label: 'Ppto kg', x: 320, w: 48, align: 'right' as const },
      { key: 'kilos', label: 'Kg vend.', x: 368, w: 54, align: 'right' as const },
      { key: 'kpct', label: '% Kg', x: 422, w: 40, align: 'right' as const },
      { key: 'acum', label: 'Venta', x: 462, w: 76, align: 'right' as const },
      { key: 'esp', label: 'Venta esp.', x: 538, w: 74, align: 'right' as const },
      { key: 'rpct', label: '% $', x: 612, w: 40, align: 'right' as const },
      { key: 'avgCur', label: 'Kilo mes', x: 652, w: 58, align: 'right' as const },
    ];
    const right = 806;

    const header = (top: number) => {
      doc.fontSize(8).font('Helvetica-Bold').fillColor('#000');
      for (const c of cols) {
        doc.text(c.label, c.x, top, { width: c.w, align: c.align });
      }
      doc
        .strokeColor('#bbb')
        .moveTo(36, top + 12)
        .lineTo(right, top + 12)
        .stroke();
    };

    // Título.
    doc
      .fontSize(16)
      .font('Helvetica-Bold')
      .fillColor('#000')
      .text('Ventas por vendedor', 36, top);
    doc
      .fontSize(10)
      .font('Helvetica')
      .fillColor('#444')
      .text(
        `${data.companyName}  ·  ${data.monthLabel}  ·  Corte: ${data.asOfDate}  ·  % ideal: ${data.idealPct.toFixed(2)}%`,
        36,
        top + 22,
      );

    let y = top + 48;
    header(y);
    y += 18;

    const rowText = (
      values: Record<string, string>,
      bold = false,
    ) => {
      doc
        .fontSize(8)
        .font(bold ? 'Helvetica-Bold' : 'Helvetica')
        .fillColor('#000');
      for (const c of cols) {
        doc.text(values[c.key] ?? '', c.x, y, { width: c.w, align: c.align });
      }
      y += 15;
    };

    for (const r of data.rows) {
      if (y > contentBottom(doc) - 19) {
        doc.addPage();
        y = doc.page.margins.top + 4;
        header(y);
        y += 18;
      }
      rowText({
        group: r.group,
        name: r.name,
        invoices: num(r.invoices),
        creditNotes: num(r.creditNotes),
        avgPrev: money(r.avgKiloPrev),
        ppto: num(r.budgetKilos),
        kilos: num(r.kilosSold),
        kpct: pct(r.kilosPct),
        acum: money(r.revenue),
        esp: money(r.expectedRevenue),
        rpct: pct(r.revenuePct),
        avgCur: money(r.avgKiloCur),
      });
    }

    // Total.
    doc
      .strokeColor('#000')
      .moveTo(36, y)
      .lineTo(right, y)
      .stroke();
    y += 4;
    rowText(
      {
        group: 'TOTAL',
        name: 'TOTAL',
        invoices: num(data.totals.invoices),
        creditNotes: num(data.totals.creditNotes),
        avgPrev: money(data.totals.avgKiloPrev),
        ppto: num(data.totals.budgetKilos),
        kilos: num(data.totals.kilosSold),
        kpct: pct(data.totals.kilosPct),
        acum: money(data.totals.revenue),
        esp: money(data.totals.expectedRevenue),
        rpct: pct(data.totals.revenuePct),
        avgCur: money(data.totals.avgKiloCur),
      },
      true,
    );

    doc.addPage();
    doc
      .fontSize(15)
      .font('Helvetica-Bold')
      .fillColor('#000')
      .text('Resumen por grupo', 36, doc.page.margins.top);
    const groupCols = [
      { key: 'group', label: 'Grupo', x: 36, w: 105, align: 'left' as const },
      { key: 'sellers', label: 'Vend.', x: 141, w: 42, align: 'right' as const },
      { key: 'invoices', label: 'Fact.', x: 183, w: 48, align: 'right' as const },
      { key: 'creditNotes', label: 'NC', x: 231, w: 40, align: 'right' as const },
      { key: 'budgetKilos', label: 'Ppto kg', x: 271, w: 66, align: 'right' as const },
      { key: 'kilosSold', label: 'Kilos', x: 337, w: 70, align: 'right' as const },
      { key: 'cutsKilos', label: 'Cortes kg', x: 407, w: 70, align: 'right' as const },
      { key: 'channelsKilos', label: 'Canales kg', x: 477, w: 75, align: 'right' as const },
      { key: 'subproductsKilos', label: 'Subprod. kg', x: 552, w: 78, align: 'right' as const },
      { key: 'revenue', label: 'Venta total', x: 630, w: 170, align: 'right' as const },
    ];
    let groupY = doc.page.margins.top + 20;
    doc.fontSize(8).font('Helvetica-Bold').fillColor('#000');
    for (const column of groupCols) {
      doc.text(column.label, column.x, groupY, {
        width: column.w,
        align: column.align,
      });
    }
    doc.strokeColor('#bbb').moveTo(36, groupY + 12).lineTo(800, groupY + 12).stroke();
    groupY += 18;
    for (const group of data.groups) {
      doc.fontSize(8).font('Helvetica-Bold').fillColor('#000');
      const values: Record<string, string> = {
        group: group.group,
        sellers: num(group.sellers),
        invoices: num(group.invoices),
        creditNotes: num(group.creditNotes),
        budgetKilos: num(group.budgetKilos),
        kilosSold: num(group.kilosSold),
        cutsKilos: num(group.cutsKilos),
        channelsKilos: num(group.channelsKilos),
        subproductsKilos: num(group.subproductsKilos),
        revenue: money(group.revenue),
      };
      for (const column of groupCols) {
        doc.text(values[column.key], column.x, groupY, {
          width: column.w,
          align: column.align,
        });
      }
      groupY += 15;
    }
    doc
      .fontSize(12)
      .font('Helvetica-Bold')
      .fillColor('#000')
      .text('Desglose por tipo comercial', 36, groupY + 12);
    const categoryCols = [
      { key: 'group', label: 'Grupo', x: 36, w: 78, align: 'left' as const },
      { key: 'name', label: 'Vendedor', x: 114, w: 118, align: 'left' as const },
      { key: 'cutsKilos', label: 'Cortes kg', x: 232, w: 58, align: 'right' as const },
      { key: 'cutsRevenue', label: 'Cortes $', x: 290, w: 78, align: 'right' as const },
      { key: 'channelsKilos', label: 'Canales kg', x: 368, w: 62, align: 'right' as const },
      { key: 'channelsRevenue', label: 'Canales $', x: 430, w: 78, align: 'right' as const },
      { key: 'subproductsKilos', label: 'Subprod. kg', x: 508, w: 68, align: 'right' as const },
      { key: 'subproductsRevenue', label: 'Subprod. $', x: 576, w: 80, align: 'right' as const },
      { key: 'totalKilos', label: 'Total kg', x: 656, w: 62, align: 'right' as const },
      { key: 'totalRevenue', label: 'Total $', x: 718, w: 82, align: 'right' as const },
    ];
    let categoryY = groupY + 34;
    const categoryHeader = () => {
      doc.fontSize(8).font('Helvetica-Bold').fillColor('#000');
      for (const column of categoryCols) {
        doc.text(column.label, column.x, categoryY, {
          width: column.w,
          align: column.align,
        });
      }
      doc.strokeColor('#bbb').moveTo(36, categoryY + 12).lineTo(800, categoryY + 12).stroke();
      categoryY += 18;
    };
    const categoryRow = (values: Record<string, string>, bold = false) => {
      doc.fontSize(8).font(bold ? 'Helvetica-Bold' : 'Helvetica').fillColor('#000');
      for (const column of categoryCols) {
        doc.text(values[column.key] ?? '', column.x, categoryY, {
          width: column.w,
          align: column.align,
        });
      }
      categoryY += 15;
    };
    categoryHeader();
    for (const row of data.rows) {
      categoryRow({
        group: row.group,
        name: row.name,
        cutsKilos: num(row.cutsKilos),
        cutsRevenue: money(row.cutsRevenue),
        channelsKilos: num(row.channelsKilos),
        channelsRevenue: money(row.channelsRevenue),
        subproductsKilos: num(row.subproductsKilos),
        subproductsRevenue: money(row.subproductsRevenue),
        totalKilos: num(row.kilosSold),
        totalRevenue: money(row.revenue),
      });
    }
    doc.strokeColor('#000').moveTo(36, categoryY).lineTo(800, categoryY).stroke();
    categoryY += 4;
    categoryRow({
      group: 'TOTAL',
      cutsKilos: num(data.totals.cutsKilos),
      cutsRevenue: money(data.totals.cutsRevenue),
      channelsKilos: num(data.totals.channelsKilos),
      channelsRevenue: money(data.totals.channelsRevenue),
      subproductsKilos: num(data.totals.subproductsKilos),
      subproductsRevenue: money(data.totals.subproductsRevenue),
      totalKilos: num(data.totals.kilosSold),
      totalRevenue: money(data.totals.revenue),
    }, true);

    doc.end();
  });
}
