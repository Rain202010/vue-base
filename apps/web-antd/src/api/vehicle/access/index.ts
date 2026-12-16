import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

export namespace AccessRecordApi {
  export interface AccessRecord {
    id?: number;
    type: number;
    typeName?: string;
    reservationId: number;
    plateNumber?: string;
    idCard?: string;
    name: string;
    deptId?: number;
    deptName?: string;
    reason?: string;
    inTime?: string;
    outTime?: string;
    inGateUserId?: number;
    inGateUserName?: string;
    inGateDeptName?: string;
    outGateUserId?: number;
    outGateUserName?: string;
    outGateDeptName?: string;
    inRemark?: string;
    outRemark?: string;
    status: number;
    statusName?: string;
    createTime?: string;
  }
}

/** 出入记录分页查询 */
export interface AccessRecordPageParams extends PageParam {
  deptId?: number;
  idCard?: string;
  inTime?: string[];
  name?: string;
  outTime?: string[];
  phone?: string;
  plateNumber?: string;
  reason?: string;
  status?: number;
  type?: number;
}

export function getAccessRecordPage(params: AccessRecordPageParams) {
  return requestClient.get<PageResult<AccessRecordApi.AccessRecord>>(
    '/vehicle/access/page',
    { params },
  );
}

/** 出入记录详情 */
export function getAccessRecord(id: number) {
  return requestClient.get<AccessRecordApi.AccessRecord>(
    '/vehicle/access/get',
    { params: { id } },
  );
}

/** 进门操作 */
export function accessRecordIn(data: {
  remark?: string;
  reservationId: number;
  type: number;
}) {
  return requestClient.post('/vehicle/access/in', data);
}

/** 出门操作 */
export function accessRecordOut(data: { id: number; remark?: string }) {
  return requestClient.post('/vehicle/access/out', data);
}

/** 补充事由 */
export function updateAccessRecordReason(data: { id: number; reason: string }) {
  return requestClient.post('/vehicle/access/update-reason', data);
}
