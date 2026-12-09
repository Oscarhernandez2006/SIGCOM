import * as XLSX from 'xlsx';
import ExcelJS from 'exceljs';
import { existsSync, readFileSync } from 'fs';
import { join } from 'path';
import { InventoryReportData } from './inventory-report';
import { ProductSalesReportData } from './product-sales-report';
import { SalesSummaryReportData } from './sales-summary-report';
import { SellerRankingReportData } from './seller-ranking-report';
import { SellerProductReportData } from './seller-product-report';
import { ProductSellerReportData } from './product-seller-report';
import { SellerSalesReportData } from './seller-sales-report';
import { VendorProductSalesReportData } from './vendor-product-sales-report';

const COMPANY_NAMES: Record<string, string> = {
  '3': 'AGROPECUARIA SANTACRUZ',
  '8': 'CARNES FRIAS SANTACRUZ',
  '4': 'CARNES SANTACRUZ',
  MTAT: 'MONTERIA TAT AGROPECUARIA',
};

/** Aplica un ancho de columnas razonable a una hoja. */
function setColumnWidths(ws: XLSX.WorkSheet, widths: number[]): void {
  ws['!cols'] = widths.map((wch) => ({ wch }));
}

/** Aplica identidad visual, filtro, formatos y opciones de impresión al libro. */
async function finalizeReportWorkbook(
  workbook: XLSX.WorkBook,
): Promise<Buffer> {
  const raw = XLSX.write(workbook, {
    type: 'buffer',
    bookType: 'xlsx',
  }) as Buffer;
  const styled = new ExcelJS.Workbook();
  await styled.xlsx.load(
    raw as unknown as Parameters<typeof styled.xlsx.load>[0],
  );
  styled.creator = 'SIGCOM';
  styled.subject = 'Reporte comercial';

  const logoPath = [
    join('/usr/share/nginx/html', 'sigcom-logo.png'),
    join(process.cwd(), '../frontend/public/sigcom-logo.png'),
    join(process.cwd(), 'frontend/public/sigcom-logo.png'),
  ].find((candidate) => existsSync(candidate));
  const logoId = logoPath
    ? styled.addImage({
        buffer: readFileSync(logoPath),
        extension: 'png',
      } as unknown as Parameters<typeof styled.addImage>[0])
    : undefined;

  for (const sheet of styled.worksheets) {
    const originalLastColumn = Math.max(sheet.columnCount, 1);
    const rowCount = Math.max(sheet.rowCount, 3);
    sheet.spliceColumns(
      1,
      0,
      Array.from({ length: rowCount }, () => null),
    );
    sheet.getColumn(1).width = 22;
    sheet.getColumn(1).alignment = { vertical: 'middle', horizontal: 'center' };

    const lastColumn = Math.max(originalLastColumn + 1, 2);
    for (const rowNumber of [1, 2, 3]) {
      const row = sheet.getRow(rowNumber);
      if (rowNumber === 1) row.height = 34;
      if (rowNumber === 2) row.height = 22;
      if (rowNumber === 3) row.height = 20;
      for (let column = 2; column <= lastColumn; column++) {
        const cell = row.getCell(column);
        cell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: {
            argb:
              rowNumber === 1
                ? 'FF14532D'
                : rowNumber === 2
                  ? 'FFE8F5EC'
                  : 'FFF4FAF6',
          },
        };
        cell.font = {
          name: 'Aptos',
          size: rowNumber === 1 ? 16 : rowNumber === 2 ? 11 : 10,
          bold: true,
          color: { argb: rowNumber === 1 ? 'FFFFFFFF' : 'FF14532D' },
        };
        cell.alignment = { vertical: 'middle', horizontal: 'left' };
      }
      if (lastColumn > 2 && row.getCell(2).value && rowNumber <= 3) {
        sheet.mergeCells(rowNumber, 2, rowNumber, lastColumn);
      }
    }

    if (logoId !== undefined) {
      sheet.addImage(logoId, {
        tl: { col: 0.15, row: 0.12 },
        ext: { width: 128, height: 56 },
      });
    } else {
      const logoText = sheet.getCell('A1');
      logoText.value = 'SIGCOM';
      logoText.font = {
        name: 'Aptos Display',
        size: 14,
        bold: true,
        color: { argb: 'FF15803D' },
      };
    }

    const searchEnd = Math.min(rowCount, 24);
    let headerRow = 0;
    let maxCells = 2;
    for (let index = 4; index <= searchEnd; index++) {
      const count = sheet.getRow(index).actualCellCount;
      if (count > maxCells) {
        maxCells = count;
        headerRow = index;
      }
    }

    if (headerRow > 0) {
      const header = sheet.getRow(headerRow);
      header.height = 27;
      header.eachCell((cell) => {
        cell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: 'FF15803D' },
        };
        cell.font = {
          name: 'Aptos',
          size: 10,
          bold: true,
          color: { argb: 'FFFFFFFF' },
        };
        cell.alignment = {
          vertical: 'middle',
          horizontal: 'center',
          wrapText: true,
        };
        cell.border = {
          bottom: { style: 'medium', color: { argb: 'FF14532D' } },
        };
      });

      let endRow = headerRow;
      for (
        let rowNumber = headerRow + 1;
        rowNumber <= sheet.rowCount;
        rowNumber++
      ) {
        const row = sheet.getRow(rowNumber);
        if (row.actualCellCount === 0) break;
        endRow = rowNumber;
        const firstValue = row.getCell(2).text.trim().toUpperCase();
        const isTotal = firstValue.startsWith('TOTAL');
        row.height = 20;
        row.eachCell((cell) => {
          cell.font = {
            name: 'Aptos',
            size: 10,
            bold: isTotal,
            color: { argb: 'FF1F2937' },
          };
          cell.border = {
            bottom: { style: 'hair', color: { argb: 'FFE2E8F0' } },
          };
          if (isTotal) {
            cell.fill = {
              type: 'pattern',
              pattern: 'solid',
              fgColor: { argb: 'FFE8F5EC' },
            };
          } else if (rowNumber % 2 === 0) {
            cell.fill = {
              type: 'pattern',
              pattern: 'solid',
              fgColor: { argb: 'FFF8FBF9' },
            };
          }
        });
      }

      for (let column = 2; column <= lastColumn; column++) {
        const label = header.getCell(column).text.toLowerCase();
        const format = label.includes('%')
          ? '0.00"%"'
          : /venta|ingreso|precio|costo|valor/.test(label)
            ? '"$"#,##0.00;[Red]-"$"#,##0.00'
            : /kilo|cantidad|unidades|stock|vendido|ppto|peso/.test(label)
              ? '#,##0.000'
              : /factura|nota|pedido|línea/.test(label)
                ? '#,##0'
                : undefined;
        if (format) {
          for (
            let rowNumber = headerRow + 1;
            rowNumber <= endRow;
            rowNumber++
          ) {
            sheet.getRow(rowNumber).getCell(column).numFmt = format;
          }
        }
      }

      sheet.autoFilter = {
        from: { row: headerRow, column: 2 },
        to: { row: endRow, column: lastColumn },
      };
      sheet.views = [{ state: 'frozen', ySplit: headerRow }];
    }

    sheet.pageSetup = {
      orientation: 'landscape',
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 0,
      paperSize: 9,
      margins: {
        left: 0.25,
        right: 0.25,
        top: 0.5,
        bottom: 0.5,
        header: 0.2,
        footer: 0.2,
      },
    };
  }

  return Buffer.from(await styled.xlsx.writeBuffer());
}

