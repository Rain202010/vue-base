<script lang="ts" setup>
import type { EchartsUIType } from '@vben/plugins/echarts';

import type { CattleStatisticsApi } from '#/api/cattle/statistics';

import { onMounted, ref } from 'vue';

import { Page } from '@vben/common-ui';
import { EchartsUI, useEcharts } from '@vben/plugins/echarts';

import { Card, Col, Row, Spin } from 'ant-design-vue';

import { getPenCostComparison } from '#/api/cattle/statistics';

const loading = ref(false);

const costComparisonChartRef = ref<EchartsUIType>();
const { renderEcharts: renderCostComparisonChart } = useEcharts(costComparisonChartRef);

function renderStackedBarChart(
  renderFn: (opts: any) => void,
  data: CattleStatisticsApi.ChartData,
) {
  const legendData = data.series.map((s) => s.name);
  renderFn({
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
    legend: { data: legendData, top: 0 },
    grid: { left: '3%', right: '4%', bottom: '3%', containLabel: true },
    xAxis: { type: 'category', data: data.categories },
    yAxis: { type: 'value', name: '金额(元)' },
    series: data.series.map((s) => ({
      name: s.name,
      type: 'bar',
      stack: 'cost',
      data: s.data,
      barMaxWidth: 40,
    })),
  });
}

onMounted(async () => {
  loading.value = true;

  try {
    const costData = await getPenCostComparison();
    if (costData) renderStackedBarChart(renderCostComparisonChart, costData);
  } catch { /* ignore */ }

  loading.value = false;
});
</script>

<template>
  <Page auto-content-height>
    <Spin :spinning="loading">
      <Row :gutter="16">
        <Col :span="24">
          <Card title="各圈成本对比">
            <EchartsUI ref="costComparisonChartRef" style="height: 450px" />
          </Card>
        </Col>
      </Row>
    </Spin>
  </Page>
</template>