import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

export namespace VehicleReservationApi {
  export interface VehicleReservation {
    /** 数据库主键 */
    id?: number;
    /** 预约编码（桥接请求号，仅数字部分）；未关联桥接请求时为 null */
    bridgeRequestId?: null | string;
    plateNumber: string;
    driverName: string;
    phone: string;
    purpose: string;
    estimatedArrivalTime: string;
    approveDeptId: number;
    approveDeptName?: string;
    status: number;
    statusName?: string;
    /** 预约来源：0-H5预约，1-后台预约 */
    source?: number;
    sourceName?: string;
    approver?: number;
    approverName?: string;
    approveTime?: string;
    approveRemark?: string;
    /** 后端可选返回，用于隐藏已经进门的重复操作入口 */
    hasAccessRecord?: boolean;
    /** 进出门状态：0-未进门，1-已进门，2-已出门 */
    accessStatus?: null | number;
    /** 进出门状态名称（后端直接返回，展示用） */
    accessStatusName?: null | string;
    /** 预约时上传的现场图片 */
    imageUrls?: string[];
    createTime?: string;
  }
}

/** 车辆预约分页查询 */
export interface VehicleReservationPageParams extends PageParam {
  approveDeptId?: number;
  bridgeRequestId?: string;
  createTime?: string[];
  driverName?: string;
  phone?: string;
  plateNumber?: string;
  purpose?: string;
  status?: number;
  source?: number;
}

export function getVehicleReservationPage(
  params: VehicleReservationPageParams,
) {
  return requestClient.get<
    PageResult<VehicleReservationApi.VehicleReservation>
  >('/vehicle/reservation/page', { params });
}

/**
 * 车辆预约分页查询（不限预约时间）。
 * 与 {@link getVehicleReservationPage} 走同一后端地址，但会剔除 createTime，
 * 由后端返回全部时间范围内的数据（对应列表页「预约时间-全部」）。
 */
export function getVehicleReservationPageAll(
  params: VehicleReservationPageParams,
) {
  const query = { ...params };
  delete query.createTime;
  return getVehicleReservationPage(query);
}

/** 车辆预约详情 */
export function getVehicleReservation(id: number) {
  return requestClient.get<VehicleReservationApi.VehicleReservation>(
    '/vehicle/reservation/get',
    { params: { id } },
  );
}

/** 车辆预约审核通过 */
export function approveVehicleReservation(data: {
  id: number;
  remark?: string;
}) {
  return requestClient.post('/vehicle/reservation/approve', data);
}

/** 车辆预约驳回 */
export function rejectVehicleReservation(data: { id: number; remark: string }) {
  return requestClient.post('/vehicle/reservation/reject', data);
}
