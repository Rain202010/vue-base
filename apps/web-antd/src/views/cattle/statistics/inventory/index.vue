<script lang="ts" setup>
import type { EchartsUIType } from '@vben/plugins/echarts';

import type { CattleStatisticsApi } from '#/api/cattle/statistics';

import { onMounted, ref } from 'vue';

import { Page } from '@vben/common-ui';
import { EchartsUI, useEcharts } from '@vben/plugins/echarts';

import { Card, Col, Row, Spin } from 'ant-design-vue';

import {
  getArrivalMonthDistribution,
  getBarnHeadDistribution,
  getDaysInFarmDistribution,
  getWeightDistributionChart,
} from '#/api/cattle/statistics';

const loading = ref(false);

const barnChartRef = ref<EchartsUIType>();
const { renderEcharts: renderBarnChart } = useEcharts(barnChartRef);

const weightChartRef = ref<EchartsUIType>();
const { renderEcharts: renderWeightChart } = useEcharts(weightChartRef);

const arrivalChartRef = ref<EchartsUIType>();
const { renderEcharts: renderArrivalChart } = useEcharts(arrivalChartRef);

const daysChartRef = ref<EchartsUIType>();
const { renderEcharts: renderDaysChart } = useEcharts(daysChartRef);

function renderPieChart(
  renderFn: (opts: any) => void,
  data: CattleStatisticsApi.PieChartItem[],
) {
  renderFn({
    tooltip: { trigger: 'item', formatter: '{b}: {c} 头 ({d}%)' },
    series: [
      {
        type: 'pie',
        radius: ['40%', '65%'],
        center: ['50%', '50%'],
        avoidLabelOverlap: false,
        itemStyle: { borderRadius: 6, borderColor: '#fff', borderWidth: 2 },
        label: { show: false },
        emphasis: { label: { show: true, fontSize: 14, fontWeight: 'bold' } },
        data: data.map((d) => ({ name: d.name, value: d.value })),
      },
    ],
  });
}

function renderBarChart(
  renderFn: (opts: any) => void,
  data: CattleStatisticsApi.ChartData,
) {
  renderFn({
    tooltip: { trigger: 'axis' },
    grid: { left: '3%', right: '4%', bottom: '3%', containLabel: true },
    xAxis: { type: 'category', data: data.categories },
    yAxis: { type: 'value', name: '头数' },
    series: data.series.map((s) => ({
      name: s.name,
      type: 'bar',
      data: s.data,
      barMaxWidth: 40,
    })),
  });
}

onMounted(async () => {
  loading.value = true;

  try {
    const barnData = await getBarnHeadDistribution();
    if (barnData?.length) renderPieChart(renderBarnChart, barnData);
  } catch { /* ignore */ }

  try {
    const weightData = await getWeightDistributionChart();
    if (weightData) renderBarChart(renderWeightChart, weightData);
  } catch { /* ignore */ }

  try {
    const arrivalData = await getArrivalMonthDistribution();
    if (arrivalData) renderBarChart(renderArrivalChart, arrivalData);
  } catch { /* ignore */ }

  try {
    const daysData = await getDaysInFarmDistribution();
    if (daysData) renderBarChart(renderDaysChart, daysData);
  } catch { /* ignore */ }

  loading.value = false;
});
</script>

<template>
  <Page auto-content-height>
    <Spin :spinning="loading">
      <Row :gutter="16">
        <Col :span="12" class="mb-4">
          <Card title="各棚头数分布">
            <EchartsUI ref="barnChartRef" style="height: 350px" />
          </Card>
        </Col>
        <Col :span="12" class="mb-4">
          <Card title="重量区间分布">
            <EchartsUI ref="weightChartRef" style="height: 350px" />
          </Card>
        </Col>
        <Col :span="12" class="mb-4">
          <Card title="到场月份分布">
            <EchartsUI ref="arrivalChartRef" style="height: 350px" />
          </Card>
        </Col>
        <Col :span="12" class="mb-4">
          <Card title="在场天数分布">
            <EchartsUI ref="daysChartRef" style="height: 350px" />
          </Card>
        </Col>
      </Row>
    </Spin>
  </Page>
</template>
