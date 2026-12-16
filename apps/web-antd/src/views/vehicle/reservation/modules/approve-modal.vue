<script lang="ts" setup>
import type { VehicleReservationApi } from '#/api/vehicle/reservation';

import { ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { message } from 'ant-design-vue';

import { useVbenForm } from '#/adapter/form';
import { approveVehicleReservation } from '#/api/vehicle/reservation';

import { useApproveFormSchema } from '../data';

const emit = defineEmits(['success']);
const reservation = ref<VehicleReservationApi.VehicleReservation>();

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: { class: 'w-full' },
    formItemClass: 'col-span-2',
    labelWidth: 80,
  },
  layout: 'horizontal',
  schema: useApproveFormSchema(),
  showDefaultActions: false,
});

const [Modal, modalApi] = useVbenModal({
  async onConfirm() {
    const { valid } = await formApi.validate();
    if (!valid) return;
    const values = (await formApi.getValues()) as {
      id: number;
      remark?: string;
    };
    modalApi.lock();
    try {
      await approveVehicleReservation(values);
      await modalApi.close();
      emit('success');
      message.success('审核通过');
    } finally {
      modalApi.unlock();
    }
  },
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      reservation.value = undefined;
      return;
    }
    const data = modalApi.getData<VehicleReservationApi.VehicleReservation>();
    if (data?.id) {
      reservation.value = data;
      await formApi.setValues({ id: data.id, remark: '' });
    }
  },
});
</script>

<template>
  <Modal title="通过车辆预约" class="w-1/3">
    <div v-if="reservation" class="mx-4 mb-4 text-sm text-gray-500">
      {{ reservation.plateNumber }} · {{ reservation.driverName }}
    </div>
    <Form class="mx-4" />
  </Modal>
</template>
