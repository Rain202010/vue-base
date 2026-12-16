<script lang="ts" setup>
import type { EchartsUIType } from '@vben/plugins/echarts';

import type { CattleStatisticsApi } from '#/api/cattle/statistics';

import { onMounted, ref } from 'vue';

import { Page } from '@vben/common-ui';
import { EchartsUI, useEcharts } from '@vben/plugins/echarts';

import { Card, Col, Empty, Row, Select, Spin, Table } from 'ant-design-vue';

import {
  getCostCompositionPie,
  getPenRanking,
  getProfitScatter,
  getSaleProfitDistribution,
  getSaleUnitPriceDistribution,
} from '#/api/cattle/statistics';

const loading = ref(false);

const costChartRef = ref<EchartsUIType>();
const { renderEcharts: renderCostChart } = useEcharts(costChartRef);

const profitDistChartRef = ref<EchartsUIType>();
const { renderEcharts: renderProfitDistChart } = useEcharts(profitDistChartRef);

const unitPriceChartRef = ref<EchartsUIType>();
const { renderEcharts: renderUnitPriceChart } = useEcharts(unitPriceChartRef);

const scatterChartRef = ref<EchartsUIType>();
const { renderEcharts: renderScatterChart } = useEcharts(scatterChartRef);

const penChartRef = ref<EchartsUIType>();
const { renderEcharts: renderPenChart } = useEcharts(penChartRef);

const penData = ref<CattleStatisticsApi.PenRankingItem[]>([]);
const penSortBy = ref<'avgProfitPerHead' | 'headCount' | 'totalEstimatedProfit'>('avgProfitPerHead');
const penTopN = ref(20);

const penColumns = [
  { title: '排名', key: 'rank', width: 60 },
  { title: '圈号', dataIndex: 'penCode', key: 'penCode', width: 100 },
  { title: '头数', dataIndex: 'headCount', key: 'headCount', width: 80 },
  { title: '总利润(元)', dataIndex: 'totalEstimatedProfit', key: 'totalEstimatedProfit', width: 120 },
  { title: '头均利润(元)', dataIndex: 'avgProfitPerHead', key: 'avgProfitPerHead', width: 120 },
  { title: '头均成本(元)', dataIndex: 'avgCostPerHead', key: 'avgCostPerHead', width: 120 },
];

function renderPieChart(
  renderFn: (opts: any) => void,
  data: CattleStatisticsApi.PieChartItem[],
) {
  renderFn({
    tooltip: { trigger: 'item', formatter: '{b}: {c} 元 ({d}%)' },
    series: [{
      type: 'pie',
      radius: ['40%', '65%'],
      center: ['50%', '50%'],
      avoidLabelOverlap: false,
      itemStyle: { borderRadius: 6, borderColor: '#fff', borderWidth: 2 },
      label: { show: false },
      emphasis: { label: { show: true, fontSize: 14, fontWeight: 'bold' } },
      data: data.map((d) => ({ name: d.name, value: d.value })),
    }],
  });
}

function renderBarChart(
  renderFn: (opts: any) => void,
  data: CattleStatisticsApi.ChartData,
  valueName = '头数',
) {
  renderFn({
    tooltip: { trigger: 'axis' },
    grid: { left: '3%', right: '4%', bottom: '3%', containLabel: true },
    xAxis: { type: 'category', data: data.categories },
    yAxis: { type: 'value', name: valueName },
    series: data.series.map((s) => ({
      name: s.name,
      type: 'bar',
      data: s.data,
      barMaxWidth: 40,
    })),
  });
}

function renderScatter(data: CattleStatisticsApi.ProfitScatterItem[]) {
  renderScatterChart({
    tooltip: {
      trigger: 'item',
      formatter: (params: any) => {
        const d = params.data;
        return `耳标: ${d[2]}<br/>成本: ${d[0]} 元<br/>利润: ${d[1]} 元`;
      },
    },
    grid: { left: '3%', right: '4%', bottom: '3%', containLabel: true },
    xAxis: { type: 'value', name: '成本(元)' },
    yAxis: { type: 'value', name: '利润(元)' },
    series: [{
      type: 'scatter',
      data: data.map((d) => [d.cost, d.profit, d.earTag]),
      symbolSize: 8,
    }],
  });
}

