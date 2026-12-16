import { useAccessStore } from '@vben/stores';
import { requestClient } from '#/api/request';
export type Row = Record<string, any>;
export function requestId() {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) =>
    byte.toString(16).padStart(2, '0'),
  ).join('');
}
const pending = new Set<AbortController>();
export const edited = new Set<symbol>();
export function invalidate() {
  for (const c of pending) c.abort();
  pending.clear();
  edited.clear();
}
export function currentCompany() {
  const store = useAccessStore();
  return store.visitTenantId || store.tenantId;
}
export function companyList() {
  return requestClient.get<{ id: number; name: string }[]>(
    '/hrbp/access/companies',
  );
}
export async function filterCompanyMenus<
  T extends { path: string; children?: T[] },
>(menus: T[]) {
  const hr = menus.find((m) => m.path === 'hrbp' || m.path === '/hrbp');
  if (!hr) return menus;
  try {
    const ctx = await session()('access/context');
    const children = hr.children?.filter((child) =>
      ctx.permissions.some((code: string) =>
        code.startsWith(
          'hrbp:' +
            (child.path === 'report-tasks' ? 'report-task' : child.path) +
            ':',
        ),
      ),
    );
    if (children?.length)
      return menus.map((menu) => (menu === hr ? { ...hr, children } : menu));
  } catch {
    // Keep unrelated modules accessible if the HRBP service is unavailable.
  }
  return menus.filter((menu) => menu !== hr);
}
export function session() {
  const tenant = currentCompany();
  let last = '',
    key = '';
  return async function call(
    path: string,
    method = 'GET',
    data: Row = {},
    file = false,
  ) {
    if (!tenant || tenant !== currentCompany())
      throw Error('公司已切换，请刷新页面');
    const c = new AbortController();
    pending.add(c);
    const body = method === 'GET' ? { params: data } : { data };
    const fingerprint = JSON.stringify([
      method,
      path,
      data instanceof FormData
        ? Array.from(data.values()).map((f) =>
            typeof f === 'string' ? f : [f.name, f.size, f.lastModified],
          )
        : data,
    ]);
    if (method !== 'GET' && last !== fingerprint) {
      last = fingerprint;
      key = requestId();
    }
    try {
      const result = await requestClient.request<any>('/hrbp/' + path, {
        ...body,
        method,
        signal: c.signal,
        headers: {
          ...(data instanceof FormData
            ? { 'Content-Type': 'multipart/form-data' }
            : {}),
          'X-Hrbp-Tenant': String(tenant),
          'X-Request-Id': method === 'GET' ? requestId() : key,
        },
        ...(file
          ? { responseType: 'blob', responseReturn: 'body' as const }
          : {}),
      });
      if (c.signal.aborted || tenant !== currentCompany())
        throw Error('公司已切换');
      if (method !== 'GET') last = '';
      if (file) {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(result);
        a.download = path.startsWith('report-attachments/')
          ? 'attachment.bin'
          : path.includes('template')
            ? '台账模板.xlsx'
            : '汇报汇总.xlsx';
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 5000);
      }
      return result;
    } finally {
      pending.delete(c);
    }
  };
}
