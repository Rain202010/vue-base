import type { AccessRecordApi } from '#/api/vehicle/access';

import { getAccessRecordPage } from '#/api/vehicle/access';

/** 单页拉取条数 */
const PAGE_SIZE = 100;
/** 最多回看页数，避免极端情况下无限翻页 */
const MAX_PAGES = 5;

/**
 * 根据「预约 ID + 类型」查找对应的出入记录（已进门、未出门）。
 *
 * 为什么不用 `reservationId` 作为查询条件：
 * `/vehicle/access/page` 的**查询参数**里没有 `reservationId`（它只出现在响应结构中），
 * 直接把它塞进 params 会被后端忽略，返回的就是全表第一页数据；若再配合
 * `?? list[0]` 之类的兜底，会把**别的记录**当成目标记录执行出门，造成错单。
 *
 * 因此这里只使用文档中确认支持的参数（pageNo / pageSize / type）拉取，
 * 再用响应里的 `reservationId` 在本地精确匹配，匹配不到就返回 undefined，
 * 由调用方提示错误——宁可失败，也不要关错记录。
 *
 * @param reservationId 预约记录 ID（出入记录响应中的 reservationId 字段）
 * @param type 0-车辆，1-访客
 */
export async function findActiveAccessRecord(
  reservationId: number,
  type: 0 | 1,
): Promise<AccessRecordApi.AccessRecord | undefined> {
  for (let pageNo = 1; pageNo <= MAX_PAGES; pageNo++) {
    const page = await getAccessRecordPage({
      pageNo,
      pageSize: PAGE_SIZE,
      type,
    });
    const list = page?.list ?? [];
    const hit = list.find(
      (record) =>
        record.reservationId === reservationId &&
        record.inTime &&
        !record.outTime,
    );
    if (hit) return hit;
    // 不足一页说明已经到底，无需继续翻页
    if (list.length < PAGE_SIZE) break;
  }
  return undefined;
}
