<script lang="ts" setup>
import type { CattleAnalysisApi } from '#/api/cattle/analysis';

import { onMounted, ref } from 'vue';

import { Page } from '@vben/common-ui';

import { Card, Col, Row, Spin, Table } from 'ant-design-vue';

import {
  getPenSummary,
  getWeightDistribution,
} from '#/api/cattle/analysis';

const loading = ref(false);
const penSummary = ref<CattleAnalysisApi.PenSummary[]>([]);
const weightDistribution = ref<CattleAnalysisApi.WeightDistribution[]>([]);

const penColumns = [
  { title: '圈号', dataIndex: 'penCode', key: 'penCode' },
  { title: '头数', dataIndex: 'headCount', key: 'headCount' },
  { title: '平均到场重量(斤)', dataIndex: 'avgArrivalWeight', key: 'avgArrivalWeight' },
  { title: '平均到场价格(元)', dataIndex: 'avgArrivalPrice', key: 'avgArrivalPrice' },
  { title: '平均预估重量(斤)', dataIndex: 'avgEstimatedWeight', key: 'avgEstimatedWeight' },
  { title: '平均成本(元)', dataIndex: 'avgCost', key: 'avgCost' },
  { title: '重量区间', dataIndex: 'weightRange', key: 'weightRange' },
];

const weightColumns = [
  { title: '重量区间', dataIndex: 'weightRange', key: 'weightRange' },
  { title: '头数', dataIndex: 'headCount', key: 'headCount' },
  { title: '平均重量(斤)', dataIndex: 'avgWeight', key: 'avgWeight' },
];

onMounted(async () => {
  loading.value = true;
  try {
    const [penData, weightData] = await Promise.all([
      getPenSummary(),
      getWeightDistribution(),
    ]);
    penSummary.value = penData || [];
    weightDistribution.value = weightData || [];
  } finally {
    loading.value = false;
  }
});
</script>

<template>
  <Page auto-content-height>
    <Spin :spinning="loading">
      <Row :gutter="16">
        <Col :span="24">
          <Card title="各圈汇总" class="mb-4">
            <Table
              :columns="penColumns"
              :data-source="penSummary"
              :pagination="false"
              row-key="penCode"
              bordered
              size="small"
            />
          </Card>
        </Col>
        <Col :span="24">
          <Card title="重量区间分布">
            <Table
              :columns="weightColumns"
              :data-source="weightDistribution"
              :pagination="false"
              row-key="weightRange"
              bordered
              size="small"
            />
          </Card>
        </Col>
      </Row>
    </Spin>
  </Page>
</template>