/** 导出时单次拉取的条数 */
export const EXPORT_PAGE_SIZE = 200;
/** 单次导出的记录上限（防止筛选过宽时拉爆浏览器） */
export const EXPORT_MAX_COUNT = 5000;

export interface FetchAllPagesOptions<T> {
  /** 拉取指定页码的数据 */
  fetchPage: (
    pageNo: number,
    pageSize: number,
  ) => Promise<{ list?: T[]; total?: number } | undefined>;
  /** 单次拉取条数，默认 200 */
  pageSize?: number;
  /** 记录上限，默认 5000 */
  maxCount?: number;
}

export interface FetchAllPagesResult<T> {
  list: T[];
  /** 是否因超过上限被截断 */
  truncated: boolean;
}

/**
 * 逐个分页拉取全部数据，供「导出当前筛选条件下的全部记录」使用。
 * 列表页的查询参数与导出共用同一套组装逻辑，保证导出结果与页面筛选一致。
 */
export async function fetchAllPages<T>({
  fetchPage,
  maxCount = EXPORT_MAX_COUNT,
  pageSize = EXPORT_PAGE_SIZE,
}: FetchAllPagesOptions<T>): Promise<FetchAllPagesResult<T>> {
  const list: T[] = [];
  let pageNo = 1;
  let total = Number.POSITIVE_INFINITY;
  while (list.length < total && list.length < maxCount) {
    const page = await fetchPage(pageNo, pageSize);
    const rows = page?.list ?? [];
    if (rows.length === 0) break;
    list.push(...rows);
    total = page?.total ?? list.length;
    pageNo += 1;
  }
  return { list, truncated: list.length >= maxCount && list.length < total };
}
