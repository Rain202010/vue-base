<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { CattleWeightApi } from '#/api/cattle/weight';

import { ref } from 'vue';

import { Page, useVbenModal } from '@vben/common-ui';

import { message, Select } from 'ant-design-vue';

import { ACTION_ICON, TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import { getCattleInfoPage } from '#/api/cattle/info';
import {
  deleteWeightRecord,
  getWeightList,
} from '#/api/cattle/weight';
import { $t } from '#/locales';

import { useGridColumns } from './data';
import Form from './modules/form.vue';

const selectedCattleId = ref<number>();

const [FormModal, formModalApi] = useVbenModal({
  connectedComponent: Form,
  destroyOnClose: true,
});

function handleRefresh() {
  if (selectedCattleId.value) {
    gridApi.query();
  }
}

function handleCreate() {
  formModalApi.setData({ cattleId: selectedCattleId.value }).open();
}

async function handleDelete(row: CattleWeightApi.WeightRecord) {
  const hideLoading = message.loading({
    content: $t('ui.actionMessage.deleting', ['称重记录']),
    duration: 0,
  });
  try {
    await deleteWeightRecord(row.id!);
    message.success($t('ui.actionMessage.deleteSuccess', ['称重记录']));
    handleRefresh();
  } finally {
    hideLoading();
  }
}

const cattleOptions = ref<{ label: string; value: number }[]>([]);

async function loadCattleOptions() {
  const res = await getCattleInfoPage({ pageNo: 1, pageSize: 9999, status: 0 });
  cattleOptions.value = (res.list || []).map((item: any) => ({
    label: `${item.earTag} (${item.penCode})`,
    value: item.id,
  }));
}

loadCattleOptions();

const [Grid, gridApi] = useVbenVxeGrid({
  formOptions: {
    schema: [],
  },
  gridOptions: {
    columns: useGridColumns(),
    height: 'auto',
    keepSource: true,
    proxyConfig: {
      ajax: {
        query: async () => {
          if (!selectedCattleId.value) {
            return { list: [], total: 0 };
          }
          const list = await getWeightList(selectedCattleId.value);
          return { list, total: list.length };
        },
      },
    },
    rowConfig: {
      keyField: 'id',
      isHover: true,
    },
    toolbarConfig: {
      refresh: true,
      search: false,
    },
  } as VxeTableGridOptions<CattleWeightApi.WeightRecord>,
});
</script>

<template>
  <Page auto-content-height>
    <FormModal @success="handleRefresh" />
    <Grid>
      <template #toolbar-tools>
        <div class="flex items-center gap-2">
          <span class="text-sm">选择牛只：</span>
          <Select
            v-model:value="selectedCattleId"
            :options="cattleOptions"
            placeholder="请选择牛只查看称重记录"
            show-search
            :filter-option="(input: string, option: any) => option.label.includes(input)"
            style="width: 260px"
            @change="handleRefresh"
          />
          <TableAction
            :actions="[
              {
                label: $t('ui.actionTitle.create', ['称重记录']),
                type: 'primary',
                icon: ACTION_ICON.ADD,
                onClick: handleCreate,
              },
            ]"
          />
        </div>
      </template>
      <template #actions="{ row }">
        <TableAction
          :actions="[
            {
              label: $t('common.delete'),
              type: 'link',
              danger: true,
              icon: ACTION_ICON.DELETE,
              popConfirm: {
                title: $t('ui.actionMessage.deleteConfirm', ['称重记录']),
                confirm: handleDelete.bind(null, row),
              },
            },
          ]"
        />
      </template>
    </Grid>
  </Page>
</template>
