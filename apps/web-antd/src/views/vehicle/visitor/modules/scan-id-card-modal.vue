<script lang="ts" setup>
import { ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { Button, Image, message, Tag } from 'ant-design-vue';

import { useVbenForm } from '#/adapter/form';
import { scanIdCard } from '#/api/vehicle/visitor';
import { $t } from '#/locales';
import { readIdCardOnce } from '#/utils/id-card-reader';

import { useScanIdCardFormSchema } from '../data';

const emit = defineEmits(['success']);

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    formItemClass: 'col-span-2',
    labelWidth: 80,
  },
  layout: 'horizontal',
  schema: useScanIdCardFormSchema(),
  showDefaultActions: false,
});

/** 读卡状态 */
const reading = ref(false);
/** 读卡器连接状态 */
const readerStatus = ref<'idle' | 'connecting' | 'reading' | 'success' | 'error'>('idle');
/** 读卡器错误信息 */
const readerError = ref('');
/** 身份证头像（data URL） */
const photoUrl = ref('');
function applyCardResult(result: { name?: string; idCard?: string; photoBase64?: string }) {
  void formApi.setValues({ name: result.name ?? '', idCard: result.idCard ?? '' });
  photoUrl.value = result.photoBase64 ? `data:image/jpeg;base64,${result.photoBase64}` : '';
  readerStatus.value = 'success';
  message.success(`读卡成功：${result.name ?? ''}`);
}

/** 读卡 */
async function handleReadCard() {
  reading.value = true;
  readerError.value = '';
  readerStatus.value = 'connecting';

  try {
    const result = await readIdCardOnce();

    if (!result.success) {
      readerStatus.value = 'error';
      readerError.value = result.errorMessage ?? '读卡失败';
      message.error(readerError.value);
      return;
    }

    applyCardResult(result);
  } catch (error) {
    readerStatus.value = 'error';
    readerError.value = error instanceof Error ? error.message : '读卡失败';
    message.error(readerError.value);
  } finally {
    reading.value = false;
  }
}

const [Modal, modalApi] = useVbenModal({
  async onConfirm() {
    const { valid } = await formApi.validate();
    if (!valid) {
      return;
    }
    modalApi.lock();
    const data = (await formApi.getValues()) as {
      idCard: string;
      name: string;
      phone?: string;
      reason?: string;
      visitCompany?: string;
    };
    try {
      await scanIdCard(data);
      await modalApi.close();
      emit('success');
      message.success($t('ui.actionMessage.operationSuccess'));
    } finally {
      modalApi.unlock();
    }
  },
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      return;
    }
    await formApi.resetForm();
    // 重置读卡状态
    readerStatus.value = 'idle';
    readerError.value = '';
    photoUrl.value = '';
  },
});
</script>

<template>
  <Modal title="刷身份证" class="w-[480px]">
    <div class="mx-4">
      <!-- 读卡操作区 -->
      <div class="mb-4 flex items-center gap-3 rounded-lg bg-gray-50 p-4">
        <Button
          type="primary"
          size="large"
          :loading="reading"
          @click="handleReadCard"
        >
          {{ reading ? '读卡中...' : '读取身份证' }}
        </Button>
        <Tag v-if="readerStatus === 'idle'" color="default">未读卡</Tag>
        <Tag v-else-if="readerStatus === 'connecting'" color="processing">
          连接读卡器...
        </Tag>
        <Tag v-else-if="readerStatus === 'reading'" color="processing">
          正在读卡...
        </Tag>
        <Tag v-else-if="readerStatus === 'success'" color="success">
          读卡成功
        </Tag>
        <Tag v-else-if="readerStatus === 'error'" color="error">
          {{ readerError || '读卡失败' }}
        </Tag>
        <span v-if="readerStatus === 'error'" class="text-sm text-red-500">
          请确认读卡服务已安装并启动（端口 9000）
        </span>
      </div>

      <!-- 身份证头像 -->
      <div v-if="photoUrl" class="mb-4 flex justify-center">
        <Image
          :src="photoUrl"
          :width="96"
          :height="118"
          class="rounded border border-gray-200"
        />
      </div>

      <!-- 表单 -->
      <Form />
    </div>
  </Modal>
</template>
