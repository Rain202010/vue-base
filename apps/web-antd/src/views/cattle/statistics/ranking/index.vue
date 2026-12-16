<script lang="ts" setup>
import type { CattleStatisticsApi } from '#/api/cattle/statistics';

import { onMounted, ref } from 'vue';

import { Page } from '@vben/common-ui';

import { Card, Empty, Select, Spin, Table } from 'ant-design-vue';

import { getCattleEfficiencyRanking } from '#/api/cattle/statistics';

const loading = ref(false);
const rankingData = ref<CattleStatisticsApi.CattleEfficiencyItem[]>([]);
const sortBy = ref<'avgDailyGain' | 'estimatedProfit' | 'costPerJin'>(
  'avgDailyGain',
);
const asc = ref<0 | 1>(0);
const topN = ref(20);

const columns = [
  { title: '排名', key: 'rank', width: 60 },
  { title: '耳标号', dataIndex: 'earTag', key: 'earTag', width: 100 },
  { title: '圈号', dataIndex: 'penCode', key: 'penCode', width: 80 },
  {
    title: '到场日期',
    dataIndex: 'arrivalDate',
    key: 'arrivalDate',
    width: 110,
  },
  { title: '在场天数', dataIndex: 'daysInFarm', key: 'daysInFarm', width: 90 },
  {
    title: '到场重量(斤)',
    dataIndex: 'arrivalWeight',
    key: 'arrivalWeight',
    width: 120,
  },
  {
    title: '预估重量(斤)',
    dataIndex: 'estimatedWeight',
    key: 'estimatedWeight',
    width: 120,
  },
  { title: '增重(斤)', dataIndex: 'weightGain', key: 'weightGain', width: 100 },
  {
    title: '日均增重(斤)',
    dataIndex: 'avgDailyGain',
    key: 'avgDailyGain',
    width: 120,
  },
  { title: '总成本(元)', dataIndex: 'totalCost', key: 'totalCost', width: 110 },
  {
    title: '预估利润(元)',
    dataIndex: 'estimatedProfit',
    key: 'estimatedProfit',
    width: 120,
  },
  {
    title: '每斤成本(元)',
    dataIndex: 'costPerJin',
    key: 'costPerJin',
    width: 120,
  },
];

async function loadRanking() {
  loading.value = true;
  try {
    const data = await getCattleEfficiencyRanking({
      sortBy: sortBy.value,
      topN: topN.value,
      asc: asc.value === 1,
    });
    rankingData.value = data || [];
  } catch {
    rankingData.value = [];
  } finally {
    loading.value = false;
  }
}

onMounted(async () => {
  await loadRanking();
});
</script>

<template>
  <Page auto-content-height>
    <Card title="单头牛效率排行">
      <template #extra>
        <div class="flex items-center gap-2">
          <span class="text-sm text-gray-500">排序:</span>
          <Select
            v-model:value="sortBy"
            style="width: 140px"
            size="small"
            :options="[
              { label: '日均增重', value: 'avgDailyGain' },
              { label: '预估利润', value: 'estimatedProfit' },
              { label: '每斤成本', value: 'costPerJin' },
            ]"
            @change="loadRanking"
          />
          <span class="text-sm text-gray-500">顺序:</span>
          <Select
            v-model:value="asc"
            style="width: 100px"
            size="small"
            :options="[
              { label: '降序', value: 0 },
              { label: '升序', value: 1 },
            ]"
            @change="loadRanking"
          />
          <span class="text-sm text-gray-500">Top:</span>
          <Select
            v-model:value="topN"
            style="width: 80px"
            size="small"
            :options="[
              { label: '10', value: 10 },
              { label: '20', value: 20 },
              { label: '50', value: 50 },
            ]"
            @change="loadRanking"
          />
        </div>
      </template>
      <Spin :spinning="loading">
        <Table
          :columns="columns"
          :data-source="rankingData"
          :pagination="false"
          row-key="cattleId"
          bordered
          size="small"
          :scroll="{ x: 1400 }"
        >
          <template #bodyCell="{ column, index, record }">
            <template v-if="column.key === 'rank'">
              {{ index + 1 }}
            </template>
            <template v-if="column.key === 'estimatedProfit'">
              <span
                :style="{
                  color: (record.estimatedProfit ?? 0) >= 0 ? 'green' : 'red',
                }"
              >
                {{
                  record.estimatedProfit != null
                    ? record.estimatedProfit.toFixed(2)
                    : '-'
                }}
              </span>
            </template>
            <template v-if="column.key === 'avgDailyGain'">
              {{
                record.avgDailyGain != null
                  ? record.avgDailyGain.toFixed(2)
                  : '-'
              }}
            </template>
            <template v-if="column.key === 'totalCost'">
              {{ record.totalCost != null ? record.totalCost.toFixed(2) : '-' }}
            </template>
            <template v-if="column.key === 'costPerJin'">
              {{
                record.costPerJin != null ? record.costPerJin.toFixed(2) : '-'
              }}
            </template>
            <template v-if="column.key === 'arrivalWeight'">
              {{
                record.arrivalWeight != null
                  ? record.arrivalWeight.toFixed(2)
                  : '-'
              }}
            </template>
            <template v-if="column.key === 'estimatedWeight'">
              {{
                record.estimatedWeight != null
                  ? record.estimatedWeight.toFixed(2)
                  : '-'
              }}
            </template>
            <template v-if="column.key === 'weightGain'">
              {{
                record.weightGain != null ? record.weightGain.toFixed(2) : '-'
              }}
            </template>
          </template>
          <template #emptyText>
            <Empty description="暂无排行数据" />
          </template>
        </Table>
      </Spin>
    </Card>
  </Page>
</template>
