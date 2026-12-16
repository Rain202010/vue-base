<script lang="ts" setup>
import type { VbenFormSchema } from '#/adapter/form';
import type { VxeTableGridOptions } from '#/adapter/vxe-table';

import { Page } from '@vben/common-ui';

import { useVbenVxeGrid } from '#/adapter/vxe-table';

const props = defineProps<{
  columns: any;
  query: Function;
  schema?: VbenFormSchema[];
  title: string;
}>();

function normalizeDateRanges(values: Record<string, unknown>) {
  return Object.fromEntries(
    Object.entries(values).map(([key, value]) => {
      if (
        Array.isArray(value) &&
        value.length === 2 &&
        value.every((item) => /^\d{4}-\d{2}-\d{2}$/.test(String(item)))
      ) {
        return [key, [`${value[0]} 00:00:00`, `${value[1]} 23:59:59`]];
      }
      return [key, value];
    }),
  );
}

const [Grid, gridApi] = useVbenVxeGrid({
  formOptions: { schema: props.schema ?? [] },
  gridOptions: {
    columns: props.columns,
    height: 'auto',
    proxyConfig: {
      ajax: {
        query: async ({ page }, values) =>
          props.query({
            pageNo: page.currentPage,
            pageSize: page.pageSize,
            ...normalizeDateRanges(values),
          }),
      },
    },
    rowConfig: { keyField: 'id', isHover: true },
    toolbarConfig: { refresh: true, search: !!props.schema?.length },
  } as VxeTableGridOptions,
});

defineExpose({
  getQueryParams: async () =>
    normalizeDateRanges(await gridApi.formApi.getValues()),
  query: () => gridApi.query(),
});
</script>

<template>
  <Page auto-content-height>
    <Grid :table-title="title">
      <template #toolbar-actions><slot name="toolbar-left"></slot></template>
      <template #toolbar-tools><slot name="toolbar"></slot></template>
      <template #actions="scope">
<slot name="actions" v-bind="scope"></slot>
</template>
      <template #expand_content="scope">
        <slot name="expand_content" v-bind="scope"></slot>
      </template>
    </Grid>
  </Page>
</template>
