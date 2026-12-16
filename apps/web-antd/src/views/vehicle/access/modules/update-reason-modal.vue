<script lang="ts" setup>
import type { AccessRecordApi } from '#/api/vehicle/access';

import { ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { message } from 'ant-design-vue';

import { useVbenForm } from '#/adapter/form';
import { updateAccessRecordReason } from '#/api/vehicle/access';
import { $t } from '#/locales';

import { useUpdateReasonFormSchema } from '../data';

const emit = defineEmits(['success']);
const formData = ref<AccessRecordApi.AccessRecord>();

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    formItemClass: 'col-span-2',
    labelWidth: 80,
  },
  layout: 'horizontal',
  schema: useUpdateReasonFormSchema(),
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
      await updateAccessRecordReason({ id: data.id, reason: data.reason });
      await modalApi.close();
      emit('success');
      message.success($t('ui.actionMessage.operationSuccess'));
    } finally {
      modalApi.unlock();
    }
  },
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      formData.value = undefined;
      return;
    }
    const data = modalApi.getData<AccessRecordApi.AccessRecord>();
    if (data) {
      formData.value = data;
      await formApi.setValues({ id: data.id, reason: data.reason || '' });
    }
  },
});
</script>

<template>
  <Modal title="补充事由" class="w-1/3">
    <Form class="mx-4" />
  </Modal>
</template>