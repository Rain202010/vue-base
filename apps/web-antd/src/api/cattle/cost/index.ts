import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

export namespace CattleCostApi {
  export interface FeedCost {
    id: number;
    costDate: string;
    penId: number;
    totalAmount: number;
    headCount: number;
    perHeadAmount: number;
  }

  export interface MedicineCost {
    id: number;
    costDate: string;
    totalAmount: number;
    totalHeadCount: number;
    perHeadAmount: number;
  }

  export interface OtherCost {
    id: number;
    costDate: string;
    costType: number;
    totalAmount: number;
    totalHeadCount: number;
    perHeadAmount: number;
  }
}

export function getFeedCostPage(params: PageParam) {
  return requestClient.get<PageResult<CattleCostApi.FeedCost>>(
    '/cattle/cost/feed/page',
    { params },
  );
}

export function createFeedCost(data: any) {
  return requestClient.post('/cattle/cost/feed/create', data);
}

export function getMedicineCostPage(params: PageParam) {
  return requestClient.get<PageResult<CattleCostApi.MedicineCost>>(
    '/cattle/cost/medicine/page',
    { params },
  );
}

export function createMedicineCost(data: any) {
  return requestClient.post('/cattle/cost/medicine/create', data);
}

export function getOtherCostPage(params: PageParam) {
  return requestClient.get<PageResult<CattleCostApi.OtherCost>>(
    '/cattle/cost/other/page',
    { params },
  );
}

export function createOtherCost(data: any) {
  return requestClient.post('/cattle/cost/other/create', data);
}