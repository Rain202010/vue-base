import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

export namespace CattleInfoApi {
  export interface CattleInfo {
    id: number;
    earTag: string;
    penId: number;
    penCode: string;
    arrivalDate: string;
    daysInFarm: number;
    arrivalWeight: number;
    arrivalPrice: number;
    lastWeighDate: string;
    lastWeighWeight: number;
    estimatedWeight: number;
    avgDailyGain: number;
    estimatedUnitPrice: number;
    estimatedValue: number;
    totalCost: number;
    feedCostTotal: number;
    medicineCostTotal: number;
    laborCostTotal: number;
    depreciationCostTotal: number;
    otherCostTotal: number;
    estimatedProfit: number;
    status: number;
    remark: string;
    createTime: string;
  }
}

export function getCattleInfoPage(params: PageParam) {
  return requestClient.get<PageResult<CattleInfoApi.CattleInfo>>(
    '/cattle/info/page',
    { params },
  );
}

export function getCattleInfo(id: number) {
  return requestClient.get<CattleInfoApi.CattleInfo>(
    `/cattle/info/get?id=${id}`,
  );
}

export function createCattleInfo(data: any) {
  return requestClient.post('/cattle/info/create', data);
}

export function updateCattleInfo(data: any) {
  return requestClient.put('/cattle/info/update', data);
}

export function deleteCattleInfo(id: number) {
  return requestClient.delete(`/cattle/info/delete?id=${id}`);
}

export function getCattleListByPen(penId: number) {
  return requestClient.get<CattleInfoApi.CattleInfo[]>(
    `/cattle/info/list-by-pen?penId=${penId}`,
  );
}
