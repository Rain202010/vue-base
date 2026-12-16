<script lang="ts" setup>
import type { BackendReservationApi } from '#/api/vehicle/backend-reservation';

import { useVbenForm, useVbenModal } from '@vben/common-ui';

import { message } from 'ant-design-vue';

import { createBackendReservation } from '#/api/vehicle/backend-reservation';

import { useCreateFormSchema } from '../data';

const emit = defineEmits(['success']);
const [Form, formApi] = useVbenForm({
  commonConfig: { componentProps: { class: 'w-full' }, labelWidth: 120 },
  wrapperClass: 'grid-cols-1',
  layout: 'horizontal',
  schema: useCreateFormSchema(),
  showDefaultActions: false,
});

const [Modal, modalApi] = useVbenModal({
  async onConfirm() {
    const { valid } = await formApi.validate();
    if (!valid) return;
    modalApi.lock();
    try {
      const values = await formApi.getValues();
      await createBackendReservation(values as BackendReservationApi.Reservation);
      await modalApi.close();
      emit('success');
      message.success('后台预约创建成功');
    } finally {
      modalApi.unlock();
    }
  },
  async onOpenChange(open) {
    if (open) await formApi.resetForm();
  },
});
</script>

<template>
  <Modal title="创建后台车辆预约" class="w-2/5">
    <Form class="mx-4" />
  </Modal>
</template>