async function loadPenRanking() {
  try {
    const data = await getPenRanking({ sortBy: penSortBy.value, topN: penTopN.value });
    penData.value = data || [];
    if (penData.value.length > 0) {
      const top10 = penData.value.slice(0, 10);
      renderPenChart({
        tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
        grid: { left: '3%', right: '4%', bottom: '3%', containLabel: true },
        xAxis: { type: 'value', name: '头均利润(元)' },
        yAxis: { type: 'category', data: top10.map((d) => d.penCode).toReversed() },
        series: [{
          name: '头均利润',
          type: 'bar',
          data: top10.map((d) => d.avgProfitPerHead).toReversed(),
          barMaxWidth: 20,
          label: { show: true, position: 'right' },
        }],
      });
    }
  } catch {
    penData.value = [];
  }
}

onMounted(async () => {
  loading.value = true;

  try {
    const costData = await getCostCompositionPie();
    if (costData?.length) renderPieChart(renderCostChart, costData);
  } catch { /* ignore */ }

  try {
    const profitDistData = await getSaleProfitDistribution();
    if (profitDistData?.length) renderPieChart(renderProfitDistChart, profitDistData);
  } catch { /* ignore */ }

  try {
    const unitPriceData = await getSaleUnitPriceDistribution();
    if (unitPriceData) renderBarChart(renderUnitPriceChart, unitPriceData, '单价(元/斤)');
  } catch { /* ignore */ }

  try {
    const scatterData = await getProfitScatter();
    if (scatterData?.length) renderScatter(scatterData);
  } catch { /* ignore */ }

  try {
    await loadPenRanking();
  } catch { /* ignore */ }

  loading.value = false;
});
</script>

<template>
  <Page auto-content-height>
    <Spin :spinning="loading">
      <Row :gutter="16">
        <Col :span="12" class="mb-4">
          <Card title="成本构成">
            <EchartsUI ref="costChartRef" style="height: 350px" />
          </Card>
        </Col>
        <Col :span="12" class="mb-4">
          <Card title="出售利润分布">
            <EchartsUI ref="profitDistChartRef" style="height: 350px" />
          </Card>
        </Col>
        <Col :span="12" class="mb-4">
          <Card title="出售单价分布">
            <EchartsUI ref="unitPriceChartRef" style="height: 350px" />
          </Card>
        </Col>
        <Col :span="12" class="mb-4">
          <Card title="利润散点图">
            <EchartsUI ref="scatterChartRef" style="height: 350px" />
          </Card>
        </Col>
      </Row>

      <Card title="圈号排名" class="mb-4">
        <template #extra>
          <div class="flex items-center gap-2">
            <span class="text-sm text-gray-500">排序:</span>
            <Select
              v-model:value="penSortBy"
              style="width: 140px"
              size="small"
              :options="[
                { label: '头均利润', value: 'avgProfitPerHead' },
                { label: '总利润', value: 'totalEstimatedProfit' },
                { label: '头数', value: 'headCount' },
              ]"
              @change="loadPenRanking"
            />
            <span class="text-sm text-gray-500">Top:</span>
            <Select
              v-model:value="penTopN"
              style="width: 80px"
              size="small"
              :options="[
                { label: '10', value: 10 },
                { label: '20', value: 20 },
                { label: '50', value: 50 },
              ]"
              @change="loadPenRanking"
            />
          </div>
        </template>
        <Row :gutter="16">
          <Col :span="14">
            <EchartsUI ref="penChartRef" style="height: 400px" />
          </Col>
          <Col :span="10">
            <Table
              :columns="penColumns"
              :data-source="penData"
              :pagination="false"
              row-key="penCode"
              bordered
              size="small"
              :scroll="{ y: 400 }"
            >
              <template #bodyCell="{ column, index, record }">
                <template v-if="column.key === 'rank'">
                  {{ index + 1 }}
                </template>
                <template v-if="column.key === 'totalEstimatedProfit'">
                  {{ record.totalEstimatedProfit != null ? record.totalEstimatedProfit.toFixed(2) : '-' }}
                </template>
                <template v-if="column.key === 'avgProfitPerHead'">
                  {{ record.avgProfitPerHead != null ? record.avgProfitPerHead.toFixed(2) : '-' }}
                </template>
                <template v-if="column.key === 'avgCostPerHead'">
                  {{ record.avgCostPerHead != null ? record.avgCostPerHead.toFixed(2) : '-' }}
                </template>
              </template>
              <template #emptyText>
                <Empty description="暂无排名数据" />
              </template>
            </Table>
          </Col>
        </Row>
      </Card>
    </Spin>
  </Page>
</template>
