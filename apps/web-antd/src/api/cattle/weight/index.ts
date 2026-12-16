import { requestClient } from '#/api/request';

export namespace CattleWeightApi {
  export interface WeightRecord {
    id: number;
    cattleId: number;
    weighDate: string;
    weight: number;
    remark: string;
  }
}

export function getWeightList(cattleId: number) {
  return requestClient.get<CattleWeightApi.WeightRecord[]>(
    `/cattle/weight/list?cattleId=${cattleId}`,
  );
}

export function createWeightRecord(data: any) {
  return requestClient.post('/cattle/weight/create', data);
}

export function deleteWeightRecord(id: number) {
  return requestClient.delete(`/cattle/weight/delete?id=${id}`);
}