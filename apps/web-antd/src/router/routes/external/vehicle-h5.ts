import type { RouteRecordRaw } from 'vue-router';

const routes: RouteRecordRaw[] = [
  {
    path: '/appointment',
    name: 'PublicVehicleAppointment',
    component: () => import('#/views/vehicle/public/index.vue'),
    meta: {
      hideInMenu: true,
      hideInTab: true,
      ignoreAccess: true,
      title: '来访预约',
    },
  },
];

export default routes;
