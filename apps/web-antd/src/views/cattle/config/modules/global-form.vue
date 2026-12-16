<script lang="ts" setup>
import type { CattleConfigApi } from '#/api/cattle/config';

import { ref } from 'vue';

import { useVbenForm, useVbenModal } from '@vben/common-ui';

import { message } from 'ant-design-vue';

import { updateGlobalConfig } from '#/api/cattle/config';
import { $t } from '#/locales';

import { useGlobalFormSchema } from '../data';

const emit = defineEmits(['success']);
const formData = ref<CattleConfigApi.GlobalConfig>();

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    labelWidth: 100,
  },
  wrapperClass: 'grid-cols-1',
  layout: 'horizontal',
  schema: useGlobalFormSchema(),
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
      await updateGlobalConfig(data);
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
    const data = modalApi.getData<CattleConfigApi.GlobalConfig>();
    if (data) {
      formData.value = data;
      await formApi.setValues(data);
    }
  },
});
</script>

<template>
  <Modal :title="$t('ui.actionTitle.edit', ['全局配置'])" class="w-2/5">
    <Form class="mx-4" />
  </Modal>
</template>