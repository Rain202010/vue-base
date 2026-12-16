<script lang="ts" setup>
import type { EchartsUIType } from '@vben/plugins/echarts';

import type { CattleStatisticsApi } from '#/api/cattle/statistics';

import { onMounted, ref } from 'vue';

import { Page } from '@vben/common-ui';
import { EchartsUI, useEcharts } from '@vben/plugins/echarts';

import { Alert, Button, Card, Col, Empty, Row, Spin, Statistic, message } from 'ant-design-vue';

import {
  getDashboardOverview,
  getMonthlyTrend,
  getStatusDistribution,
  refreshDashboard,
} from '#/api/cattle/statistics';

const loading = ref(false);
const refreshing = ref(false);
const overview = ref<CattleStatisticsApi.DashboardOverview>();
const overviewError = ref(false);

const statusLoading = ref(false);
const statusError = ref(false);

const trendLoading = ref(false);
const trendError = ref(false);

const statusChartRef = ref<EchartsUIType>();
const { renderEcharts: renderStatusChart } = useEcharts(statusChartRef);

const trendChartRef = ref<EchartsUIType>();
const { renderEcharts: renderTrendEcharts } = useEcharts(trendChartRef);

function renderStatusPie(data: CattleStatisticsApi.PieChartItem[]) {
  renderStatusChart({
    tooltip: { trigger: 'item' },
    legend: { orient: 'vertical', left: 'left' },
    series: [{
      type: 'pie',
      radius: ['40%', '65%'],
      center: ['55%', '50%'],
      avoidLabelOverlap: false,
      itemStyle: { borderRadius: 6, borderColor: '#fff', borderWidth: 2 },
      label: { show: false },
      emphasis: { label: { show: true, fontSize: 14, fontWeight: 'bold' } },
      data: data.map((d) => ({ name: d.name, value: d.value })),
    }],
  });
}

function renderTrendChart(data: CattleStatisticsApi.MonthlyTrendItem[]) {
  renderTrendEcharts({
    tooltip: { trigger: 'axis' },
    legend: { data: ['新增头数', '出售头数', '销售额', '利润', '总成本'], top: 0 },
    grid: { left: '3%', right: '4%', bottom: '3%', containLabel: true },
    xAxis: { type: 'category', data: data.map((d) => d.month) },
    yAxis: [
      { type: 'value', name: '头数' },
      { type: 'value', name: '金额(元)' },
    ],
    series: [
      { name: '新增头数', type: 'bar', data: data.map((d) => d.newCount), barMaxWidth: 30 },
      { name: '出售头数', type: 'bar', data: data.map((d) => d.soldCount), barMaxWidth: 30 },
      { name: '销售额', type: 'line', yAxisIndex: 1, smooth: true, data: data.map((d) => d.saleAmount) },
      { name: '利润', type: 'line', yAxisIndex: 1, smooth: true, data: data.map((d) => d.profitAmount) },
      { name: '总成本', type: 'line', yAxisIndex: 1, smooth: true, data: data.map((d) => d.totalCost) },
    ],
  });
}

