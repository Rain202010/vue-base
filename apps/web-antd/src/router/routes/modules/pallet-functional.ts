import type { RouteRecordRaw } from 'vue-router';

/**
 * 卡板业务的隐藏功能页。
 * 菜单由后台下发，此处仅注册无法作为菜单节点配置的新建页面。
 */
const routes: RouteRecordRaw[] = [
  {
    path: '/pallet',
    name: 'PalletFunctional',
    meta: {
      title: '卡板功能页',
      hideInMenu: true,
    },
    children: [
      {
        path: 'order/create',
        name: 'PalletOrderCreate',
        component: () => import('#/views/pallet/order/create.vue'),
        meta: {
          title: '新建开单',
          activePath: '/pallet/order',
          authority: ['pallet:order:create'],
        },
      },
      {
        path: 'stock-record',
        name: 'PalletStockRecord',
        component: () => import('#/views/pallet/stock-record/index.vue'),
        meta: {
          title: '出入库变动',
          authority: ['pallet:stock:query'],
        },
      },
    ],
  },
];

export default routes;
