import ExcelJS from 'exceljs';

import dayjs from 'dayjs';

import { formatDateTime } from '@vben/utils';

/**
 * 车辆模块各列表导出共用的 Excel 表格工具。
 *
 * 统一视觉风格（与卡板模块导出保持一致）：
 * 深蓝大标题 + 导出信息行 + 浅蓝表头 + 斑马纹数据行 + 底部汇总，
 * 并冻结前 3 行、自动列宽、表头带筛选按钮、横向 A4 缩放打印。
 */

/** 简洁蓝色系配色 */
export const EXCEL_COLORS = {
  border: 'FFBFBFBF',
  headerFill: 'FFD9E1F2',
  headerFont: 'FF1F4E78',
  infoFill: 'FFEDF2F9',
  infoFont: 'FF5B6B7F',
  stripeFill: 'FFF7F9FC',
  summaryFill: 'FFE8EEF7',
  titleFill: 'FF1F4E78',
  titleFont: 'FFFFFFFF',
  valueFont: 'FF1F1F1F',
} as const;

/** 状态列的浅底深字配色（与列表页 CellTag 的语义保持一致） */
export const TAG_STYLE = {
  /** 蓝 */
  blue: { fill: 'FFE6F4FF', font: 'FF0958D9' },
  /** 绿 */
  green: { fill: 'FFF6FFED', font: 'FF389E0D' },
  /** 橙 */
  orange: { fill: 'FFFFF7E6', font: 'FFD46B08' },
  /** 紫 */
  purple: { fill: 'FFF9F0FF', font: 'FF531DAB' },
  /** 红 */
  red: { fill: 'FFFFF1F0', font: 'FFCF1322' },
} as const;

export type TagColor = keyof typeof TAG_STYLE;

export const thinBorder: Partial<ExcelJS.Borders> = {
  top: { style: 'thin', color: { argb: EXCEL_COLORS.border } },
  left: { style: 'thin', color: { argb: EXCEL_COLORS.border } },
  bottom: { style: 'thin', color: { argb: EXCEL_COLORS.border } },
  right: { style: 'thin', color: { argb: EXCEL_COLORS.border } },
};

export interface ExportColumn {
  align?: 'center' | 'left' | 'right';
  key: string;
  label: string;
  /** 长文本列按自动换行处理，并据此放宽行高 */
  wrap?: boolean;
}

/** 一个单元格的内容与个性化样式；未指定底色时跟随斑马纹 */
export interface ExportCell {
  bold?: boolean;
  /** 单元格底色（argb） */
  fill?: string;
  /** 字体颜色（argb） */
  fontColor?: string;
  value: number | string;
  /** 长文本按自动换行处理，并据此放宽行高 */
  wrap?: boolean;
}

export interface ExportSheetOptions {
  columns: ExportColumn[];
  /** 筛选条件描述，展示在副标题行 */
  filterText?: string;
  /** 逐行生成单元格，顺序须与 columns 一一对应 */
  getRow: (record: any, index: number) => ExportCell[];
  records: any[];
  sheetName: string;
  /** 底部汇总文案，不传则不生成汇总行 */
  summaryText?: (records: any[]) => string;
  title: string;
}

const TITLE_ROW = 1;
const INFO_ROW = 2;
const HEADER_ROW = 3;
/** 冻结行数 = 标题 + 信息行 + 表头 */
const FROZEN_ROWS = 3;

/** 空值统一占位；数字保持数字类型，导出后可直接排序/筛选 */
export function text(value: unknown): number | string {
  if (value === undefined || value === null || value === '') return '—';
  return typeof value === 'number' ? value : String(value);
}

/** 时间列格式化；空值占位 */
export function time(value: unknown): string {
  if (value === undefined || value === null || value === '') return '—';
  return formatDateTime(value as number | string);
}

/** 中文按 2 个字符宽度估算列宽 */
export function measure(value: string): number {
  const cn = (value.match(/[\u4E00-\u9FA5]/g) ?? []).length;
  return value.length - cn + cn * 2;
}

