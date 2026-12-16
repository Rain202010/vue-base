<script lang="ts" setup>
import type { VisitorReservationApi } from '#/api/vehicle/visitor';

import { ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';
import { formatDateTime } from '@vben/utils';

import { Descriptions, DescriptionsItem, Image, ImagePreviewGroup, Spin } from 'ant-design-vue';

import { getVisitorReservation } from '#/api/vehicle/visitor';

const detail = ref<VisitorReservationApi.VisitorReservation>();
const loading = ref(false);
const formatTime = (value?: string) => value ? formatDateTime(value) : '-';
const [Modal, modalApi] = useVbenModal({
  async onOpenChange(open) {
    if (!open) return void (detail.value = undefined);
    const { id } = modalApi.getData<{ id?: number }>();
    if (!id) return;
    loading.value = true;
    try { detail.value = await getVisitorReservation(id); } finally { loading.value = false; }
  },
});
</script>

<template>
  <Modal title="访客预约详情" class="w-2/3" :footer="false">
    <Spin :spinning="loading">
      <Descriptions v-if="detail" bordered :column="2" class="mx-4">
        <DescriptionsItem label="预约编号">{{ detail.bridgeRequestId ?? '-' }}</DescriptionsItem>
        <DescriptionsItem label="访客姓名">{{ detail.name }}</DescriptionsItem>
        <DescriptionsItem label="手机号">{{ detail.phone || '-' }}</DescriptionsItem>
        <DescriptionsItem label="身份证号">{{ detail.idCard || '-' }}</DescriptionsItem>
        <DescriptionsItem label="预约来源">{{ detail.source === 0 ? '扫码预约' : (detail.sourceName || '刷身份证') }}</DescriptionsItem>
        <DescriptionsItem label="拜访部门">{{ detail.visitDeptName || '-' }}</DescriptionsItem>
        <DescriptionsItem label="来访单位">{{ detail.visitCompany || '未填写' }}</DescriptionsItem>
        <DescriptionsItem label="申请时间">{{ formatTime(detail.createTime) }}</DescriptionsItem>
        <DescriptionsItem label="来访事由" :span="2">{{ detail.reason || '-' }}</DescriptionsItem>
        <DescriptionsItem label="随访人员" :span="2">
          {{ detail.companions?.length ? detail.companions.join('、') : '-' }}
        </DescriptionsItem>
        <DescriptionsItem label="现场图片" :span="2">
          <ImagePreviewGroup v-if="detail.imageUrls?.length">
            <Image
              v-for="url in detail.imageUrls"
              :key="url"
              :src="url"
              :width="96"
              :height="96"
              class="mr-2 object-cover"
            />
          </ImagePreviewGroup>
          <span v-else>-</span>
        </DescriptionsItem>
      </Descriptions>
    </Spin>
  </Modal>
</template>
