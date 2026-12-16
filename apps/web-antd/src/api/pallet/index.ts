import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

export namespace PalletApi {
  export interface Simple {
    id: number;
    name: string;
    code?: string;
    defaultFactory?: boolean;
  }
  export interface Owner extends Partial<
    Record<
      'address' | 'contactPerson' | 'contactPhone' | 'createTime' | 'remark',
      string
    >
  > {
    id?: number;
    name: string;
    status: number;
    sort?: number;
  }
  export interface Factory extends Partial<
    Record<
      | 'address'
      | 'contactPerson'
      | 'contactPhone'
      | 'createTime'
      | 'ownerName'
      | 'remark',
      string
    >
  > {
    id?: number;
    defaultFactory?: boolean;
    ownerId: number;
    name: string;
    status: number;
    sort?: number;
  }
  export interface Product extends Partial<
    Record<'code' | 'createTime' | 'remark' | 'spec', string>
  > {
    id?: number;
    name: string;
    status: number;
    sort?: number;
  }
  export interface DocumentItem {
    id?: number;
    direction?: 1 | 2;
    directionName?: string;
    palletId: number;
    palletName?: string;
    palletCode?: string;
    quantity: number;
  }
  export interface ProductItem {
    productName?: string;
    quantity: number;
  }
  export interface Document {
    id: number;
    no: string;
    ownerId?: number;
    ownerName: string;
    factoryId?: number;
    factoryName: string;
    palletId?: number;
    palletName: string;
    palletCode?: string;
    quantity?: number;
    orderType?: number;
    orderTypeName?: string;
    delivery?: boolean;
    carry?: boolean;
    deliveryItems?: DocumentItem[];
    carryItems?: DocumentItem[];
    items?: DocumentItem[];
    status?: number;
    statusName?: string;
    completed?: 0 | 1;
    completedName?: string;
    hasGoods?: 0 | 1 | boolean;
    hasGoodsName?: string;
    productItems?: ProductItem[];
    orderTime?: string;
    passTime?: string;
    inTime?: string;
    outTime?: string;
    auditOpinion?: string;
    auditUserId?: number;
    auditUserName?: string;
    handlerId?: number;
    handlerName?: string;
    licensePlate?: string;
    deptId?: number;
    deptName?: string;
    departmentName?: string;
    handlerDeptName?: string;
    operatorName?: string;
    createUserName?: string;
    creatorName?: string;
    createTime?: string;
    remark?: string;
    withdrawUserId?: number;
    withdrawUserName?: string;
    withdrawTime?: string;
    withdrawReason?: string;
  }
  export interface StockRecord extends Document {
    beforeQuantity: number;
    bizType: number;
    bizTypeName?: string;
    bizNo: string;
    handlerId?: number;
    handlerName?: string;
    totalQuantity: number;
    recordTime: string;
    sourceRecordId?: number;
  }
  export interface Stock extends Document {
    availableQuantity: number;
    lockedInQuantity: number;
    lockedOutQuantity: number;
    quantity: number;
  }
  export interface Summary {
    ownerId?: number;
    ownerName: string;
    totalQuantity: number;
    billCount?: number;
    factoryCount?: number;
  }
  export interface CreateOrderRequest {
    ownerId: number;
    factoryId: number;
    delivery: boolean;
    carry: boolean;
    deliveryItems: DocumentItem[];
    carryItems: DocumentItem[];
    hasGoods: boolean;
    productItems?: ProductItem[];
    remark?: string;
  }
  export interface InventoryCheckRequest {
    ownerId: number;
    factoryId: number;
    palletId: number;
    quantity: number;
    reason: string;
  }
  export interface UserOwnerUpdateRequest {
    userId: number;
    ownerIds: number[];
  }
  export interface StockOffsetRequest {
    sourceRecordId: number;
    quantity: number;
    reason: string;
  }
  export interface CorrectOrderQuantityRequest {
    orderId: number;
    itemId: number;
    quantity: number;
    reason: string;
  }
  export interface WithdrawOrderRequest {
    id: number;
    reason: string;
  }
  export interface OrderCorrectionLog {
    id?: number;
    correctionNo: string;
    orderItemId: number;
    beforeQuantity: number;
    afterQuantity: number;
    stockDelta: number;
    stockRecordId?: number;
    reason: string;
    handlerId?: number;
    handlerName?: string;
    correctionTime: string;
  }
}

const page = <T>(url: string, params: PageParam) =>
  requestClient.get<PageResult<T>>(url, { params });
const get = <T>(url: string, id: number) =>
  requestClient.get<T>(url, { params: { id } });
const remove = (url: string, id: number) =>
  requestClient.delete(url, { params: { id } });

export const getOwnerPage = (params: PageParam) =>
  page<PalletApi.Owner>('/pallet/owner/page', params);
export const getOwnerSimpleList = () =>
  requestClient.get<PalletApi.Simple[]>('/pallet/owner/simple-list');
export const getOwner = (id: number) =>
  get<PalletApi.Owner>('/pallet/owner/get', id);
export const createOwner = (data: PalletApi.Owner) =>
  requestClient.post('/pallet/owner/create', data);
export const updateOwner = (data: PalletApi.Owner) =>
  requestClient.put('/pallet/owner/update', data);
export const deleteOwner = (id: number) => remove('/pallet/owner/delete', id);

