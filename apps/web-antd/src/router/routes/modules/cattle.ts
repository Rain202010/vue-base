import type { RouteRecordRaw } from 'vue-router';

const routes: RouteRecordRaw[] = [
  {
    path: '/cattle',
    name: 'CattleCenter',
    meta: {
      title: '养牛管理',
      icon: 'lucide:cow',
      keepAlive: true,
      hideInMenu: true,
    },
    children: [
      {
        path: 'info/detail/:id',
        name: 'CattleInfoDetail',
        meta: {
          title: '牛只详情',
          activePath: '/cattle/info',
        },
        component: () => import('#/views/cattle/info/detail/index.vue'),
      },
      {
        path: 'sale/detail/:id',
        name: 'CattleSaleDetail',
        meta: {
          title: '出售详情',
          activePath: '/cattle/sale',
        },
        component: () => import('#/views/cattle/sale/detail/index.vue'),
      },
      {
        path: 'statistics/alert',
        name: 'CattleStatisticsAlert',
        meta: {
          title: '预警中心',
          activePath: '/cattle/statistics/alert',
        },
        component: () => import('#/views/cattle/statistics/alert/index.vue'),
      },
      {
        path: 'statistics/dashboard',
        name: 'CattleStatisticsDashboard',
        meta: {
          title: '综合仪表盘',
          activePath: '/cattle/statistics/dashboard',
        },
        component: () => import('#/views/cattle/statistics/dashboard/index.vue'),
      },
      {
        path: 'statistics/inventory',
        name: 'CattleStatisticsInventory',
        meta: {
          title: '存栏分析',
          activePath: '/cattle/statistics/inventory',
        },
        component: () => import('#/views/cattle/statistics/inventory/index.vue'),
      },
      {
        path: 'statistics/business',
        name: 'CattleStatisticsBusiness',
        meta: {
          title: '经营分析',
          activePath: '/cattle/statistics/business',
        },
        component: () => import('#/views/cattle/statistics/business/index.vue'),
      },
      {
        path: 'statistics/cost',
        name: 'CattleStatisticsCost',
        meta: {
          title: '成本对比',
          activePath: '/cattle/statistics/cost',
        },
        component: () => import('#/views/cattle/statistics/cost/index.vue'),
      },
      {
        path: 'statistics/ranking',
        name: 'CattleStatisticsRanking',
        meta: {
          title: '效率排行',
          activePath: '/cattle/statistics/ranking',
        },
        component: () => import('#/views/cattle/statistics/ranking/index.vue'),
      },
      {
        path: 'statistics/scatter',
        name: 'CattleStatisticsScatter',
        meta: {
          title: '关联分析',
          activePath: '/cattle/statistics/scatter',
        },
        component: () => import('#/views/cattle/statistics/scatter/index.vue'),
      },
    ],
  },
];

export default routes;
