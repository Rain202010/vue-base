<script lang="ts" setup>
import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { message } from 'ant-design-vue';

import { useVbenForm } from '#/adapter/form';
import { accessRecordIn, accessRecordOut } from '#/api/vehicle/access';
import { $t } from '#/locales';

import { useGateFormSchema } from '../data';

const emit = defineEmits(['success']);
const gateMode = ref<'in' | 'out'>('in');
type GateOperation =
  | { id: number; label?: string; mode: 'out' }
  | {
      label?: string;
      mode: 'in';
      reservationId: number;
      type: number;
    };
const operation = ref<GateOperation>();
const getTitle = computed(() =>
  gateMode.value === 'in' ? '进门操作' : '出门操作',
);

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    formItemClass: 'col-span-2',
    labelWidth: 80,
  },
  layout: 'horizontal',
  schema: useGateFormSchema('in'),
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
    if (!operation.value) return;
    try {
      if (operation.value.mode === 'in') {
        await accessRecordIn({
          type: operation.value.type,
          reservationId: operation.value.reservationId,
          remark: data.remark,
        });
      } else {
        await accessRecordOut({ id: operation.value.id, remark: data.remark });
      }
      await modalApi.close();
      emit('success');
      message.success($t('ui.actionMessage.operationSuccess'));
    } finally {
      modalApi.unlock();
    }
  },
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      operation.value = undefined;
      return;
    }
    const data = modalApi.getData<GateOperation>();
    if (data) {
      gateMode.value = data.mode;
      operation.value = data;
      // 出门时备注字段文案为「对接人」，进门为「操作备注」
      formApi.updateSchema(useGateFormSchema(data.mode));
      await formApi.setValues({ remark: '' });
    }
  },
});
</script>

<template>
  <Modal :title="getTitle" class="w-1/3">
    <div v-if="operation?.label" class="mx-4 mb-3 text-sm text-gray-500">
      {{ operation.label }}
    </div>
    <Form class="mx-4" />
  </Modal>
</template>
