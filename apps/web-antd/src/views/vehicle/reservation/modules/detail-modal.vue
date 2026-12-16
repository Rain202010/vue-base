<script lang="ts" setup>
import type { VehicleReservationApi } from '#/api/vehicle/reservation';

import { ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';
import { formatDateTime } from '@vben/utils';

import { Descriptions, DescriptionsItem, Image, ImagePreviewGroup, Spin } from 'ant-design-vue';

import { getVehicleReservation } from '#/api/vehicle/reservation';

const detail = ref<VehicleReservationApi.VehicleReservation>();
const loading = ref(false);
const formatTime = (value?: string) => value ? formatDateTime(value) : '-';

const [Modal, modalApi] = useVbenModal({
  async onOpenChange(open) {
    if (!open) return void (detail.value = undefined);
    const { id } = modalApi.getData<{ id?: number }>();
    if (!id) return;
    loading.value = true;
    try { detail.value = await getVehicleReservation(id); } finally { loading.value = false; }
  },
});
</script>

<template>
  <Modal title="车辆预约详情" class="w-2/3" :footer="false">
    <Spin :spinning="loading">
      <Descriptions v-if="detail" bordered :column="2" class="mx-4">
        <DescriptionsItem label="预约编号">{{ detail.bridgeRequestId ?? '-' }}</DescriptionsItem>
        <DescriptionsItem label="预约来源">{{ detail.sourceName || (detail.source === 1 ? '后台预约' : 'H5预约') }}</DescriptionsItem>
        <DescriptionsItem label="审批部门">{{ detail.approveDeptName || '-' }}</DescriptionsItem>
        <DescriptionsItem label="车牌号">{{ detail.plateNumber }}</DescriptionsItem>
        <DescriptionsItem label="司机姓名">{{ detail.driverName }}</DescriptionsItem>
        <DescriptionsItem label="手机号">{{ detail.phone || '-' }}</DescriptionsItem>
        <DescriptionsItem label="预计进场">{{ formatTime(detail.estimatedArrivalTime) }}</DescriptionsItem>
        <DescriptionsItem label="申请时间">{{ formatTime(detail.createTime) }}</DescriptionsItem>
        <DescriptionsItem label="车辆用途" :span="2">{{ detail.purpose }}</DescriptionsItem>
        <DescriptionsItem label="审批时间">{{ formatTime(detail.approveTime) }}</DescriptionsItem>
        <DescriptionsItem label="审批意见" :span="2">{{ detail.approveRemark || '-' }}</DescriptionsItem>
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
