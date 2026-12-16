import { requestClient } from '#/api/request';

export namespace BackendReservationApi {
  export interface Reservation {
    id?: number;
    plateNumber: string;
    driverName: string;
    phone: string;
    estimatedArrivalTime: string;
    approveDeptId: number;
    approveDeptName?: string;
    reason?: string;
    status?: number;
    statusName?: string;
    createTime?: string;
  }
}

export function createBackendReservation(data: BackendReservationApi.Reservation) {
  return requestClient.post<number>('/vehicle/backend-reservation/create', data);
}
