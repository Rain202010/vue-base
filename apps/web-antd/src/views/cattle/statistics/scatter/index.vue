<script lang="ts" setup>
import type { EchartsUIType } from '@vben/plugins/echarts';

import type { CattleStatisticsApi } from '#/api/cattle/statistics';

import { onMounted, ref } from 'vue';

import { Page } from '@vben/common-ui';
import { EchartsUI, useEcharts } from '@vben/plugins/echarts';

import { Card, Col, Row, Spin } from 'ant-design-vue';

import { getDaysVsGainScatter } from '#/api/cattle/statistics';

const loading = ref(false);

const scatterChartRef = ref<EchartsUIType>();
const { renderEcharts: renderScatterChart } = useEcharts(scatterChartRef);

function renderScatter(data: CattleStatisticsApi.ChartData) {
  renderScatterChart({
    tooltip: {
      trigger: 'item',
      formatter: (params: any) => {
        const d = params.data;
        return `耳标: ${d[2]}<br/>在场天数: ${d[0]} 天<br/>日增重: ${d[1]} 斤`;
      },
    },
    grid: { left: '3%', right: '4%', bottom: '3%', containLabel: true },
    xAxis: { type: 'value', name: '在场天数' },
    yAxis: { type: 'value', name: '日增重(斤)' },
    series: data.series.map((s) => ({
      name: s.name,
      type: 'scatter',
      data: s.data,
      symbolSize: 8,
    })),
  });
}

onMounted(async () => {
  loading.value = true;

  try {
    const scatterData = await getDaysVsGainScatter();
    if (scatterData) renderScatter(scatterData);
  } catch { /* ignore */ }

  loading.value = false;
});
</script>

<template>
  <Page auto-content-height>
    <Spin :spinning="loading">
      <Row :gutter="16">
        <Col :span="24">
          <Card title="在场天数 vs 日增重">
            <EchartsUI ref="scatterChartRef" style="height: 450px" />
          </Card>
        </Col>
      </Row>
    </Spin>
  </Page>
</template>