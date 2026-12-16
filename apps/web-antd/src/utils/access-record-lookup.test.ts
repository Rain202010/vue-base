import { beforeEach, describe, expect, it, vi } from 'vitest';

const { getAccessRecordPage } = vi.hoisted(() => ({
  getAccessRecordPage: vi.fn(),
}));

vi.mock('#/api/vehicle/access', () => ({ getAccessRecordPage }));

const { findActiveAccessRecord } = await import('./access-record-lookup');

/** 构造一条出入记录 */
function makeRecord(overrides: Record<string, any> = {}) {
  return {
    id: 1,
    type: 0,
    reservationId: 100,
    name: '张三',
    inTime: '2026-09-20 10:00:00',
    outTime: null,
    status: 1,
    ...overrides,
  };
}

/** 造一页数据 */
function makePage(list: any[], total = list.length) {
  return { list, total };
}

describe('findActiveAccessRecord', () => {
  beforeEach(() => {
    getAccessRecordPage.mockReset();
  });

  it('按 reservationId 精确匹配「已进门未出门」的记录', async () => {
    getAccessRecordPage.mockResolvedValue(
      makePage([
        makeRecord({ id: 11, reservationId: 200 }),
        makeRecord({ id: 12, reservationId: 100 }),
      ]),
    );

    const record = await findActiveAccessRecord(100, 0);

    expect(record?.id).toBe(12);
    expect(getAccessRecordPage).toHaveBeenCalledTimes(1);
    // 只使用文档确认支持的参数，绝不透传 reservationId 作为查询条件
    expect(getAccessRecordPage).toHaveBeenCalledWith({
      pageNo: 1,
      pageSize: 100,
      type: 0,
    });
  });

  it('别的预约有「未出门」记录时，不返回它（宁可失败也不能关错记录）', async () => {
    getAccessRecordPage.mockResolvedValue(
      makePage([
        // 这条是别人的未出门记录，旧逻辑的 ?? list[0] 会把它当成目标
        makeRecord({ id: 21, reservationId: 999 }),
      ]),
    );

    await expect(findActiveAccessRecord(100, 0)).resolves.toBeUndefined();
  });

  it('已出门的记录不算命中', async () => {
    getAccessRecordPage.mockResolvedValue(
      makePage([
        makeRecord({
          id: 31,
          reservationId: 100,
          outTime: '2026-09-20 18:00:00',
        }),
      ]),
    );

    await expect(findActiveAccessRecord(100, 0)).resolves.toBeUndefined();
  });

  it('命中记录在后面的页时继续翻页查找', async () => {
    getAccessRecordPage
      .mockResolvedValueOnce(
        makePage(
          Array.from({ length: 100 }, (_, i) =>
            makeRecord({ id: i + 1, reservationId: 900 + i }),
          ),
        ),
      )
      .mockResolvedValueOnce(
        makePage([makeRecord({ id: 200, reservationId: 100 })]),
      );

    const record = await findActiveAccessRecord(100, 0);

    expect(record?.id).toBe(200);
    expect(getAccessRecordPage).toHaveBeenCalledTimes(2);
    expect(getAccessRecordPage).toHaveBeenLastCalledWith({
      pageNo: 2,
      pageSize: 100,
      type: 0,
    });
  });

  it('不足一页时停止翻页，不产生多余请求', async () => {
    getAccessRecordPage.mockResolvedValue(
      makePage([makeRecord({ id: 41, reservationId: 999 })]),
    );

    await expect(findActiveAccessRecord(100, 0)).resolves.toBeUndefined();
    expect(getAccessRecordPage).toHaveBeenCalledTimes(1);
  });

  it('访客类型按 type=1 查询', async () => {
    getAccessRecordPage.mockResolvedValue(
      makePage([makeRecord({ id: 51, reservationId: 100, type: 1 })]),
    );

    const record = await findActiveAccessRecord(100, 1);

    expect(record?.id).toBe(51);
    expect(getAccessRecordPage).toHaveBeenCalledWith({
      pageNo: 1,
      pageSize: 100,
      type: 1,
    });
  });
});
