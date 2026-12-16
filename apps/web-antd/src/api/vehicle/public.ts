import { publicRequestClient } from '#/api/request';

export interface PublicDept {
  id: number;
  name: string;
}

export interface PublicVisitorReason {
  id: number;
  name: string;
}

export interface VehicleReservationCreateData {
  approveDeptId: number;
  driverName: string;
  estimatedArrivalTime: string;
  phone: string;
  plateNumber: string;
  purpose: string;
}

export interface VisitorReservationCreateData {
  idCard?: string;
  name: string;
  phone: string;
  reason?: string;
  /** 来访单位 */
  visitCompany?: string;
  visitDeptId?: number;
}

export function getPublicDeptList() {
  return publicRequestClient.get<PublicDept[]>('/vehicle/dept/list');
}

export function getPublicVisitorReasonList() {
  return publicRequestClient.get<PublicVisitorReason[]>('/vehicle/reason/list');
}

export function createPublicVehicleReservation(
  data: VehicleReservationCreateData,
) {
  return publicRequestClient.post<number>('/vehicle/reservation/create', data);
}

export function createPublicVisitorReservation(
  data: VisitorReservationCreateData,
) {
  return publicRequestClient.post<number>('/vehicle/visitor/create', data);
}
