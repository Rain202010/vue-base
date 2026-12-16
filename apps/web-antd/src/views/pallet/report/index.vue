<script lang="ts" setup>
import { onMounted, reactive, ref } from 'vue';

import { Page } from '@vben/common-ui';

import {
  getOrderSummary,
  getOwnerSimpleList,
  getReportStockOverview,
  getStockInSummary,
  getStockOutSummary,
} from '#/api/pallet';

const loading = ref(false);
const owners = ref<any[]>([]);
const range = ref<string[]>([]);
const ownerId = ref<number>();
const data = reactive<any>({
  stockIn: [],
  stockOut: [],
  order: [],
  overview: [],
});
const columns = [
  { title: '货主', dataIndex: 'ownerName' },
  { title: '总数量', dataIndex: 'totalQuantity' },
  { title: '单据数', dataIndex: 'billCount' },
];

async function load() {
  loading.value = true;
  try {
    const startDate = range.value?.[0];
    const endDate = range.value?.[1];
    const params = {
      ownerId: ownerId.value,
      startTime: startDate ? `${startDate} 00:00:00` : undefined,
      endTime: endDate ? `${endDate} 23:59:59` : undefined,
    };
    [data.stockIn, data.stockOut, data.order, data.overview] =
      await Promise.all([
        getStockInSummary(params),
        getStockOutSummary(params),
        getOrderSummary(params),
        getReportStockOverview(),
      ]);
  } finally {
    loading.value = false;
  }
}

onMounted(async () => {
  owners.value = await getOwnerSimpleList();
  await load();
});
</script>

<template>
  <Page>
    <a-card class="mb-4">
      <a-space wrap>
        <a-select
          v-model:value="ownerId"
          allow-clear
          show-search
          option-filter-prop="name"
          placeholder="选择货主"
          style="width: 220px"
          :options="owners"
          :field-names="{ label: 'name', value: 'id' }"
        />
        <a-range-picker
          v-model:value="range"
          value-format="YYYY-MM-DD"
        />
        <a-button type="primary" :loading="loading" @click="load">
          查询
        </a-button>
      </a-space>
    </a-card>
    <a-spin :spinning="loading">
      <a-row :gutter="16">
        <a-col :span="12">
          <a-card title="入库统计" class="mb-4">
            <a-table
              size="small"
              :pagination="false"
              :columns="columns"
              :data-source="data.stockIn"
            />
          </a-card>
        </a-col>
        <a-col :span="12">
          <a-card title="出库统计" class="mb-4">
            <a-table
              size="small"
              :pagination="false"
              :columns="columns"
              :data-source="data.stockOut"
            />
          </a-card>
        </a-col>
        <a-col :span="12">
          <a-card title="开单统计">
            <a-table
              size="small"
              :pagination="false"
              :columns="columns"
              :data-source="data.order"
            />
          </a-card>
        </a-col>
        <a-col :span="12">
          <a-card title="库存总览">
            <a-table
              size="small"
              :pagination="false"
              :columns="[
                { title: '货主', dataIndex: 'ownerName' },
                { title: '库存总量', dataIndex: 'totalQuantity' },
                { title: '工厂数量', dataIndex: 'factoryCount' },
              ]"
              :data-source="data.overview"
            />
          </a-card>
        </a-col>
      </a-row>
    </a-spin>
  </Page>
</template>
