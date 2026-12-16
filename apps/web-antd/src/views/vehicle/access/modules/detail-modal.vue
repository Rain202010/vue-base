<script lang="ts" setup>
import type { AccessRecordApi } from '#/api/vehicle/access';

import { ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';
import { formatDateTime } from '@vben/utils';

import { Descriptions, DescriptionsItem, Spin, Tag } from 'ant-design-vue';

import { getAccessRecord } from '#/api/vehicle/access';
import { maskIdCard } from '#/utils/data-mask';
import { fillAccessGateNames } from '#/utils/user-nickname-cache';

const detail = ref<AccessRecordApi.AccessRecord>();
const loading = ref(false);
const statusMap = {
  0: ['未进门', 'orange'],
  1: ['已进门', 'blue'],
  2: ['已出门', 'green'],
} as const;
const formatTime = (value?: string) => (value ? formatDateTime(value) : '-');
const [Modal, modalApi] = useVbenModal({
  async onOpenChange(open) {
    if (!open) return void (detail.value = undefined);
    const { id } = modalApi.getData<{ id?: number }>();
    if (!id) return;
    loading.value = true;
    try {
      const record = await getAccessRecord(id);
      // 门岗只返回操作人 id，用本地昵称缓存回填「进门岗 / 出门岗」
      await fillAccessGateNames(record ? [record] : []);
      detail.value = record;
    } finally {
      loading.value = false;
    }
  },
});
</script>

<template>
  <Modal title="出入记录详情" class="w-2/3" :footer="false">
    <Spin :spinning="loading">
      <Descriptions v-if="detail" bordered :column="2" class="mx-4">
        <DescriptionsItem label="预约编号">{{
          detail.reservationId
        }}</DescriptionsItem>
        <DescriptionsItem label="状态"
          ><Tag :color="statusMap[detail.status as 0 | 1 | 2]?.[1]">{{
            detail.statusName ||
            statusMap[detail.status as 0 | 1 | 2]?.[0] ||
            detail.status
          }}</Tag></DescriptionsItem
        >
        <DescriptionsItem label="类型">{{
          detail.typeName || (detail.type === 0 ? '车辆' : '访客')
        }}</DescriptionsItem>
        <DescriptionsItem label="姓名">{{ detail.name }}</DescriptionsItem>
        <DescriptionsItem label="车牌号">{{
          detail.plateNumber || '-'
        }}</DescriptionsItem>
        <DescriptionsItem label="身份证号">{{
          maskIdCard(detail.idCard)
        }}</DescriptionsItem>
        <DescriptionsItem label="部门">{{
          detail.deptName || '-'
        }}</DescriptionsItem>
        <DescriptionsItem label="来访事由">{{
          detail.reason || '-'
        }}</DescriptionsItem>
        <DescriptionsItem label="进门时间">{{
          formatTime(detail.inTime)
        }}</DescriptionsItem>
        <DescriptionsItem label="进门岗">{{
          detail.inGateDeptName || '-'
        }}</DescriptionsItem>
        <DescriptionsItem label="进门备注" :span="2">{{
          detail.inRemark || '-'
        }}</DescriptionsItem>
        <DescriptionsItem label="出门时间">{{
          formatTime(detail.outTime)
        }}</DescriptionsItem>
        <DescriptionsItem label="出门岗">{{
          detail.outGateDeptName || '-'
        }}</DescriptionsItem>
        <DescriptionsItem label="对接人" :span="2">{{
          detail.outRemark || '-'
        }}</DescriptionsItem>
      </Descriptions>
    </Spin>
  </Modal>
</template>
