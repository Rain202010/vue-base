<script lang="ts" setup>
import type { VisitorReasonApi } from '#/api/vehicle/reason';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { message } from 'ant-design-vue';

import { useVbenForm } from '#/adapter/form';
import {
  createVisitorReason,
  getVisitorReasonList,
  updateVisitorReason,
} from '#/api/vehicle/reason';
import { $t } from '#/locales';

import { useFormSchema } from '../data';

const emit = defineEmits(['success']);
const formData = ref<VisitorReasonApi.VisitorReason>();
const getTitle = computed(() => {
  return formData.value?.id
    ? $t('ui.actionTitle.edit', ['来访事由'])
    : $t('ui.actionTitle.create', ['来访事由']);
});

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    formItemClass: 'col-span-2',
    labelWidth: 80,
  },
  layout: 'horizontal',
  schema: useFormSchema(),
  showDefaultActions: false,
});

const [Modal, modalApi] = useVbenModal({
  async onConfirm() {
    const { valid } = await formApi.validate();
    if (!valid) {
      return;
    }
    modalApi.lock();
    const data = (await formApi.getValues()) as VisitorReasonApi.VisitorReason;
    try {
      await (formData.value?.id ? updateVisitorReason(data) : createVisitorReason(data));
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
    const data = modalApi.getData<VisitorReasonApi.VisitorReason>();
    if (!data || !data.id) {
      return;
    }
    modalApi.lock();
    try {
      const list = await getVisitorReasonList();
      formData.value = list.find((item) => item.id === data.id);
      if (formData.value) {
        await formApi.setValues(formData.value);
      }
    } finally {
      modalApi.unlock();
    }
  },
});
</script>

<template>
  <Modal :title="getTitle" class="w-1/3">
    <Form class="mx-4" />
  </Modal>
</template>