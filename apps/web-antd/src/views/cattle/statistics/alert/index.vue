<script lang="ts" setup>
import type { PageParam } from '@vben/request';

import type { CattleStatisticsApi } from '#/api/cattle/statistics';

import { onMounted, ref } from 'vue';

import { Page } from '@vben/common-ui';

import { Button, Card, Empty, Spin, Table, Tag, message } from 'ant-design-vue';

import { getAlertList, refreshAlerts } from '#/api/cattle/statistics';

const loading = ref(false);
const refreshing = ref(false);
const alertData = ref<CattleStatisticsApi.AlertItem[]>([]);
const alertType = ref('ALL');
const total = ref(0);
const queryParams = ref<PageParam>({
  pageNo: 1,
  pageSize: 30,
});

const alertTypeMap: Record<string, { color: string; label: string }> = {
  READY_TO_SELL: { color: 'orange', label: '即将出栏' },
  LOW_GAIN: { color: 'gold', label: '增重缓慢' },
  NEGATIVE_PROFIT: { color: 'red', label: '预估亏损' },
  LONG_TERM: { color: 'purple', label: '长期未称重' },
};

const alertTabs = [
  { key: 'ALL', label: '全部' },
  { key: 'READY_TO_SELL', label: '即将出栏' },
  { key: 'LOW_GAIN', label: '增重缓慢' },
  { key: 'NEGATIVE_PROFIT', label: '预估亏损' },
  { key: 'LONG_TERM', label: '长期未称重' },
];

const alertColumns = [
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
    title: '预估重量(斤)',
    dataIndex: 'estimatedWeight',
    key: 'estimatedWeight',
    width: 120,
  },
  {
    title: '日均增重(斤)',
    dataIndex: 'avgDailyGain',
    key: 'avgDailyGain',
    width: 120,
  },
  {
    title: '预估利润(元)',
    dataIndex: 'estimatedProfit',
    key: 'estimatedProfit',
    width: 120,
  },
  { title: '预警类型', dataIndex: 'alertType', key: 'alertType', width: 120 },
  { title: '预警说明', dataIndex: 'alertDesc', key: 'alertDesc' },
];

async function loadAlerts() {
  loading.value = true;
  try {
    const data = await getAlertList({
      ...queryParams.value,
      alertType: alertType.value === 'ALL' ? undefined : alertType.value,
    });
    alertData.value = data.list || [];
    total.value = data.total || 0;
  } catch {
    alertData.value = [];
    total.value = 0;
  } finally {
    loading.value = false;
  }
}

async function onAlertTabChange(key: string) {
  alertType.value = key;
  queryParams.value.pageNo = 1;
  await loadAlerts();
}

function handleTableChange(pag: { current?: number; pageSize?: number }) {
  queryParams.value.pageNo = pag.current ?? 1;
  queryParams.value.pageSize = pag.pageSize ?? 30;
  loadAlerts();
}

async function handleRefresh() {
  refreshing.value = true;
  try {
    await refreshAlerts();
    message.success('预警数据刷新成功');
    await loadAlerts();
  } catch {
    message.error('预警数据刷新失败');
  } finally {
    refreshing.value = false;
  }
}

onMounted(async () => {
  await loadAlerts();
});
</script>

<template>
  <Page auto-content-height>
    <Card title="预警牛只">
      <template #extra>
        <div class="flex items-center gap-2">
          <Tag
            v-for="tab in alertTabs"
            :key="tab.key"
            :color="alertType === tab.key ? 'blue' : 'default'"
            style="cursor: pointer"
            @click="onAlertTabChange(tab.key)"
          >
            {{ tab.label }}
          </Tag>
          <Button
            type="primary"
            size="small"
            :loading="refreshing"
            @click="handleRefresh"
          >
            刷新预警
          </Button>
        </div>
      </template>
      <Spin :spinning="loading">
        <Table
          :columns="alertColumns"
          :data-source="alertData"
          :pagination="{
            current: queryParams.pageNo,
            pageSize: queryParams.pageSize,
            total,
            showSizeChanger: true,
            showQuickJumper: true,
            pageSizeOptions: ['20', '30', '50', '100'],
            showTotal: (t: number) => `共 ${t} 条`,
          }"
          row-key="cattleId"
          bordered
          size="small"
          :scroll="{ x: 1100 }"
          @change="handleTableChange"
        >
          <template #bodyCell="{ column, record }">
            <template v-if="column.key === 'alertType'">
              <Tag :color="alertTypeMap[record.alertType]?.color">
                {{ alertTypeMap[record.alertType]?.label || record.alertType }}
              </Tag>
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
          </template>
          <template #emptyText>
            <Empty description="暂无预警牛只" />
          </template>
        </Table>
      </Spin>
    </Card>
  </Page>
</template>