/** Genera el Excel del resumen de inventario por día. */
export async function buildInventoryReportExcel(
  data: InventoryReportData,
): Promise<Buffer> {
  const companyName =
    COMPANY_NAMES[data.companyId] ?? `Compañía ${data.companyId}`;

  const aoa: (string | number)[][] = [
    ['Resumen de inventario por día'],
    [companyName],
    [`Fecha: ${data.date}`],
    [],
    ['Referencia', 'Producto', 'UM', 'Vendido', 'Stock'],
  ];

  for (const r of data.rows) {
    aoa.push([r.sku, r.name, r.unitOfMeasure ?? '', r.sold, r.stock]);
  }

  aoa.push([]);
  aoa.push(['Total referencias', data.summary.totalRefs]);
  aoa.push(['Con existencias', data.summary.refsWithStock]);
  aoa.push(['Sin existencias', data.summary.refsWithoutStock]);
  aoa.push(['Total vendido', data.summary.totalSold]);
  aoa.push(['Total stock', data.summary.totalStock]);

  const ws = XLSX.utils.aoa_to_sheet(aoa);
  setColumnWidths(ws, [18, 44, 8, 12, 12]);

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Inventario');

  return finalizeReportWorkbook(wb);
}

/** Genera el Excel de productos vendidos (una hoja por compañía). */
export async function buildProductSalesReportExcel(
  data: ProductSalesReportData,
): Promise<Buffer> {
  const wb = XLSX.utils.book_new();

  for (const company of data.companies) {
    const aoa: (string | number)[][] = [
      ['Productos vendidos'],
      [company.companyName],
      [`Rango: ${data.from} a ${data.to}`],
      [],
      ['Referencia', 'Producto', 'UM', 'Cantidad', 'Ingresos'],
    ];

    for (const r of company.rows) {
      aoa.push([r.sku, r.name, r.unitOfMeasure ?? '', r.quantity, r.revenue]);
    }

    aoa.push([]);
    aoa.push(['Total productos', company.summary.totalProducts]);
    aoa.push(['Total cantidad', company.summary.totalQuantity]);
    aoa.push(['Total ingresos', company.summary.totalRevenue]);

    const ws = XLSX.utils.aoa_to_sheet(aoa);
    setColumnWidths(ws, [18, 44, 8, 12, 16]);

    // El nombre de hoja en Excel admite máx. 31 caracteres y sin algunos símbolos.
    const sheetName = `${company.companyId} ${company.companyName}`
      .replace(/[\\/?*[\]:]/g, ' ')
      .slice(0, 31);
    XLSX.utils.book_append_sheet(wb, ws, sheetName);
  }

  // Si por algún motivo no hubo compañías, agrega una hoja vacía válida.
  if (data.companies.length === 0) {
    XLSX.utils.book_append_sheet(
      wb,
      XLSX.utils.aoa_to_sheet([['Sin datos']]),
      'Vacío',
    );
  }

  return finalizeReportWorkbook(wb);
}

