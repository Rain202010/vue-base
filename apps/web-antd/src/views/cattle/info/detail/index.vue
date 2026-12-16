<script lang="ts" setup>
import type { CattleInfoApi } from '#/api/cattle/info';

import { onMounted, ref } from 'vue';
import { useRoute } from 'vue-router';

import { Page } from '@vben/common-ui';

import { Descriptions, Spin, Tag } from 'ant-design-vue';

import { getCattleInfo } from '#/api/cattle/info';

const route = useRoute();
const loading = ref(false);
const info = ref<CattleInfoApi.CattleInfo>();

const statusMap: Record<number, { label: string; color: string }> = {
  0: { label: '在栏', color: 'green' },
  1: { label: '已出售', color: 'blue' },
  2: { label: '死亡', color: 'red' },
};

onMounted(async () => {
  loading.value = true;
  try {
    const id = Number(route.params.id);
    info.value = await getCattleInfo(id);
  } finally {
    loading.value = false;
  }
});
</script>

<template>
  <Page auto-content-height>
    <Spin :spinning="loading">
      <template v-if="info">
        <Descriptions title="基本信息" bordered :column="2" class="mb-4">
          <Descriptions.Item label="耳标号">{{ info.earTag }}</Descriptions.Item>
          <Descriptions.Item label="圈号">{{ info.penCode }}</Descriptions.Item>
          <Descriptions.Item label="到场日期">{{ info.arrivalDate }}</Descriptions.Item>
          <Descriptions.Item label="在场天数">{{ info.daysInFarm }} 天</Descriptions.Item>
          <Descriptions.Item label="到场重量">{{ info.arrivalWeight }} 斤</Descriptions.Item>
          <Descriptions.Item label="到场价格">{{ info.arrivalPrice }} 元</Descriptions.Item>
          <Descriptions.Item label="状态">
            <Tag :color="statusMap[info.status]?.color">
              {{ statusMap[info.status]?.label }}
            </Tag>
          </Descriptions.Item>
          <Descriptions.Item label="备注">{{ info.remark || '-' }}</Descriptions.Item>
        </Descriptions>

        <Descriptions title="称重与预估" bordered :column="2" class="mb-4">
          <Descriptions.Item label="最近称重日期">{{ info.lastWeighDate || '-' }}</Descriptions.Item>
          <Descriptions.Item label="称重重量">{{ info.lastWeighWeight ? `${info.lastWeighWeight} 斤` : '-' }}</Descriptions.Item>
          <Descriptions.Item label="预估重量">{{ info.estimatedWeight ? `${info.estimatedWeight} 斤` : '-' }}</Descriptions.Item>
          <Descriptions.Item label="平均每日增重">{{ info.avgDailyGain ? `${info.avgDailyGain} 斤/天` : '-' }}</Descriptions.Item>
          <Descriptions.Item label="预估单价">{{ info.estimatedUnitPrice ? `${info.estimatedUnitPrice} 元/斤` : '-' }}</Descriptions.Item>
          <Descriptions.Item label="预估价值">{{ info.estimatedValue ? `${info.estimatedValue} 元` : '-' }}</Descriptions.Item>
        </Descriptions>

        <Descriptions title="成本与收益" bordered :column="2">
          <Descriptions.Item label="饲料费用累计">{{ info.feedCostTotal ? `${info.feedCostTotal} 元` : '-' }}</Descriptions.Item>
          <Descriptions.Item label="药品费用累计">{{ info.medicineCostTotal ? `${info.medicineCostTotal} 元` : '-' }}</Descriptions.Item>
          <Descriptions.Item label="人工费用累计">{{ info.laborCostTotal ? `${info.laborCostTotal} 元` : '-' }}</Descriptions.Item>
          <Descriptions.Item label="折旧摊销累计">{{ info.depreciationCostTotal ? `${info.depreciationCostTotal} 元` : '-' }}</Descriptions.Item>
          <Descriptions.Item label="其他费用累计">{{ info.otherCostTotal ? `${info.otherCostTotal} 元` : '-' }}</Descriptions.Item>
          <Descriptions.Item label="成本合计">{{ info.totalCost ? `${info.totalCost} 元` : '-' }}</Descriptions.Item>
          <Descriptions.Item label="预估收益" :span="2">
            <span :style="{ color: (info.estimatedProfit ?? 0) >= 0 ? 'green' : 'red', fontWeight: 'bold' }">
              {{ info.estimatedProfit ? `${info.estimatedProfit} 元` : '-' }}
            </span>
          </Descriptions.Item>
        </Descriptions>
      </template>
    </Spin>
  </Page>
</template>