import type { VehicleReservationApi } from '#/api/vehicle/reservation';
import type { VisitorReservationApi } from '#/api/vehicle/visitor';

import dayjs from 'dayjs';

import type { ExportCell, ExportColumn } from './vehicle-excel';

import {
  appendExportSheet,
  createWorkbook,
  downloadWorkbook,
  TAG_STYLE,
  text,
  time,
} from './vehicle-excel';

type ReservationRecord =
  | VehicleReservationApi.VehicleReservation
  | VisitorReservationApi.VisitorReservation;

/** 预约记录导出参数 */
export interface ReservationExcelOptions {
  /** 筛选条件描述（展示在表格副标题里） */
  filterText?: string;
  /** 预约记录列表 */
  records: ReservationRecord[];
  /** 0-车辆预约 1-访客预约 */
  type: 0 | 1;
}

/** 进出门状态配色与文案（与列表页 CellTag 保持一致） */
const ACCESS_STATUS_STYLE: Record<
  number,
  { fill: string; font: string; label: string }
> = {
  0: { ...TAG_STYLE.orange, label: '未进门' },
  1: { ...TAG_STYLE.blue, label: '已进门' },
  2: { ...TAG_STYLE.green, label: '已出门' },
};

/** 需要格式化的时间列 */
const TIME_KEYS = new Set([
  'approveTime',
  'createTime',
  'estimatedArrivalTime',
]);

/**
 * 导出列与列表页当前展示的字段保持一致（另加「序号」便于对齐行号）。
 * 若后续需要更完整的归档字段（预约来源 / 预计进场时间 / 审批部门 / 审批时间 / 进出门状态等），
 * 在此追加即可。
 */
function getColumns(type: 0 | 1): ExportColumn[] {
  if (type === 0) {
    return [
      { key: '__index', label: '序号', align: 'center' },
      { key: 'bridgeRequestId', label: '预约编号', align: 'center' },
      { key: 'plateNumber', label: '车牌号', align: 'center' },
      { key: 'driverName', label: '司机姓名', align: 'center' },
      { key: 'phone', label: '手机号', align: 'center' },
      { key: 'purpose', label: '车辆用途', align: 'center' },
      { key: 'createTime', label: '创建时间', align: 'center' },
    ];
  }
  return [
    { key: '__index', label: '序号', align: 'center' },
    { key: 'bridgeRequestId', label: '预约编号', align: 'center' },
    { key: 'name', label: '姓名', align: 'center' },
    { key: 'idCard', label: '身份证号', align: 'center' },
    { key: 'phone', label: '手机号', align: 'center' },
    { key: 'visitDeptName', label: '拜访部门', align: 'center' },
    { key: 'reason', label: '来访事由', align: 'left', wrap: true },
    { key: 'visitCompany', label: '来访单位', align: 'center' },
    { key: 'companions', label: '随访人员', align: 'center' },
    { key: 'accessStatus', label: '进出门状态', align: 'center' },
    { key: 'createTime', label: '创建时间', align: 'center' },
  ];
}

/** 单元格取值 */
function makeCell(
  column: ExportColumn,
  row: Record<string, any>,
  index: number,
): ExportCell {
  if (column.key === '__index') return { value: index + 1 };

  if (column.key === 'accessStatus') {
    const style = ACCESS_STATUS_STYLE[Number(row.accessStatus)];
    return {
      bold: Boolean(style),
      fill: style?.fill,
      fontColor: style?.font,
      value: style?.label ?? text(row.accessStatusName),
    };
  }

  if (column.key === 'companions') {
    const list = row.companions;
    return {
      value: Array.isArray(list) && list.length > 0 ? list.join('、') : '—',
    };
  }

  if (TIME_KEYS.has(column.key)) {
    return { value: time(row[column.key]) };
  }

  return { value: text(row[column.key]), wrap: column.wrap };
}

/**
 * 构建预约记录工作簿（纯数据，不触发下载）：
 * 深蓝大标题 + 导出信息行 + 浅蓝表头 + 斑马纹数据行 + 底部汇总，
 * 并冻结表头、自动列宽、加筛选按钮与横向 A4 打印设置。
 */
export function buildReservationWorkbook(options: ReservationExcelOptions) {
  const { records, type, filterText } = options;
  const columns = getColumns(type);
  const typeName = type === 0 ? '车辆' : '访客';
  const wb = createWorkbook();

  const countAccess = (status: number) =>
    records.filter((item) => Number(item.accessStatus) === status).length;

  appendExportSheet(wb, {
    columns,
    filterText,
    records,
    sheetName: `${typeName}预约记录`,
    title: `${typeName}预约记录表`,
    summaryText:
      type === 0
        ? (rows) => `合计 ${rows.length} 条`
        : (rows) =>
            `合计 ${rows.length} 条　|　未进门 ${countAccess(0)} · 已进门 ${countAccess(1)} · 已出门 ${countAccess(2)}`,
    getRow: (record, index) => {
      const row = record as unknown as Record<string, any>;
      return columns.map((column) => makeCell(column, row, index));
    },
  });

  return wb;
}

/** 导出预约记录为美化后的 Excel 文件（构建工作簿并触发浏览器下载） */
export async function exportReservationExcel(options: ReservationExcelOptions) {
  if (options.records.length === 0) return 0;

  const typeName = options.type === 0 ? '车辆' : '访客';
  const wb = buildReservationWorkbook(options);
  await downloadWorkbook(
    wb,
    `${typeName}预约记录_${dayjs().format('YYYYMMDD_HHmm')}.xlsx`,
  );

  return options.records.length;
}