/** Genera el Excel del resumen de ventas por cliente o por producto. */
export async function buildSalesSummaryReportExcel(
  data: SalesSummaryReportData,
): Promise<Buffer> {
  const byCustomer = data.groupBy === 'customer';
  const title = byCustomer
    ? 'Resumen de ventas por cliente'
    : 'Resumen de ventas por producto';

  const aoa: (string | number)[][] = [
    [title],
    [data.companyName],
    [`Rango: ${data.from} a ${data.to}`],
    [],
    byCustomer
      ? ['Código', 'Cliente', 'Pedidos', 'Unidades', 'Ingresos']
      : ['Referencia', 'Producto', 'UM', 'Cantidad', 'Ingresos'],
  ];

  for (const r of data.rows) {
    if (byCustomer) {
      aoa.push([r.reference, r.name, r.orders ?? 0, r.units, r.revenue]);
    } else {
      aoa.push([
        r.reference,
        r.name,
        r.unitOfMeasure ?? '',
        r.units,
        r.revenue,
      ]);
    }
  }

  aoa.push([]);
  if (byCustomer) {
    aoa.push(['Total clientes', data.summary.totalRows]);
    aoa.push(['Total pedidos', data.summary.totalOrders]);
  } else {
    aoa.push(['Total productos', data.summary.totalRows]);
    aoa.push(['Total cantidad', data.summary.totalUnits]);
  }
  aoa.push(['Total ingresos', data.summary.totalRevenue]);

  const ws = XLSX.utils.aoa_to_sheet(aoa);
  setColumnWidths(ws, [18, 44, 12, 12, 16]);

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(
    wb,
    ws,
    byCustomer ? 'Por cliente' : 'Por producto',
  );

  return finalizeReportWorkbook(wb);
}

/** Genera el Excel del ranking de vendedores. */
export async function buildSellerRankingReportExcel(
  data: SellerRankingReportData,
): Promise<Buffer> {
  const aoa: (string | number)[][] = [
    ['Ranking de vendedores'],
    [data.companyName],
    [`Rango: ${data.from} a ${data.to}`],
    [],
    ['#', 'Vendedor', 'Cédula', 'Código', 'Pedidos', 'Unidades', 'Ingresos'],
  ];

  for (const r of data.rows) {
    aoa.push([
      r.position,
      r.name,
      r.documentId ?? '',
      r.sellerCode ?? '',
      r.orders,
      r.units,
      r.revenue,
    ]);
  }

  aoa.push([]);
  aoa.push(['Total vendedores', data.summary.totalSellers]);
  aoa.push(['Total pedidos', data.summary.totalOrders]);
  aoa.push(['Total unidades', data.summary.totalUnits]);
  aoa.push(['Total ingresos', data.summary.totalRevenue]);

  const ws = XLSX.utils.aoa_to_sheet(aoa);
  setColumnWidths(ws, [6, 36, 16, 10, 12, 12, 16]);

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Ranking');

  return finalizeReportWorkbook(wb);
}

