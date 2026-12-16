import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

export namespace VisitorReservationApi {
  export interface VisitorReservation {
    /** 数据库主键 */
    id?: number;
    /** 预约编码（桥接请求号，仅数字部分）；未关联桥接请求时为 null */
    bridgeRequestId?: null | string;
    name: string;
    idCard?: string;
    phone: string;
    visitDeptId?: number;
    visitDeptName?: string;
    reason?: string;
    /** 来访单位 */
    visitCompany?: string;
    source: number;
    sourceName?: string;
    status: number;
    statusName?: string;
    /** 后端可选返回，用于隐藏已经进门的重复操作入口 */
    hasAccessRecord?: boolean;
    /** 进出门状态：0-未进门，1-已进门，2-已出门 */
    accessStatus?: null | number;
    /** 进出门状态名称（后端直接返回，展示用） */
    accessStatusName?: null | string;
    /** 预约时上传的现场图片 */
    imageUrls?: string[];
    /** 随访人员姓名列表 */
    companions?: null | string[];
    createTime?: string;
  }
}

/** 访客预约分页查询 */
export interface VisitorReservationPageParams extends PageParam {
  bridgeRequestId?: string;
  createTime?: string[];
  idCard?: string;
  name?: string;
  phone?: string;
  reason?: string;
  /** 来访单位（模糊搜索） */
  visitCompany?: string;
  source?: number;
  visitDeptId?: number;
}

export function getVisitorReservationPage(
  params: VisitorReservationPageParams,
) {
  return requestClient.get<
    PageResult<VisitorReservationApi.VisitorReservation>
  >('/vehicle/visitor/page', { params });
}

/**
 * 访客预约分页查询（不限预约时间）。
 * 与 {@link getVisitorReservationPage} 走同一后端地址，但会剔除 createTime，
 * 由后端返回全部时间范围内的数据（对应列表页「预约时间-全部」）。
 */
export function getVisitorReservationPageAll(
  params: VisitorReservationPageParams,
) {
  const query = { ...params };
  delete query.createTime;
  return getVisitorReservationPage(query);
}

/** 访客预约详情 */
export function getVisitorReservation(id: number) {
  return requestClient.get<VisitorReservationApi.VisitorReservation>(
    '/vehicle/visitor/get',
    { params: { id } },
  );
}

/** 刷身份证 */
export function scanIdCard(data: {
  idCard: string;
  name: string;
  phone?: string;
  reason?: string;
  /** 来访单位 */
  visitCompany?: string;
}) {
  return requestClient.post<number>('/vehicle/visitor/scan-id-card', data);
}
