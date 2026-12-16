import type { AccessRecordApi } from '#/api/vehicle/access';

import dayjs from 'dayjs';

import type { ExportCell, ExportColumn } from './vehicle-excel';

import { maskIdCard } from './data-mask';
import {
  appendExportSheet,
  createWorkbook,
  downloadWorkbook,
  TAG_STYLE,
  text,
  time,
} from './vehicle-excel';

/** 出入记录导出参数 */
export interface AccessRecordExcelOptions {
  /** 筛选条件描述（展示在表格副标题里） */
  filterText?: string;
  /** 记录列表 */
  records: AccessRecordApi.AccessRecord[];
  /** 0-车辆 1-人员 */
  type: 0 | 1;
}

/** 状态列配色与文案（与列表页 CellTag 保持一致） */
const STATUS_STYLE: Record<
  number,
  { fill: string; font: string; label: string }
> = {
  0: { ...TAG_STYLE.orange, label: '未进门' },
  1: { ...TAG_STYLE.blue, label: '已进门' },
  2: { ...TAG_STYLE.green, label: '已出门' },
};

/** 需要格式化的时间列 */
const TIME_KEYS = new Set(['createTime', 'inTime', 'outTime']);

/** 根据记录类型给出导出列（与列表页展示的字段保持一致） */
function getColumns(type: 0 | 1): ExportColumn[] {
  return [
    { key: '__index', label: '序号', align: 'center' },
    { key: 'reservationId', label: '预约编号', align: 'center' },
    { key: 'name', label: '姓名', align: 'center' },
    type === 0
      ? { key: 'plateNumber', label: '车牌号', align: 'center' }
      : { key: 'idCard', label: '身份证号', align: 'center' },
    { key: 'deptName', label: '部门', align: 'center' },
    { key: 'reason', label: '事由', align: 'left', wrap: true },
    { key: 'status', label: '状态', align: 'center' },
    { key: 'inTime', label: '进门时间', align: 'center' },
    { key: 'inGateDeptName', label: '进门岗', align: 'center' },
    { key: 'outTime', label: '出门时间', align: 'center' },
    { key: 'outGateDeptName', label: '出门岗', align: 'center' },
    { key: 'outRemark', label: '对接人', align: 'center' },
    { key: 'createTime', label: '创建时间', align: 'center' },
  ];
}

/** 单元格取值：时间列格式化，身份证号脱敏（与列表页一致） */
function makeCell(
  column: ExportColumn,
  row: Record<string, any>,
  index: number,
): ExportCell {
  if (column.key === '__index') return { value: index + 1 };

  if (column.key === 'status') {
    const style = STATUS_STYLE[Number(row.status)];
    return {
      bold: Boolean(style),
      fill: style?.fill,
      fontColor: style?.font,
      value: style?.label ?? text(row.statusName),
    };
  }

  if (column.key === 'idCard') {
    const masked = maskIdCard(row.idCard);
    return { value: masked === '-' ? '—' : masked };
  }

  if (TIME_KEYS.has(column.key)) {
    return { value: time(row[column.key]) };
  }

  return { value: text(row[column.key]), wrap: column.wrap };
}

/**
 * 构建出入记录工作簿（纯数据，不触发下载）：
 * 深蓝大标题 + 导出信息行 + 浅蓝表头 + 斑马纹数据行 + 状态着色 + 底部汇总，
 * 并冻结表头、自动列宽、加筛选按钮与横向 A4 打印设置。
 */
export function buildAccessRecordWorkbook(options: AccessRecordExcelOptions) {
  const { records, type, filterText } = options;
  const columns = getColumns(type);
  const typeName = type === 0 ? '车辆' : '人员';
  const wb = createWorkbook();

  const countBy = (status: number) =>
    records.filter((item) => Number(item.status) === status).length;

  appendExportSheet(wb, {
    columns,
    filterText,
    records,
    sheetName: `${typeName}出入记录`,
    title: `${typeName}出入记录表`,
    summaryText: (rows) =>
      `合计 ${rows.length} 条　|　未进门 ${countBy(0)} · 已进门 ${countBy(1)} · 已出门 ${countBy(2)}`,
    getRow: (record, index) => {
      const row = record as unknown as Record<string, any>;
      return columns.map((column) => makeCell(column, row, index));
    },
  });

  return wb;
}

/** 导出入出记录为美化后的 Excel 文件（构建工作簿并触发浏览器下载） */
export async function exportAccessRecordExcel(
  options: AccessRecordExcelOptions,
) {
  if (options.records.length === 0) return 0;

  const typeName = options.type === 0 ? '车辆' : '人员';
  const wb = buildAccessRecordWorkbook(options);
  await downloadWorkbook(
    wb,
    `${typeName}出入记录_${dayjs().format('YYYYMMDD_HHmm')}.xlsx`,
  );

  return options.records.length;
}
