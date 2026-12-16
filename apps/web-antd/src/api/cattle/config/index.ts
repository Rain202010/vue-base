import { requestClient } from '#/api/request';

export namespace CattleConfigApi {
  export interface PriceConfig {
    id: number;
    weightMin: number;
    weightMax: number;
    unitPrice: number;
    sort: number;
  }

  export interface GlobalConfig {
    id: number;
    configKey: string;
    configValue: string;
    remark: string;
  }
}

export function getPriceConfigList() {
  return requestClient.get<CattleConfigApi.PriceConfig[]>(
    '/cattle/config/price/list',
  );
}

export function createPriceConfig(data: any) {
  return requestClient.post('/cattle/config/price/create', data);
}

export function updatePriceConfig(data: any) {
  return requestClient.put('/cattle/config/price/update', data);
}

export function deletePriceConfig(id: number) {
  return requestClient.delete(`/cattle/config/price/delete?id=${id}`);
}

export function getGlobalConfigList() {
  return requestClient.get<CattleConfigApi.GlobalConfig[]>(
    '/cattle/config/global/list',
  );
}

export function updateGlobalConfig(data: any) {
  return requestClient.put('/cattle/config/global/update', data);
}