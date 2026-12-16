<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { AccessRecordApi } from '#/api/vehicle/access';

import { ref } from 'vue';

import { Page, useVbenModal } from '@vben/common-ui';

import { message, Tabs } from 'ant-design-vue';

import { ACTION_ICON, TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import { getAccessRecordPage } from '#/api/vehicle/access';
import { EXPORT_MAX_COUNT, fetchAllPages } from '#/utils/fetch-all-pages';
import { fillAccessGateNames } from '#/utils/user-nickname-cache';
import { exportAccessRecordExcel } from '#/utils/vehicle-access-excel';

import { useGridColumns, useGridFormSchema } from './data';
import DetailModal from './modules/detail-modal.vue';
import GateModal from './modules/gate-modal.vue';
import UpdateReasonModal from './modules/update-reason-modal.vue';

const [GateFormModal, gateFormModalApi] = useVbenModal({
  connectedComponent: GateModal,
  destroyOnClose: true,
});

const [UpdateReasonFormModal, updateReasonFormModalApi] = useVbenModal({
  connectedComponent: UpdateReasonModal,
  destroyOnClose: true,
});
const [DetailFormModal, detailFormModalApi] = useVbenModal({
  connectedComponent: DetailModal,
  destroyOnClose: true,
});

const activeTab = ref<'vehicle' | 'visitor'>('vehicle');
const exporting = ref(false);

/**
 * 组装查询参数：列表查询与导出共用，保证导出结果与当前筛选条件一致
 */
function buildQueryParams(type: 0 | 1, formValues: Record<string, any>) {
  return {
    ...formValues,
    type,
    inTime: formValues.inTime
      ? [formValues.inTime[0], formValues.inTime[1]]
      : undefined,
    outTime: formValues.outTime
      ? [formValues.outTime[0], formValues.outTime[1]]
      : undefined,
  };
}

/** 拼出筛选条件描述，写入导出文件的副标题 */
function buildFilterText(formValues: Record<string, any>) {
  const parts: string[] = [];
  if (formValues.name) parts.push(`姓名：${formValues.name}`);
  if (formValues.phone) parts.push(`手机号：${formValues.phone}`);
  if (formValues.plateNumber) parts.push(`车牌号：${formValues.plateNumber}`);
  if (formValues.idCard) parts.push(`身份证号：${formValues.idCard}`);
  if (formValues.reason) parts.push(`事由：${formValues.reason}`);
  if (formValues.status === 1 || formValues.status === 2) {
    parts.push(`状态：${formValues.status === 1 ? '已进门' : '已出门'}`);
  }
  const timeRange = (value: unknown, label: string) => {
    if (Array.isArray(value) && value[0] && value[1]) {
      parts.push(`${label}：${value[0]} ~ ${value[1]}`);
    }
  };
  timeRange(formValues.inTime, '进门时间');
  timeRange(formValues.outTime, '出门时间');
  return parts.length > 0 ? parts.join('，') : '全部记录';
}

/** 导出入出记录为美化后的 Excel */
async function handleExport(recordType: 0 | 1) {
  const gridApi = recordType === 0 ? vehicleGridApi : visitorGridApi;
  const formValues = await gridApi.formApi.getValues();
  exporting.value = true;
  const hideLoading = message.loading({
    content: '正在导出入出记录…',
    duration: 0,
  });
  try {
    const { list, truncated } =
      await fetchAllPages<AccessRecordApi.AccessRecord>({
        fetchPage: (pageNo, pageSize) =>
          getAccessRecordPage({
            pageNo,
            pageSize,
            ...buildQueryParams(recordType, formValues),
          }),
      });
    if (list.length === 0) {
      message.warning('当前筛选条件下没有可导出的记录');
      return;
    }
    // 导出内容里的「进门岗 / 出门岗」与列表保持一致，同样用昵称回填
    await fillAccessGateNames(list);
    await exportAccessRecordExcel({
      type: recordType,
      records: list,
      filterText: buildFilterText(formValues),
    });
    if (truncated) {
      message.warning(
        `记录过多，仅导出前 ${EXPORT_MAX_COUNT} 条，请缩小筛选范围后重试`,
      );
    } else {
      message.success(`已导出 ${list.length} 条记录`);
    }
  } catch (error) {
    console.error('出入记录导出失败:', error);
    message.error('导出失败，请重试');
  } finally {
    hideLoading();
    exporting.value = false;
  }
}

function handleRefresh() {
  if (activeTab.value === 'vehicle') {
    vehicleGridApi.query();
  } else {
    visitorGridApi.query();
  }
}

function handleGate(mode: 'in' | 'out', row: AccessRecordApi.AccessRecord) {
  gateFormModalApi
    .setData(
      mode === 'in'
        ? {
            mode,
            type: row.type,
            reservationId: row.reservationId,
            label: row.name,
          }
        : { mode, id: row.id!, label: row.name },
    )
    .open();
}

function handleUpdateReason(row: AccessRecordApi.AccessRecord) {
  updateReasonFormModalApi.setData(row).open();
}

function handleDetail(row: AccessRecordApi.AccessRecord) {
  detailFormModalApi.setData({ id: row.id }).open();
}

function createAccessGrid(type: 0 | 1) {
  return useVbenVxeGrid({
    formOptions: {
      schema: useGridFormSchema(type),
    },
    gridOptions: {
      columns: useGridColumns(type),
      height: 'auto',
      keepSource: true,
      size: 'small',
      proxyConfig: {
        ajax: {
          query: async ({ page }, formValues) => {
            const result = await getAccessRecordPage({
              pageNo: page.currentPage,
              pageSize: page.pageSize,
              ...buildQueryParams(type, formValues),
            });
            // 后端只返回门岗操作人 id，用本地昵称缓存回填「进门岗 / 出门岗」
            await fillAccessGateNames(result?.list ?? []);
            return result;
          },
        },
      },
      rowConfig: {
        keyField: 'id',
        isHover: true,
      },
      toolbarConfig: {
        custom: true,
        refresh: true,
        search: true,
      },
    } as VxeTableGridOptions<AccessRecordApi.AccessRecord>,
  });
}

const [VehicleGrid, vehicleGridApi] = createAccessGrid(0);
const [VisitorGrid, visitorGridApi] = createAccessGrid(1);
</script>

<template>
  <Page auto-content-height>
    <GateFormModal @success="handleRefresh" />
    <DetailFormModal />
    <UpdateReasonFormModal @success="handleRefresh" />
    <Tabs
      v-model:active-key="activeTab"
      class="access-tabs"
      size="small"
      :tab-bar-gutter="16"
    >
      <Tabs.TabPane key="vehicle" tab="车辆记录">
        <VehicleGrid>
          <template #toolbar-tools>
            <TableAction
              :actions="[
                {
                  label: '导出表格',
                  type: 'primary',
                  icon: ACTION_ICON.DOWNLOAD,
                  loading: exporting,
                  onClick: () => handleExport(0),
                },
              ]"
            />
          </template>
          <template #actions="{ row }">
            <TableAction
              :actions="[
                {
                  label: '详情',
                  type: 'link',
                  icon: ACTION_ICON.VIEW,
                  auth: ['vehicle:access:query'],
                  onClick: handleDetail.bind(null, row),
                },
                {
                  label: '进门',
                  type: 'link',
                  icon: ACTION_ICON.AUDIT,
                  auth: ['vehicle:access:in'],
                  ifShow: row.status === 0,
                  onClick: handleGate.bind(null, 'in', row),
                },
                {
                  label: '出门',
                  type: 'link',
                  icon: ACTION_ICON.CLOSE,
                  auth: ['vehicle:access:out'],
                  ifShow: row.status === 1,
                  // 出门不可撤销，且「出门」会顶替「进门」出现在同一位置，需二次确认防误触
                  popConfirm: {
                    title: '确认让该记录出门？出门后不可撤销',
                    okText: '确认出门',
                    cancelText: '取消',
                    confirm: () => handleGate('out', row),
                  },
                },
              ]"
            />
          </template>
        </VehicleGrid>
      </Tabs.TabPane>
      <Tabs.TabPane key="visitor" tab="人员记录">
        <VisitorGrid>
          <template #toolbar-tools>
            <TableAction
              :actions="[
                {
                  label: '导出表格',
                  type: 'primary',
                  icon: ACTION_ICON.DOWNLOAD,
                  loading: exporting,
                  onClick: () => handleExport(1),
                },
              ]"
            />
          </template>
          <template #actions="{ row }">
            <TableAction
              :actions="[
                {
                  label: '详情',
                  type: 'link',
                  icon: ACTION_ICON.VIEW,
                  auth: ['vehicle:access:query'],
                  onClick: handleDetail.bind(null, row),
                },
                {
                  label: '进门',
                  type: 'link',
                  icon: ACTION_ICON.AUDIT,
                  auth: ['vehicle:access:in'],
                  ifShow: row.status === 0,
                  onClick: handleGate.bind(null, 'in', row),
                },
                {
                  label: '出门',
                  type: 'link',
                  icon: ACTION_ICON.CLOSE,
                  auth: ['vehicle:access:out'],
                  ifShow: row.status === 1,
                  // 出门不可撤销，且「出门」会顶替「进门」出现在同一位置，需二次确认防误触
                  popConfirm: {
                    title: '确认让该记录出门？出门后不可撤销',
                    okText: '确认出门',
                    cancelText: '取消',
                    confirm: () => handleGate('out', row),
                  },
                },
                {
                  label: '补充事由',
                  type: 'link',
                  icon: ACTION_ICON.EDIT,
                  auth: ['vehicle:access:update-reason'],
                  ifShow: !row.reason,
                  onClick: handleUpdateReason.bind(null, row),
                },
              ]"
            />
          </template>
        </VisitorGrid>
      </Tabs.TabPane>
    </Tabs>
  </Page>
</template>

<style scoped>
.access-tabs {
  height: 100%;
  min-height: 0;
}

:deep(.access-tabs > .ant-tabs-nav) {
  margin: 0 12px 6px;
}

:deep(.access-tabs > .ant-tabs-content-holder),
:deep(.access-tabs .ant-tabs-content),
:deep(.access-tabs .ant-tabs-tabpane) {
  height: 100%;
  min-height: 0;
}

:deep(.access-tabs .ant-tabs-tab) {
  padding: 7px 4px;
}

:deep(.access-tabs .vben-vxe-grid) {
  height: 100%;
  min-height: 0;
  padding-top: 0;
}
</style>
