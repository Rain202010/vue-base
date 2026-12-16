import ExcelJS from 'exceljs';

import type { PalletPrintDocument, PalletPrintTemplate } from './pallet-print';
import { getDefaultPalletPrintTemplate } from './pallet-print';

export interface PalletExcelDocument extends PalletPrintDocument {}

function safeFilename(value: string) {
  return value.replaceAll(/[\\/:*?"<>|]/g, '_');
}

// ===== 简洁蓝色系配色 =====
const C = {
  border: 'FFBFBFBF',
  titleFill: 'FF1F4E78',      // 深蓝 - 大标题
  titleFont: 'FFFFFFFF',
  headerFill: 'FFD9E1F2',     // 浅蓝 - 表头
  headerFont: 'FF1F4E78',
  labelFill: 'FFF2F2F2',      // 浅灰 - meta label
  labelFont: 'FF404040',
  valueFont: 'FF1F1F1F',
  subtitleFill: 'FFBDD7EE',   // 淡蓝 - 子表标题
  subtitleFont: 'FF1F4E78',
  totalFill: 'FFE8EEF7',      // 极浅蓝 - 合计行
};

const thinBorder: Partial<ExcelJS.Borders> = {
  top: { style: 'thin', color: { argb: C.border } },
  left: { style: 'thin', color: { argb: C.border } },
  bottom: { style: 'thin', color: { argb: C.border } },
  right: { style: 'thin', color: { argb: C.border } },
};

function fmt(value: unknown) {
  if (value === undefined || value === null || value === '') return '—';
  return String(value);
}

function isNumeric(value: unknown): boolean {
  if (typeof value === 'number') return true;
  if (typeof value === 'string') return /^-?\d+(\.\d+)?$/.test(value.trim());
  return false;
}

/**
 * 写一个表格块：标题行 + 表头 + 数据行
 * 所有块统一占满 maxCols 列，不足列数的表在右侧补空单元格（带边框），保证左右边缘对齐
 */
function writeTableBlock(
  ws: ExcelJS.Worksheet,
  row: number,
  maxCols: number,
  options: {
    title?: string;
    columns: { key: string; label: string }[];
    items: Record<string, unknown>[];
    titleFill?: string;
    titleFontColor?: string;
    isTotalRow?: (item: Record<string, unknown>) => boolean;
  },
): number {
  const colCount = options.columns.length;
  const span = maxCols; // 统一占满 maxCols 列

  // ---- 标题行（如果有）----
  if (options.title) {
    ws.mergeCells(row, 1, row, span);
    const cell = ws.getCell(row, 1);
    cell.value = options.title;
    cell.font = {
      name: 'Microsoft YaHei',
      size: 13,
      bold: true,
      color: { argb: options.titleFontColor ?? C.subtitleFont },
    };
    cell.alignment = { vertical: 'middle', horizontal: 'center' };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: options.titleFill ?? C.subtitleFill } };
    cell.border = thinBorder;
    for (let c = 2; c <= span; c++) {
      const cc = ws.getCell(row, c);
      cc.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: options.titleFill ?? C.subtitleFill } };
      cc.border = thinBorder;
    }
    ws.getRow(row).height = 26;
    row++;
  }

  // ---- 表头 ----
  options.columns.forEach((c, idx) => {
    const cell = ws.getCell(row, idx + 1);
    cell.value = c.label;
    cell.font = { name: 'Microsoft YaHei', size: 11, bold: true, color: { argb: C.headerFont } };
    cell.alignment = { vertical: 'middle', horizontal: 'center' };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: C.headerFill } };
    cell.border = thinBorder;
  });
  // 补满右侧空列（带边框），保证右边缘对齐
  for (let c = colCount + 1; c <= span; c++) {
    const cell = ws.getCell(row, c);
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: C.headerFill } };
    cell.border = thinBorder;
  }
  ws.getRow(row).height = 24;
  row++;

  // ---- 数据行 ----
  for (const item of options.items) {
    const isTotal = options.isTotalRow?.(item) ?? false;
    options.columns.forEach((c, idx) => {
      const cell = ws.getCell(row, idx + 1);
      const raw = item[c.key];
      cell.value = fmt(raw);
      cell.font = {
        name: 'Microsoft YaHei',
        size: 11,
        bold: isTotal,
        color: { argb: C.valueFont },
      };
      const numeric = isNumeric(raw);
      cell.alignment = {
        vertical: 'middle',
        horizontal: numeric ? 'right' : idx === 0 ? 'left' : 'center',
        indent: numeric || idx === 0 ? 1 : 0,
        wrapText: true,
      };
      cell.border = thinBorder;
      if (isTotal) {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: C.totalFill } };
      }
    });
    // 补满右侧空列
    for (let c = colCount + 1; c <= span; c++) {
      const cell = ws.getCell(row, c);
      cell.border = thinBorder;
      if (isTotal) {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: C.totalFill } };
      }
    }
    ws.getRow(row).height = 22;
    row++;
  }

  return row;
}

