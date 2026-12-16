import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

export namespace CattleSaleApi {
  export interface SaleRecord {
    id: number;
    cattleId: number;
    earTag: string;
    penCode: string;
    arrivalDate: string;
    arrivalWeight: number;
    arrivalPrice: number;
    saleDate: string;
    saleWeight: number;
    saleUnitPrice: number;
    saleTotalPrice: number;
    totalCost: number;
    profit: number;
    remark: string;
    createTime: string;
  }
}

export function getSalePage(params: PageParam) {
  return requestClient.get<PageResult<CattleSaleApi.SaleRecord>>(
    '/cattle/sale/page',
    { params },
  );
}

export function getSale(id: number) {
  return requestClient.get<CattleSaleApi.SaleRecord>(
    `/cattle/sale/get?id=${id}`,
  );
}

export function createSale(data: any) {
  return requestClient.post('/cattle/sale/create', data);
}

export function updateSale(data: any) {
  return requestClient.put('/cattle/sale/update', data);
}