/** 去掉文件名里的非法字符 */
export function safeFilename(value: string): string {
  return value.replaceAll(/[\\/:*?"<>|]/g, '_');
}

/**
 * 向工作簿追加一张美化后的数据表，并返回该工作表。
 * 表结构固定为：第 1 行大标题、第 2 行导出信息、第 3 行表头、之后为数据行。
 */
export function appendExportSheet(
  wb: ExcelJS.Workbook,
  options: ExportSheetOptions,
): ExcelJS.Worksheet {
  const {
    columns,
    filterText,
    getRow,
    records,
    sheetName,
    summaryText,
    title,
  } = options;
  const colCount = columns.length;
  // 一次性生成所有行，避免列宽统计时重复计算
  const rows = records.map((record, index) => getRow(record, index));

  const ws = wb.addWorksheet(sheetName, {
    properties: { defaultRowHeight: 22 },
    pageSetup: {
      paperSize: 9, // A4
      orientation: 'landscape',
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 0,
      horizontalCentered: true,
      margins: {
        bottom: 0.4,
        footer: 0.3,
        header: 0.3,
        left: 0.3,
        right: 0.3,
        top: 0.4,
      },
    },
    views: [{ state: 'frozen', ySplit: FROZEN_ROWS }],
  });

  /** 给整行铺底/画边框（用于合并单元格后的其余列） */
  const paintRow = (row: number, fill: string) => {
    for (let c = 1; c <= colCount; c++) {
      const cell = ws.getCell(row, c);
      cell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: fill },
      };
      cell.border = thinBorder;
    }
  };

  // ===== 1. 大标题 =====
  ws.mergeCells(TITLE_ROW, 1, TITLE_ROW, colCount);
  const titleCell = ws.getCell(TITLE_ROW, 1);
  titleCell.value = title;
  titleCell.font = {
    name: 'Microsoft YaHei',
    size: 16,
    bold: true,
    color: { argb: EXCEL_COLORS.titleFont },
  };
  titleCell.alignment = { horizontal: 'center', vertical: 'middle' };
  paintRow(TITLE_ROW, EXCEL_COLORS.titleFill);
  ws.getRow(TITLE_ROW).height = 36;

  // ===== 2. 导出信息行 =====
  ws.mergeCells(INFO_ROW, 1, INFO_ROW, colCount);
  const infoCell = ws.getCell(INFO_ROW, 1);
  infoCell.value = [
    `导出时间：${dayjs().format('YYYY-MM-DD HH:mm')}`,
    `记录数：${records.length} 条`,
    filterText ? `筛选条件：${filterText}` : '',
  ]
    .filter(Boolean)
    .join('　|　');
  infoCell.font = {
    name: 'Microsoft YaHei',
    size: 10,
    color: { argb: EXCEL_COLORS.infoFont },
  };
  infoCell.alignment = { horizontal: 'left', vertical: 'middle', indent: 1 };
  paintRow(INFO_ROW, EXCEL_COLORS.infoFill);
  ws.getRow(INFO_ROW).height = 22;

  // ===== 3. 表头 =====
  columns.forEach((column, index) => {
    const cell = ws.getCell(HEADER_ROW, index + 1);
    cell.value = column.label;
    cell.font = {
      name: 'Microsoft YaHei',
      size: 11,
      bold: true,
      color: { argb: EXCEL_COLORS.headerFont },
    };
    cell.alignment = { horizontal: 'center', vertical: 'middle' };
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: EXCEL_COLORS.headerFill },
    };
    cell.border = thinBorder;
  });
  ws.getRow(HEADER_ROW).height = 26;

  // ===== 4. 数据行（斑马纹 + 单元格自定义底色） =====
  rows.forEach((row, index) => {
    const rowNo = HEADER_ROW + 1 + index;
    const striped = index % 2 === 1;

    row.forEach((item, colIndex) => {
      const cell = ws.getCell(rowNo, colIndex + 1);
      cell.value = item.value as ExcelJS.CellValue;
      cell.border = thinBorder;
      cell.alignment = {
        horizontal: columns[colIndex]?.align ?? 'center',
        vertical: 'middle',
        wrapText: item.wrap ?? false,
      };
      cell.font = {
        name: 'Microsoft YaHei',
        size: 11,
        bold: item.bold,
        color: { argb: item.fontColor ?? EXCEL_COLORS.valueFont },
      };
      const fill = item.fill ?? (striped ? EXCEL_COLORS.stripeFill : undefined);
      if (fill) {
        cell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: fill },
        };
      }
    });

    // 含换行单元格（如事由）时按内容长度放宽行高
    const wrapLength = Math.max(
      0,
      ...row
        .filter((item) => item.wrap)
        .map((item) => measure(String(item.value))),
    );
    ws.getRow(rowNo).height = wrapLength > 34 ? 34 : 22;
  });

  // ===== 5. 汇总行 =====
  if (summaryText) {
    const summaryRow = HEADER_ROW + records.length + 1;
    ws.mergeCells(summaryRow, 1, summaryRow, colCount);
    const summaryCell = ws.getCell(summaryRow, 1);
    summaryCell.value = summaryText(records);
    summaryCell.font = {
      name: 'Microsoft YaHei',
      size: 11,
      bold: true,
      color: { argb: EXCEL_COLORS.headerFont },
    };
    summaryCell.alignment = {
      horizontal: 'left',
      vertical: 'middle',
      indent: 1,
    };
    paintRow(summaryRow, EXCEL_COLORS.summaryFill);
    ws.getRow(summaryRow).height = 24;
  }

  // ===== 6. 列宽自适应 =====
  columns.forEach((column, index) => {
    let width = measure(column.label) + 6;
    rows.forEach((row) => {
      const value = String(row[index]?.value ?? '');
      const longest = Math.max(
        ...value.split('\n').map((line) => measure(line)),
      );
      width = Math.max(width, longest + 4);
    });
    ws.getColumn(index + 1).width = Math.min(Math.max(width, 10), 46);
  });

  // ===== 7. 筛选与打印标题行 =====
  // 数据行范围要含末行，且不含汇总行
  ws.autoFilter = {
    from: { row: HEADER_ROW, column: 1 },
    to: { row: HEADER_ROW + records.length, column: colCount },
  };
  ws.pageSetup.printTitlesRow = `${HEADER_ROW}:${HEADER_ROW}`;

  return ws;
}

/** 构建工作簿（自动带上创建者信息） */
export function createWorkbook(): ExcelJS.Workbook {
  const wb = new ExcelJS.Workbook();
  wb.creator = '中进云仓';
  wb.created = new Date();
  return wb;
}

/** 触发浏览器下载 */
export async function downloadWorkbook(wb: ExcelJS.Workbook, filename: string) {
  const buffer = await wb.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const link = window.document.createElement('a');
  link.href = url;
  link.download = safeFilename(filename);
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 0);
}