function buildSheet(
  ws: ExcelJS.Worksheet,
  source: PalletExcelDocument,
  template: PalletPrintTemplate,
  startRow: number,
): number {
  // 统一列数 = max(4, 主表列数, 各子表列数)
  const maxCols = Math.max(
    4,
    source.columns.length,
    ...(source.additionalTables?.map((t) => t.columns.length) ?? []),
  );

  let row = startRow;

  // ===== 1. 大标题 =====
  ws.mergeCells(row, 1, row, maxCols);
  const titleCell = ws.getCell(row, 1);
  titleCell.value = template.title;
  titleCell.font = { name: 'Microsoft YaHei', size: 18, bold: true, color: { argb: C.titleFont } };
  titleCell.alignment = { vertical: 'middle', horizontal: 'center' };
  titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: C.titleFill } };
  titleCell.border = thinBorder;
  for (let c = 2; c <= maxCols; c++) {
    const cell = ws.getCell(row, c);
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: C.titleFill } };
    cell.border = thinBorder;
  }
  ws.getRow(row).height = 34;
  row++;

  // 小间隔
  ws.getRow(row).height = 6;
  row++;

  // ===== 2. meta 信息（label 右对齐，value 左对齐）=====
  for (let i = 0; i < source.meta.length; i += 2) {
    const left = source.meta[i];
    const right = source.meta[i + 1];

    // 左 label
    const lLabel = ws.getCell(row, 1);
    lLabel.value = left?.label ?? '';
    lLabel.font = { name: 'Microsoft YaHei', size: 11, bold: true, color: { argb: C.labelFont } };
    lLabel.alignment = { vertical: 'middle', horizontal: 'right' };
    lLabel.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: C.labelFill } };
    lLabel.border = thinBorder;

    // 左 value
    const lValue = ws.getCell(row, 2);
    lValue.value = left?.value == null || left.value === '' ? '—' : String(left.value);
    lValue.font = { name: 'Microsoft YaHei', size: 11, color: { argb: C.valueFont } };
    lValue.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
    lValue.border = thinBorder;

    if (right) {
      const rLabel = ws.getCell(row, 3);
      rLabel.value = right.label;
      rLabel.font = { name: 'Microsoft YaHei', size: 11, bold: true, color: { argb: C.labelFont } };
      rLabel.alignment = { vertical: 'middle', horizontal: 'right' };
      rLabel.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: C.labelFill } };
      rLabel.border = thinBorder;

      const rValue = ws.getCell(row, 4);
      rValue.value = right.value == null || right.value === '' ? '—' : String(right.value);
      rValue.font = { name: 'Microsoft YaHei', size: 11, color: { argb: C.valueFont } };
      rValue.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
      rValue.border = thinBorder;
    }

    // meta 行补满右侧空列（统一行宽）
    for (let c = (right ? 5 : 3); c <= maxCols; c++) {
      ws.getCell(row, c).border = thinBorder;
    }
    ws.getRow(row).height = 24;
    row++;
  }

  ws.getRow(row).height = 8;
  row++;

  // ===== 3. 主表 =====
  if (!source.hideDetailTable && source.columns.length > 0) {
    row = writeTableBlock(ws, row, maxCols, {
      columns: source.columns,
      items: source.items,
    });
    ws.getRow(row).height = 8;
    row++;
  }

  // ===== 4. 附加子表 =====
  for (const table of source.additionalTables ?? []) {
    row = writeTableBlock(ws, row, maxCols, {
      title: table.title,
      titleFill: C.subtitleFill,
      titleFontColor: C.subtitleFont,
      columns: table.columns,
      items: table.items,
      isTotalRow: (item) =>
        typeof item.label === 'string' && /总计|合计|净变动/.test(item.label),
    });
    ws.getRow(row).height = 8;
    row++;
  }

  // ===== 5. 列宽 =====
  // meta 的 label 列（1、3）固定窄，value 列（2、4）适中
  ws.getColumn(1).width = 14;
  ws.getColumn(2).width = 18;
  ws.getColumn(3).width = 14;
  ws.getColumn(4).width = 18;
  for (let c = 5; c <= maxCols; c++) {
    let maxLen = 10;
    const colLetter = ws.getColumn(c).letter;
    ws.getColumn(colLetter).eachCell({ includeEmpty: false }, (cell) => {
      if (cell.value != null) {
        const str = String(cell.value);
        const len = str.length;
        const cnLen = (str.match(/[\u4e00-\u9fa5]/g) || []).length;
        const width = Math.ceil((len - cnLen) * 1.1 + cnLen * 2.1 + 2);
        if (width > maxLen) maxLen = width;
      }
    });
    ws.getColumn(c).width = Math.min(Math.max(maxLen, 10), 42);
  }

  return row;
}

export async function exportPalletDocumentExcel(
  _type: 'stock-record' | 'stock',
  documents: PalletExcelDocument[],
  archiveName: string,
  downloadSingle: boolean,
) {
  if (documents.length === 0) return;
  const template = getDefaultPalletPrintTemplate('stock-record');

  const wb = new ExcelJS.Workbook();
  wb.creator = '中进云仓';
  wb.created = new Date();

  const commonOpts = {
    pageSetup: {
      paperSize: 9,
      orientation: 'landscape' as const,
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 0,
      horizontalCentered: true,
    },
    properties: { defaultRowHeight: 22 },
  };

  if (downloadSingle) {
    const ws = wb.addWorksheet('Sheet1', {
      views: [{ state: 'frozen', ySplit: 2 }],
      ...commonOpts,
    });
    buildSheet(ws, documents[0] as PalletExcelDocument, template, 1);
  } else {
    documents.forEach((doc, index) => {
      const sheetName = (doc.filename || `Sheet${index + 1}`).slice(0, 31);
      const ws = wb.addWorksheet(sheetName, commonOpts);
      buildSheet(ws, doc, template, 1);
    });
  }

  const downloadName = downloadSingle
    ? documents[0]?.filename ?? archiveName
    : archiveName;
  const buffer = await wb.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const link = window.document.createElement('a');
  link.href = url;
  link.download = `${safeFilename(downloadName)}.xlsx`;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 0);
}
