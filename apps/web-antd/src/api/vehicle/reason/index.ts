import { requestClient } from '#/api/request';

export namespace VisitorReasonApi {
  export interface VisitorReason {
    id?: number;
    name: string;
    sort: number;
    status: number;
    statusName?: string;
    createTime?: string;
  }
}

/** 来访事由列表 */
export function getVisitorReasonList() {
  return requestClient.get<VisitorReasonApi.VisitorReason[]>(
    '/vehicle/reason/list',
  );
}

/** 创建来访事由 */
export function createVisitorReason(data: VisitorReasonApi.VisitorReason) {
  return requestClient.post<number>('/vehicle/reason/create', data);
}

/** 修改来访事由 */
export function updateVisitorReason(data: VisitorReasonApi.VisitorReason) {
  return requestClient.put<boolean>('/vehicle/reason/update', data);
}

/** 删除来访事由 */
export function deleteVisitorReason(id: number) {
  return requestClient.delete<boolean>('/vehicle/reason/delete', {
    params: { id },
  });
}
