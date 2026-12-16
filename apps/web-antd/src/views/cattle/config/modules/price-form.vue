<script lang="ts" setup>
import type { CattleConfigApi } from '#/api/cattle/config';

import { computed, ref } from 'vue';

import { useVbenForm, useVbenModal } from '@vben/common-ui';

import { message } from 'ant-design-vue';

import {
  createPriceConfig,
  updatePriceConfig,
} from '#/api/cattle/config';
import { $t } from '#/locales';

import { usePriceFormSchema } from '../data';

const emit = defineEmits(['success']);
const formData = ref<CattleConfigApi.PriceConfig>();

const getTitle = computed(() => {
  return formData.value?.id
    ? $t('ui.actionTitle.edit', ['价格区间'])
    : $t('ui.actionTitle.create', ['价格区间']);
});

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    labelWidth: 120,
  },
  wrapperClass: 'grid-cols-2',
  layout: 'horizontal',
  schema: usePriceFormSchema(),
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
      await (formData.value?.id
        ? updatePriceConfig(data)
        : createPriceConfig(data));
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
    const data = modalApi.getData<CattleConfigApi.PriceConfig>();
    if (data) {
      formData.value = data;
      await formApi.setValues(data);
    }
  },
});
</script>

<template>
  <Modal :title="getTitle" class="w-2/5">
    <Form class="mx-4" />
  </Modal>
</template>