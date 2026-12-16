import { requestClient } from '#/api/request';

export namespace CattlePenApi {
  export interface CattlePen {
    id: number;
    penCode: string;
    barnName: string;
    capacity: number;
    status: number;
    remark: string;
  }
}

export function getCattlePenList() {
  return requestClient.get<CattlePenApi.CattlePen[]>('/cattle/pen/list');
}

export function getCattlePen(id: number) {
  return requestClient.get<CattlePenApi.CattlePen>(`/cattle/pen/get?id=${id}`);
}

export function createCattlePen(data: any) {
  return requestClient.post('/cattle/pen/create', data);
}

export function updateCattlePen(data: any) {
  return requestClient.put('/cattle/pen/update', data);
}

export function deleteCattlePen(id: number) {
  return requestClient.delete(`/cattle/pen/delete?id=${id}`);
}