/** Genera el Excel del reporte vendedor–producto. */
export async function buildSellerProductReportExcel(
  data: SellerProductReportData,
): Promise<Buffer> {
  const aoa: (string | number)[][] = [
    ['Ventas por vendedor y producto'],
    [data.companyName],
    [`Rango: ${data.from} a ${data.to}`],
  ];
  if (data.sellerName) aoa.push([`Vendedor: ${data.sellerName}`]);
  if (data.search) aoa.push([`Producto: ${data.search}`]);
  aoa.push([]);
  aoa.push([
    'Vendedor',
    'Cédula',
    'Código',
    'Referencia',
    'Producto',
    'UM',
    'Cantidad',
    'Ingresos',
  ]);

  for (const r of data.rows) {
    aoa.push([
      r.sellerName,
      r.documentId ?? '',
      r.sellerCode ?? '',
      r.sku,
      r.productName,
      r.unitOfMeasure ?? '',
      r.quantity,
      r.revenue,
    ]);
  }

  aoa.push([]);
  aoa.push(['Total líneas', data.summary.totalRows]);
  aoa.push(['Total unidades', data.summary.totalQuantity]);
  aoa.push(['Total ingresos', data.summary.totalRevenue]);

  const ws = XLSX.utils.aoa_to_sheet(aoa);
  setColumnWidths(ws, [32, 16, 10, 16, 40, 8, 12, 16]);

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Vendedor-Producto');

  return finalizeReportWorkbook(wb);
}

export async function buildProductSellerReportExcel(
  data: ProductSellerReportData,
): Promise<Buffer> {
  const aoa: (string | number)[][] = [
    ['Mejor vendedor por producto'],
    [data.companyName],
    [`Rango: ${data.from} a ${data.to}`],
  ];
  if (data.search) aoa.push([`Producto: ${data.search}`]);
  aoa.push([]);
  aoa.push([
    'Referencia',
    'Producto',
    'UM',
    'Posición',
    'Vendedor',
    'Cédula',
    'Código',
    'Cantidad',
    'Ingresos',
  ]);

  for (const r of data.rows) {
    aoa.push([
      r.sku,
      r.productName,
      r.unitOfMeasure ?? '',
      r.position,
      r.sellerName,
      r.documentId ?? '',
      r.sellerCode ?? '',
      r.quantity,
      r.revenue,
    ]);
  }

  aoa.push([]);
  aoa.push(['Total productos', data.summary.totalProducts]);
  aoa.push(['Total unidades', data.summary.totalQuantity]);
  aoa.push(['Total ingresos', data.summary.totalRevenue]);

  const ws = XLSX.utils.aoa_to_sheet(aoa);
  setColumnWidths(ws, [16, 40, 8, 10, 32, 16, 10, 12, 16]);

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Producto-Vendedor');

  return finalizeReportWorkbook(wb);
}

