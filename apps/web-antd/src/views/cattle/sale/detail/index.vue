<script lang="ts" setup>
import type { CattleSaleApi } from '#/api/cattle/sale';

import { onMounted, ref } from 'vue';
import { useRoute } from 'vue-router';

import { Page } from '@vben/common-ui';

import { Descriptions, Spin } from 'ant-design-vue';

import { getSale } from '#/api/cattle/sale';

const route = useRoute();
const loading = ref(false);
const info = ref<CattleSaleApi.SaleRecord>();

onMounted(async () => {
  loading.value = true;
  try {
    const id = Number(route.params.id);
    info.value = await getSale(id);
  } finally {
    loading.value = false;
  }
});
</script>

<template>
  <Page auto-content-height>
    <Spin :spinning="loading">
      <template v-if="info">
        <Descriptions title="出售信息" bordered :column="2" class="mb-4">
          <Descriptions.Item label="耳标号">{{ info.earTag }}</Descriptions.Item>
          <Descriptions.Item label="圈号">{{ info.penCode }}</Descriptions.Item>
          <Descriptions.Item label="到场日期">{{ info.arrivalDate }}</Descriptions.Item>
          <Descriptions.Item label="出售日期">{{ info.saleDate }}</Descriptions.Item>
          <Descriptions.Item label="到场重量">{{ info.arrivalWeight }} 斤</Descriptions.Item>
          <Descriptions.Item label="到场价格">{{ info.arrivalPrice }} 元</Descriptions.Item>
          <Descriptions.Item label="出售重量">{{ info.saleWeight }} 斤</Descriptions.Item>
          <Descriptions.Item label="出售单价">{{ info.saleUnitPrice }} 元/斤</Descriptions.Item>
          <Descriptions.Item label="售出价值">{{ info.saleTotalPrice }} 元</Descriptions.Item>
          <Descriptions.Item label="成本合计">{{ info.totalCost }} 元</Descriptions.Item>
          <Descriptions.Item label="备注">{{ info.remark || '-' }}</Descriptions.Item>
        </Descriptions>

        <Descriptions title="收益分析" bordered :column="1">
          <Descriptions.Item label="收益">
            <span :style="{ color: (info.profit ?? 0) >= 0 ? 'green' : 'red', fontWeight: 'bold', fontSize: '18px' }">
              {{ info.profit }} 元
            </span>
          </Descriptions.Item>
        </Descriptions>
      </template>
    </Spin>
  </Page>
</template>