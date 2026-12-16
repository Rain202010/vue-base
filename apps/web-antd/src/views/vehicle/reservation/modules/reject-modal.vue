<script lang="ts" setup>
import type { VehicleReservationApi } from '#/api/vehicle/reservation';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { message } from 'ant-design-vue';

import { useVbenForm } from '#/adapter/form';
import { rejectVehicleReservation } from '#/api/vehicle/reservation';

import { useRejectFormSchema } from '../data';

const emit = defineEmits(['success']);
const formData = ref<VehicleReservationApi.VehicleReservation>();
const getTitle = computed(() => '驳回车辆预约');

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    formItemClass: 'col-span-2',
    labelWidth: 80,
  },
  layout: 'horizontal',
  schema: useRejectFormSchema(),
  showDefaultActions: false,
});

const [Modal, modalApi] = useVbenModal({
  async onConfirm() {
    const { valid } = await formApi.validate();
    if (!valid) {
      return;
    }
    modalApi.lock();
    const data = await formApi.getValues();
    try {
      await rejectVehicleReservation({ id: data.id, remark: data.remark });
      await modalApi.close();
      emit('success');
      message.success('已驳回');
    } finally {
      modalApi.unlock();
    }
  },
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      formData.value = undefined;
      return;
    }
    const data = modalApi.getData<VehicleReservationApi.VehicleReservation>();
    if (data) {
      formData.value = data;
      await formApi.setValues({ id: data.id, remark: '' });
    }
  },
});
</script>

<template>
  <Modal :title="getTitle" class="w-1/3">
    <Form class="mx-4" />
  </Modal>
</template>
