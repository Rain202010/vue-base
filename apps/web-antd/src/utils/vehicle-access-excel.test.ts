import { describe, expect, it } from 'vitest';

import type { AccessRecordApi } from '#/api/vehicle/access';

import { buildAccessRecordWorkbook } from './vehicle-access-excel';

function makeRecord(
  overrides: Partial<AccessRecordApi.AccessRecord> = {},
): AccessRecordApi.AccessRecord {
  return {
    id: 1,
    type: 0,
    reservationId: 1001,
    name: '张三',
    deptName: '生产部',
    reason: '送货',
    status: 1,
    inTime: '2026-09-20 08:30:00',
    inGateDeptName: '南门岗',
    createTime: '2026-09-20 08:00:00',
    ...overrides,
  } as AccessRecordApi.AccessRecord;
}

describe('vehicle-access-excel', () => {
  it('车辆记录：含标题、表头、数据与汇总行，且做了美化', () => {
    const wb = buildAccessRecordWorkbook({
      type: 0,
      records: [
        makeRecord(),
        makeRecord({
          id: 2,
          name: '李四',
          status: 2,
          plateNumber: '鲁A12345',
          outRemark: '李经理',
        }),
      ],
      filterText: '全部记录',
    });
    const ws = wb.worksheets[0]!;
    expect(ws.name).toBe('车辆出入记录');

    // 大标题合并 + 深蓝底白字
    expect(ws.getCell('A1').value).toBe('车辆出入记录表');
    expect(ws.getCell('A1').fill).toMatchObject({
      fgColor: { argb: 'FF1F4E78' },
    });
    expect(ws.getCell('A1').font).toMatchObject({
      bold: true,
      color: { argb: 'FFFFFFFF' },
    });
    expect(ws.getCell('B1').isMerged).toBe(true);

    // 副标题行含导出时间与筛选条件
    expect(String(ws.getCell('A2').value)).toContain('导出时间：');
    expect(String(ws.getCell('A2').value)).toContain('筛选条件：全部记录');

    // 表头浅蓝底 + 深蓝加粗字
    expect(ws.getCell('A3').value).toBe('序号');
    expect(ws.getCell('D3').value).toBe('车牌号');
    // 出门备注列展示为「对接人」，位于出门岗之后
    expect(ws.getCell('L3').value).toBe('对接人');
    expect(ws.getCell('A3').fill).toMatchObject({
      fgColor: { argb: 'FFD9E1F2' },
    });
    expect(ws.getCell('A3').font).toMatchObject({
      bold: true,
      color: { argb: 'FF1F4E78' },
    });

    // 数据行：序号、状态中文、时间格式化（列序：序号/预约编号/姓名/车牌号/部门/事由/状态/进门时间…）
    expect(ws.getCell('A4').value).toBe(1);
    expect(ws.getCell('B4').value).toBe(1001);
    expect(ws.getCell('C4').value).toBe('张三');
    expect(ws.getCell('G4').value).toBe('已进门');
    expect(String(ws.getCell('H4').value)).toContain('2026-09-20');
    // 对接人（出门备注）为空时占位
    expect(ws.getCell('L4').value).toBe('—');
    expect(ws.getCell('L5').value).toBe('李经理');

    // 状态列着色：已进门蓝、已出门绿
    expect(ws.getCell('G4').fill).toMatchObject({
      fgColor: { argb: 'FFE6F4FF' },
    });
    expect(ws.getCell('G5').fill).toMatchObject({
      fgColor: { argb: 'FFF6FFED' },
    });

    // 斑马纹：第 2 条数据整行浅蓝底
    expect(ws.getCell('C5').fill).toMatchObject({
      fgColor: { argb: 'FFF7F9FC' },
    });

    // 汇总行
    expect(String(ws.getCell('A6').value)).toContain('合计 2 条');
    expect(String(ws.getCell('A6').value)).toContain('已进门 1');
    expect(String(ws.getCell('A6').value)).toContain('已出门 1');

    // 冻结表头、自动筛选、打印设置
    expect(ws.views[0]).toMatchObject({ state: 'frozen', ySplit: 3 });
    expect(ws.autoFilter).toMatchObject({
      from: { row: 3, column: 1 },
      to: { row: 5, column: 13 },
    });
    expect(ws.pageSetup).toMatchObject({
      orientation: 'landscape',
      fitToWidth: 1,
      paperSize: 9,
    });
  });

  it('人员记录：身份证号脱敏，且不出现车牌号列', () => {
    const wb = buildAccessRecordWorkbook({
      type: 1,
      records: [
        makeRecord({
          type: 1,
          idCard: '110101199001011234',
          plateNumber: undefined,
          reason: undefined,
          status: 0,
        }),
      ],
    });
    const ws = wb.worksheets[0]!;
    expect(ws.name).toBe('人员出入记录');
    expect(ws.getCell('D3').value).toBe('身份证号');
    expect(ws.getCell('D4').value).toBe('1101**********1234');
    // 未进门：橙色
    expect(ws.getCell('G4').value).toBe('未进门');
    expect(ws.getCell('G4').fill).toMatchObject({
      fgColor: { argb: 'FFFFF7E6' },
    });
    // 空值占位
    expect(ws.getCell('F4').value).toBe('—');
  });
});
