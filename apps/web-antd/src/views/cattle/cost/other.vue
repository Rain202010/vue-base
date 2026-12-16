<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { CattleCostApi } from '#/api/cattle/cost';

import { Page, useVbenModal } from '@vben/common-ui';

import { ACTION_ICON, TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import { getOtherCostPage } from '#/api/cattle/cost';
import { $t } from '#/locales';

import { useCostGridFormSchema, useOtherGridColumns } from './data';
import OtherForm from './modules/other-form.vue';

const [FormModal, formModalApi] = useVbenModal({
  connectedComponent: OtherForm,
  destroyOnClose: true,
});

function handleRefresh() {
  gridApi.query();
}

function handleCreate() {
  formModalApi.open();
}

const [Grid, gridApi] = useVbenVxeGrid({
  formOptions: {
    schema: useCostGridFormSchema(),
  },
  gridOptions: {
    columns: useOtherGridColumns(),
    height: 'auto',
    keepSource: true,
    proxyConfig: {
      ajax: {
        query: async ({ page }, formValues) => {
          const params: any = {
            pageNo: page.currentPage,
            pageSize: page.pageSize,
            ...formValues,
          };
          if (formValues.dateRange?.length === 2) {
            params.startDate = formValues.dateRange[0];
            params.endDate = formValues.dateRange[1];
          }
          return await getOtherCostPage(params);
        },
      },
    },
    rowConfig: {
      keyField: 'id',
      isHover: true,
    },
    toolbarConfig: {
      refresh: true,
      search: true,
    },
  } as VxeTableGridOptions<CattleCostApi.OtherCost>,
});
</script>

<template>
  <Page auto-content-height>
    <FormModal @success="handleRefresh" />
    <Grid>
      <template #toolbar-tools>
        <TableAction
          :actions="[
            {
              label: $t('ui.actionTitle.create', ['其他费用']),
              type: 'primary',
              icon: ACTION_ICON.ADD,
              onClick: handleCreate,
            },
          ]"
        />
      </template>
    </Grid>
  </Page>
</template>
