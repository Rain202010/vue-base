import { describe, expect, it } from 'vitest';

import type { VehicleReservationApi } from '#/api/vehicle/reservation';
import type { VisitorReservationApi } from '#/api/vehicle/visitor';

import { buildReservationWorkbook } from './vehicle-reservation-excel';

function makeVehicle(
  overrides: Partial<VehicleReservationApi.VehicleReservation> = {},
): VehicleReservationApi.VehicleReservation {
  return {
    id: 1,
    bridgeRequestId: '1001',
    plateNumber: '鲁A12345',
    driverName: '张三',
    phone: '13800000000',
    purpose: '送货',
    status: 1,
    createTime: '2026-09-20 08:00:00',
    ...overrides,
  } as VehicleReservationApi.VehicleReservation;
}

function makeVisitor(
  overrides: Partial<VisitorReservationApi.VisitorReservation> = {},
): VisitorReservationApi.VisitorReservation {
  return {
    id: 1,
    bridgeRequestId: '2001',
    name: '李四',
    idCard: '110101199001011234',
    phone: '13900000000',
    visitDeptName: '采购部',
    reason: '商务洽谈',
    visitCompany: 'XX科技有限公司',
    source: 0,
    status: 1,
    accessStatus: 1,
    createTime: '2026-09-20 09:00:00',
    ...overrides,
  } as VisitorReservationApi.VisitorReservation;
}

describe('vehicle-reservation-excel', () => {
  it('车辆预约：标题、表头、数据与汇总行，且做了美化', () => {
    const wb = buildReservationWorkbook({
      type: 0,
      records: [
        makeVehicle(),
        makeVehicle({
          bridgeRequestId: '1002',
          plateNumber: '鲁A98765',
          driverName: '王五',
        }),
      ],
      filterText: '全部记录',
    });
    const ws = wb.worksheets[0]!;
    expect(ws.name).toBe('车辆预约记录');

    // 大标题：合并 + 深蓝底白字
    expect(ws.getCell('A1').value).toBe('车辆预约记录表');
    expect(ws.getCell('A1').fill).toMatchObject({
      fgColor: { argb: 'FF1F4E78' },
    });
    expect(ws.getCell('A1').font).toMatchObject({
      bold: true,
      color: { argb: 'FFFFFFFF' },
    });
    expect(ws.getCell('B1').isMerged).toBe(true);

    // 副标题含导出时间、记录数与筛选条件
    expect(String(ws.getCell('A2').value)).toContain('导出时间：');
    expect(String(ws.getCell('A2').value)).toContain('记录数：2 条');
    expect(String(ws.getCell('A2').value)).toContain('筛选条件：全部记录');

    // 表头：序号/预约编号/车牌号/司机姓名/手机号/车辆用途/创建时间
    expect(ws.getCell('A3').value).toBe('序号');
    expect(ws.getCell('B3').value).toBe('预约编号');
    expect(ws.getCell('C3').value).toBe('车牌号');
    expect(ws.getCell('D3').value).toBe('司机姓名');
    expect(ws.getCell('G3').value).toBe('创建时间');
    expect(ws.getCell('A3').fill).toMatchObject({
      fgColor: { argb: 'FFD9E1F2' },
    });

    // 数据行：序号为数字、预约编号保留字符串、时间已格式化
    expect(ws.getCell('A4').value).toBe(1);
    expect(ws.getCell('B4').value).toBe('1001');
    expect(ws.getCell('C4').value).toBe('鲁A12345');
    expect(String(ws.getCell('G4').value)).toContain('2026-09-20');

    // 斑马纹：第 2 条数据整行浅蓝底
    expect(ws.getCell('C5').fill).toMatchObject({
      fgColor: { argb: 'FFF7F9FC' },
    });

    // 汇总行
    expect(String(ws.getCell('A6').value)).toContain('合计 2 条');

    // 冻结表头、自动筛选含末行、横向 A4 打印
    expect(ws.views[0]).toMatchObject({ state: 'frozen', ySplit: 3 });
    expect(ws.autoFilter).toMatchObject({
      from: { row: 3, column: 1 },
      to: { row: 5, column: 7 },
    });
    expect(ws.pageSetup).toMatchObject({
      orientation: 'landscape',
      fitToWidth: 1,
      paperSize: 9,
    });
  });

  it('访客预约：随访人员拼接、进出门状态着色、空值占位', () => {
    const wb = buildReservationWorkbook({
      type: 1,
      records: [
        makeVisitor({ companions: ['王五', '赵六'] }),
        makeVisitor({
          id: 2,
          name: '孙七',
          accessStatus: 2,
          companions: undefined,
          visitCompany: undefined,
        }),
      ],
    });
    const ws = wb.worksheets[0]!;
    expect(ws.name).toBe('访客预约记录');

    // 表头：序号/预约编号/姓名/身份证号/手机号/拜访部门/来访事由/来访单位/随访人员/进出门状态/创建时间
    expect(ws.getCell('D3').value).toBe('身份证号');
    expect(ws.getCell('G3').value).toBe('来访事由');
    expect(ws.getCell('I3').value).toBe('随访人员');
    expect(ws.getCell('J3').value).toBe('进出门状态');

    // 随访人员数组用「、」拼接；空数组占位
    expect(ws.getCell('I4').value).toBe('王五、赵六');
    expect(ws.getCell('I5').value).toBe('—');

    // 进出门状态：已进门蓝、已出门绿
    expect(ws.getCell('J4').value).toBe('已进门');
    expect(ws.getCell('J4').fill).toMatchObject({
      fgColor: { argb: 'FFE6F4FF' },
    });
    expect(ws.getCell('J5').value).toBe('已出门');
    expect(ws.getCell('J5').fill).toMatchObject({
      fgColor: { argb: 'FFF6FFED' },
    });

    // 来访单位为空的占位
    expect(ws.getCell('H5').value).toBe('—');

    // 汇总行统计各进出门状态
    const summary = String(ws.getCell('A6').value);
    expect(summary).toContain('合计 2 条');
    expect(summary).toContain('已进门 1');
    expect(summary).toContain('已出门 1');
  });
});
