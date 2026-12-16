import { useAccessStore } from '@vben/stores';

import { getUserPage } from '#/api/system/user';

/**
 * 操作人昵称缓存（本地常驻）。
 *
 * 出入记录接口只返回操作人 id（`inGateUserId` / `outGateUserId`），
 * 需要用 id 去 `/system/user/page` 换取昵称再展示。用户数据变动很少，
 * 所以这里做「内存 + localStorage」两级缓存：同一会话内只请求一次，
 * 刷新浏览器后也能直接用本地缓存，避免每次打开列表都打接口。
 */

/** localStorage 键前缀（按租户隔离，防止切换租户后串名字） */
const STORAGE_KEY_PREFIX = 'vehicle-admin:user-nickname:';
/** 缓存格式版本，字段有变化时递增可让旧缓存自动失效 */
const CACHE_VERSION = 1;
/** 缓存有效期：超过则重新拉取（昵称偶尔会被改，留个兜底） */
const CACHE_TTL = 24 * 60 * 60 * 1000;
/** 单次请求条数 */
const PAGE_SIZE = 200;
/** 翻页保护上限，防止接口返回异常时死循环 */
const MAX_PAGES = 50;

interface PersistedCache {
  /** [用户 id, 昵称] 列表 */
  names: Array<[number, string]>;
  updatedAt: number;
  version: number;
}

/** 会话内常驻缓存 */
let cache: null | { names: Map<number, string>; tenantKey: string } = null;
/** 正在进行的加载（同一租户内复用，避免并发重复请求） */
let loading: null | Promise<Map<number, string>> = null;
let loadingTenantKey: null | string = null;

/** 当前租户标识（不同租户的用户列表不同，缓存必须按租户隔离） */
function currentTenantKey(): string {
  const tenantId = useAccessStore().tenantId;
  return tenantId === null || tenantId === undefined
    ? 'default'
    : String(tenantId);
}

function storageKey(tenantKey: string): string {
  return `${STORAGE_KEY_PREFIX}${tenantKey}`;
}

/** 读取本地持久化缓存；不存在 / 版本不符 / 已过期 / 解析失败均返回 null */
function readPersisted(tenantKey: string): Map<number, string> | null {
  try {
    const raw = localStorage.getItem(storageKey(tenantKey));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PersistedCache;
    if (parsed?.version !== CACHE_VERSION || !Array.isArray(parsed.names)) {
      return null;
    }
    if (Date.now() - Number(parsed.updatedAt || 0) > CACHE_TTL) return null;
    return new Map(parsed.names);
  } catch {
    // localStorage 不可用或内容损坏，按未命中处理
    return null;
  }
}

/** 写入本地持久化缓存 */
function writePersisted(tenantKey: string, names: Map<number, string>) {
  try {
    const payload: PersistedCache = {
      names: [...names],
      updatedAt: Date.now(),
      version: CACHE_VERSION,
    };
    localStorage.setItem(storageKey(tenantKey), JSON.stringify(payload));
  } catch {
    // 写入失败（隐私模式 / 超出配额）不影响功能，仅内存缓存生效
  }
}

/** 逐页拉取全部用户，构建 id -> 昵称 映射 */
async function fetchAllUserNames(): Promise<Map<number, string>> {
  const names = new Map<number, string>();
  let fetched = 0;
  let pageNo = 1;
  let total = Number.POSITIVE_INFINITY;

  while (fetched < total && pageNo <= MAX_PAGES) {
    const page = await getUserPage({ pageNo, pageSize: PAGE_SIZE });
    const rows = page?.list ?? [];
    if (rows.length === 0) break;
    for (const user of rows) {
      if (user.id !== null && user.id !== undefined && user.nickname) {
        names.set(user.id, user.nickname);
      }
    }
    fetched += rows.length;
    total = Number(page?.total ?? fetched);
    pageNo += 1;
  }

  return names;
}

/**
 * 确保昵称缓存就绪，返回 id -> 昵称 映射。
 * 依次尝试：内存缓存 → localStorage 缓存 → 接口；接口失败时返回空表并记住失败，
 * 避免每次加载列表都重复请求（页面会退化为不显示门岗名称）。
 */
export function ensureUserNicknameCache(): Promise<Map<number, string>> {
  const tenantKey = currentTenantKey();

  if (cache && cache.tenantKey === tenantKey) {
    return Promise.resolve(cache.names);
  }

  if (loading && loadingTenantKey === tenantKey) return loading;

  const persisted = readPersisted(tenantKey);
  if (persisted) {
    cache = { names: persisted, tenantKey };
    return Promise.resolve(persisted);
  }

  loadingTenantKey = tenantKey;
  loading = fetchAllUserNames()
    .then((names) => {
      cache = { names, tenantKey };
      if (names.size > 0) writePersisted(tenantKey, names);
      return names;
    })
    .catch((error: unknown) => {
      console.warn('[user-nickname-cache] 拉取用户昵称失败：', error);
      cache = { names: new Map(), tenantKey };
      return cache.names;
    })
    .finally(() => {
      loading = null;
      loadingTenantKey = null;
    });

  return loading;
}

/** 按用户 id 取昵称；缓存未就绪或找不到该用户时返回 undefined */
export function getUserNickname(userId?: null | number): string | undefined {
  if (userId === null || userId === undefined) return undefined;
  return cache?.names.get(userId);
}

/** 出入记录里与门岗操作人相关的字段 */
export interface GateOperatorFields {
  inGateDeptName?: null | string;
  inGateUserId?: null | number;
  outGateDeptName?: null | string;
  outGateUserId?: null | number;
}

function isEmpty(value?: null | string): boolean {
  return value === null || value === undefined || value === '';
}

/** 是否为有效的用户 id（排除 null / undefined / 非数字） */
function hasId(value?: null | number): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

/**
 * 用操作人昵称回填出入记录的「进门岗 / 出门岗」。
 *
 * - 只在后端没返回名称、且存在对应操作人 id 时回填，不覆盖后端已有值；
 * - 没有需要解析的 id 时不会请求用户接口；
 * - 直接修改并返回传入的数组，方便在列表查询与导出前统一调用。
 */
export async function fillAccessGateNames<T extends GateOperatorFields>(
  records: T[],
): Promise<T[]> {
  if (records.length === 0) return records;

  const needLookup = records.some(
    (row) =>
      (isEmpty(row.inGateDeptName) && hasId(row.inGateUserId)) ||
      (isEmpty(row.outGateDeptName) && hasId(row.outGateUserId)),
  );
  if (!needLookup) return records;

  const names = await ensureUserNicknameCache();
  if (names.size === 0) return records;

  for (const row of records) {
    if (isEmpty(row.inGateDeptName)) {
      const nickname = getUserNickname(row.inGateUserId);
      if (nickname) row.inGateDeptName = nickname;
    }
    if (isEmpty(row.outGateDeptName)) {
      const nickname = getUserNickname(row.outGateUserId);
      if (nickname) row.outGateDeptName = nickname;
    }
  }

  return records;
}