export const getUserOwnerIds = (userId: number) =>
  requestClient.get<number[]>('/pallet/user-owner/get', {
    params: { userId },
  });
export const updateUserOwners = (data: PalletApi.UserOwnerUpdateRequest) =>
  requestClient.put<boolean>('/pallet/user-owner/update', data);

export const getFactoryPage = (params: PageParam) =>
  page<PalletApi.Factory>('/pallet/factory/page', params);
export const getFactorySimpleList = (ownerId: number) =>
  requestClient.get<PalletApi.Simple[]>('/pallet/factory/simple-list', {
    params: { ownerId },
  });
export const getFactory = (id: number) =>
  get<PalletApi.Factory>('/pallet/factory/get', id);
export const createFactory = (data: PalletApi.Factory) =>
  requestClient.post<number>('/pallet/factory/create', data);
export const updateFactory = (data: PalletApi.Factory) =>
  requestClient.put('/pallet/factory/update', data);
export const deleteFactory = (id: number) =>
  remove('/pallet/factory/delete', id);

export const getProductPage = (params: PageParam) =>
  page<PalletApi.Product>('/pallet/product/page', params);
export const getProductSimpleList = () =>
  requestClient.get<PalletApi.Simple[]>('/pallet/product/simple-list');
export const getProduct = (id: number) =>
  get<PalletApi.Product>('/pallet/product/get', id);
export const createProduct = (data: PalletApi.Product) =>
  requestClient.post('/pallet/product/create', data);
export const updateProduct = (data: PalletApi.Product) =>
  requestClient.put('/pallet/product/update', data);
export const deleteProduct = (id: number) =>
  remove('/pallet/product/delete', id);

export const getOrderPage = (params: PageParam) =>
  page<PalletApi.Document>('/pallet/order/page', params);
export const getOrder = (id: number) =>
  get<PalletApi.Document>('/pallet/order/get', id);
export const createOrder = (data: PalletApi.CreateOrderRequest) =>
  requestClient.post<number>('/pallet/order/create', data);
export const auditOrder = (data: {
  approved: boolean;
  auditOpinion?: string;
  id: number;
}) => requestClient.put('/pallet/order/audit', data);
export const completeOrder = (id: number) =>
  requestClient.put<boolean>('/pallet/order/complete', null, {
    params: { id },
  });
export const withdrawOrder = (data: PalletApi.WithdrawOrderRequest) =>
  requestClient.put<boolean>('/pallet/order/withdraw', data);
export const correctOrderQuantity = (
  data: PalletApi.CorrectOrderQuantityRequest,
) => requestClient.put<number>('/pallet/order/correct-quantity', data);
export const getOrderCorrectionLogList = (orderId: number) =>
  requestClient.get<PalletApi.OrderCorrectionLog[]>(
    '/pallet/order/correction-log-list',
    { params: { orderId } },
  );

export const getPassPage = (params: PageParam) =>
  page<PalletApi.Document>('/pallet/pass/page', params);
export const getPass = (id: number) =>
  get<PalletApi.Document>('/pallet/pass/get', id);
export const getPassPrint = (id: number) =>
  get<PalletApi.Document>('/pallet/pass/print', id);

export const getStockInPage = (params: PageParam) =>
  page<PalletApi.Document>('/pallet/stock-in/page', params);
export const getStockIn = (id: number) =>
  get<PalletApi.Document>('/pallet/stock-in/get', id);
export const auditStockIn = (data: {
  approved: boolean;
  auditOpinion?: string;
  id: number;
}) => requestClient.put('/pallet/stock-in/audit', data);
export const getStockOutPage = (params: PageParam) =>
  page<PalletApi.Document>('/pallet/stock-out/page', params);
export const getStockOut = (id: number) =>
  get<PalletApi.Document>('/pallet/stock-out/get', id);
export const auditStockOut = (data: {
  approved: boolean;
  auditOpinion?: string;
  id: number;
}) => requestClient.put('/pallet/stock-out/audit', data);

export const getStockPage = (params: PageParam) =>
  page<PalletApi.Stock>('/pallet/stock/page', params);
export const getStockRecordPage = (params: PageParam) =>
  page<PalletApi.StockRecord>('/pallet/stock/record-page', params);
export const offsetStock = (data: PalletApi.StockOffsetRequest) =>
  requestClient.post<PalletApi.StockRecord>('/pallet/stock/offset', data);
export const inventoryCheckStock = (data: PalletApi.InventoryCheckRequest) =>
  requestClient.post<PalletApi.StockRecord>(
    '/pallet/stock/inventory-check',
    data,
  );
export const getStockOverview = (ownerId?: number) =>
  requestClient.get<PalletApi.Stock[]>('/pallet/stock/overview', {
    params: { ownerId },
  });
export const getStockInSummary = (params: Record<string, any>) =>
  requestClient.get<PalletApi.Summary[]>('/pallet/report/stock-in-summary', {
    params,
  });
export const getStockOutSummary = (params: Record<string, any>) =>
  requestClient.get<PalletApi.Summary[]>('/pallet/report/stock-out-summary', {
    params,
  });
export const getOrderSummary = (params: Record<string, any>) =>
  requestClient.get<PalletApi.Summary[]>('/pallet/report/order-summary', {
    params,
  });
export const getReportStockOverview = () =>
  requestClient.get<PalletApi.Summary[]>('/pallet/report/stock-overview');