function formatMoney(val: number | undefined) {
  if (val == null) return '-';
  return val.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

async function loadOverview() {
  overviewError.value = false;
  try {
    overview.value = await getDashboardOverview();
  } catch {
    overview.value = undefined;
    overviewError.value = true;
  }
}

async function loadStatusChart() {
  statusLoading.value = true;
  statusError.value = false;
  try {
    const statusData = await getStatusDistribution();
    if (statusData?.length) renderStatusPie(statusData);
  } catch {
    statusError.value = true;
  } finally {
    statusLoading.value = false;
  }
}

async function loadTrendChart() {
  trendLoading.value = true;
  trendError.value = false;
  try {
    const trendData = await getMonthlyTrend(12);
    if (trendData?.length) renderTrendChart(trendData);
  } catch {
    trendError.value = true;
  } finally {
    trendLoading.value = false;
  }
}

async function loadAllData() {
  await Promise.all([
    loadOverview(),
    loadStatusChart(),
    loadTrendChart(),
  ]);
}

async function handleRefresh() {
  refreshing.value = true;
  try {
    await refreshDashboard();
    message.success('仪表盘数据刷新成功');
    await loadAllData();
  } catch {
    message.error('仪表盘数据刷新失败');
  } finally {
    refreshing.value = false;
  }
}

onMounted(async () => {
  loading.value = true;
  await loadAllData();
  loading.value = false;
});
</script>

<template>
  <Page auto-content-height>
    <div class="mb-4 flex justify-end">
      <Button
        type="primary"
        :loading="refreshing"
        @click="handleRefresh"
      >
        刷新数据
      </Button>
    </div>

    <Spin :spinning="loading">
      <template v-if="overview">
        <Row :gutter="16" class="mb-4">
          <Col :span="6">
            <Card>
              <Statistic title="在栏头数" :value="overview.inStockCount" suffix="头">
                <template #prefix>
                  <span class="text-green-500 text-sm">本月新增 {{ overview.monthlyNewCount }} 头</span>
                </template>
              </Statistic>
            </Card>
          </Col>
          <Col :span="6">
            <Card>
              <Statistic title="已出售" :value="overview.soldCount" suffix="头">
                <template #prefix>
                  <span class="text-blue-500 text-sm">本月出售 {{ overview.monthlySoldCount }} 头</span>
                </template>
              </Statistic>
            </Card>
          </Col>
          <Col :span="6">
            <Card>
              <Statistic
                title="在栏预估收益"
                :value="formatMoney(overview.totalEstimatedProfit)"
                suffix="元"
                :value-style="{ color: (overview.totalEstimatedProfit ?? 0) >= 0 ? '#3f8600' : '#cf1322' }"
              >
                <template #prefix>
                  <span v-if="(overview.totalEstimatedProfit ?? 0) >= 0" class="text-green-500">▲</span>
                  <span v-else class="text-red-500">▼</span>
                </template>
              </Statistic>
            </Card>
          </Col>
          <Col :span="6">
            <Card>
              <Statistic
                title="已售总利润"
                :value="formatMoney(overview.totalSaleProfit)"
                suffix="元"
                :value-style="{ color: (overview.totalSaleProfit ?? 0) >= 0 ? '#3f8600' : '#cf1322' }"
              >
                <template #suffix>
                  <span class="text-sm text-gray-400">
                    利润率 {{ overview.avgProfitRate != null ? overview.avgProfitRate.toFixed(1) : '-' }}%
                  </span>
                </template>
              </Statistic>
            </Card>
          </Col>
        </Row>

        <Row :gutter="16" class="mb-4">
          <Col :span="6">
            <Card>
              <Statistic title="在栏累计投入" :value="formatMoney(overview.totalInStockInvestment)" suffix="元" />
            </Card>
          </Col>
          <Col :span="6">
            <Card>
              <Statistic title="在栏预估价值" :value="formatMoney(overview.totalEstimatedValue)" suffix="元" />
            </Card>
          </Col>
          <Col :span="6">
            <Card>
              <Statistic title="本月总支出" :value="formatMoney(overview.monthlyTotalCost)" suffix="元" />
            </Card>
          </Col>
          <Col :span="6">
            <Card>
              <Statistic title="总头数（含历史）" :value="overview.totalCount" suffix="头" />
            </Card>
          </Col>
        </Row>
      </template>

      <Alert
        v-if="overviewError"
        type="error"
        show-icon
        class="mb-4"
        message="仪表盘数据加载失败"
        description="dashboard-overview 接口返回异常，请尝试点击右上角「刷新数据」按钮调用 dashboard-refresh 重新生成快照数据。"
      />
    </Spin>

    <Row :gutter="16" class="mb-4">
      <Col :span="10">
        <Card title="牛只状态分布">
          <Spin :spinning="statusLoading">
            <EchartsUI v-if="!statusError" ref="statusChartRef" style="height: 320px" />
            <Empty v-else description="状态分布数据加载失败" />
          </Spin>
        </Card>
      </Col>
      <Col :span="14">
        <Card title="月度业务趋势">
          <Spin :spinning="trendLoading">
            <EchartsUI v-if="!trendError" ref="trendChartRef" style="height: 320px" />
            <Empty v-else description="月度趋势数据加载失败" />
          </Spin>
        </Card>
      </Col>
    </Row>
  </Page>
</template>