/** Genera el Excel del reporte de ventas por vendedor. */
export async function buildSellerSalesReportExcel(
  data: SellerSalesReportData,
): Promise<Buffer> {
  const aoa: (string | number)[][] = [
    ['Ventas por vendedor'],
    [data.companyName],
    [`Mes: ${data.monthLabel}`],
    [`Corte: ${data.asOfDate}  ·  % ideal: ${data.idealPct.toFixed(2)}%`],
    [],
    [
      'Grupo',
      'Vendedor',
      'Facturas',
      'Notas crédito',
      `Valor Prom. Kilo (${data.prevMonthLabel})`,
      'Ppto Kilo',
      'Kilos cortes',
      'Kilos canales',
      'Kilos subproductos',
      'Kilos Vendidos',
      '% Cump. Kilos',
      'Venta cortes',
      'Venta canales',
      'Venta subproductos',
      'Venta Acumulada',
      'Venta Esperada',
      '% Cump. Pesos',
      `Valor Prom. Kilo (${data.monthLabel})`,
    ],
  ];

  for (const r of data.rows) {
    aoa.push([
      r.group,
      r.name,
      r.invoices,
      r.creditNotes,
      Math.round(r.avgKiloPrev),
      r.budgetKilos,
      r.cutsKilos,
      r.channelsKilos,
      r.subproductsKilos,
      r.kilosSold,
      r.kilosPct == null ? '' : Number(r.kilosPct.toFixed(2)),
      Math.round(r.cutsRevenue),
      Math.round(r.channelsRevenue),
      Math.round(r.subproductsRevenue),
      Math.round(r.revenue),
      Math.round(r.expectedRevenue),
      r.revenuePct == null ? '' : Number(r.revenuePct.toFixed(2)),
      Math.round(r.avgKiloCur),
    ]);
  }

  aoa.push([]);
  aoa.push([
    'TOTAL',
    '',
    data.totals.invoices,
    data.totals.creditNotes,
    Math.round(data.totals.avgKiloPrev),
    data.totals.budgetKilos,
    data.totals.cutsKilos,
    data.totals.channelsKilos,
    data.totals.subproductsKilos,
    data.totals.kilosSold,
    data.totals.kilosPct == null ? '' : Number(data.totals.kilosPct.toFixed(2)),
    Math.round(data.totals.cutsRevenue),
    Math.round(data.totals.channelsRevenue),
    Math.round(data.totals.subproductsRevenue),
    Math.round(data.totals.revenue),
    Math.round(data.totals.expectedRevenue),
    data.totals.revenuePct == null
      ? ''
      : Number(data.totals.revenuePct.toFixed(2)),
    Math.round(data.totals.avgKiloCur),
  ]);

  const ws = XLSX.utils.aoa_to_sheet(aoa);
  setColumnWidths(
    ws,
    [18, 32, 12, 14, 18, 12, 14, 14, 17, 14, 12, 18, 18, 20, 18, 18, 12, 18],
  );

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Ventas por vendedor');

  const groupRows: (string | number)[][] = [
    [
      'Grupo',
      'Vendedores',
      'Facturas',
      'Notas crédito',
      'Ppto kilos',
      'Kilos vendidos',
      'Cortes kg',
      'Canales kg',
      'Subproductos kg',
      'Cortes venta',
      'Canales venta',
      'Subproductos venta',
      'Venta total',
      'Venta esperada',
    ],
  ];
  for (const group of data.groups) {
    groupRows.push([
      group.group,
      group.sellers,
      group.invoices,
      group.creditNotes,
      group.budgetKilos,
      group.kilosSold,
      group.cutsKilos,
      group.channelsKilos,
      group.subproductsKilos,
      Math.round(group.cutsRevenue),
      Math.round(group.channelsRevenue),
      Math.round(group.subproductsRevenue),
      Math.round(group.revenue),
      Math.round(group.expectedRevenue),
    ]);
  }
  const groupSheet = XLSX.utils.aoa_to_sheet(groupRows);
  setColumnWidths(
    groupSheet,
    [22, 12, 12, 15, 14, 16, 14, 14, 18, 18, 18, 21, 18, 18],
  );
  XLSX.utils.book_append_sheet(wb, groupSheet, 'Resumen grupos');

  return finalizeReportWorkbook(wb);
}

export async function buildVendorProductSalesReportExcel(
  data: VendorProductSalesReportData,
): Promise<Buffer> {
  const aoa: (string | number)[][] = [
    ['Ventas acumuladas por vendedor por producto'],
    [`Período: ${data.periodLabel}`],
    [],
    ['Vendedor', 'NIT', 'Referencia', 'Producto', 'Cantidad', 'Venta neta'],
  ];

  for (const seller of data.sellers) {
    for (const p of seller.products) {
      aoa.push([
        seller.name,
        seller.nit,
        p.referencia,
        p.descripcion,
        Number((Number(p.quantity) || 0).toFixed(2)),
        Math.round(Number(p.net) || 0),
      ]);
    }
    aoa.push([
      `TOTAL ${seller.name}`,
      '',
      '',
      '',
      Number((Number(seller.totalQuantity) || 0).toFixed(2)),
      Math.round(Number(seller.totalNet) || 0),
    ]);
    aoa.push([]);
  }

  aoa.push([
    'TOTAL ACUMULADO',
    '',
    '',
    '',
    Number((Number(data.grandTotalQuantity) || 0).toFixed(2)),
    Math.round(Number(data.grandTotalNet) || 0),
  ]);

  const ws = XLSX.utils.aoa_to_sheet(aoa);
  setColumnWidths(ws, [32, 14, 12, 36, 12, 18]);

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Ventas por vendedor');

  return finalizeReportWorkbook(wb);
}
