<script lang="ts" setup>
import type {
  PalletPrintTemplate,
  PalletPrintType,
} from '#/utils/pallet-print';

import { reactive, ref } from 'vue';

import { message } from 'ant-design-vue';

import {
  getPalletPrintTemplate,
  resetPalletPrintTemplate,
  savePalletPrintTemplate,
} from '#/utils/pallet-print';

const visible = ref(false);
const active = ref<PalletPrintType>('order');
const types: Array<{ label: string; value: PalletPrintType }> = [
  { label: '开单', value: 'order' },
  { label: '放行条', value: 'pass' },
  { label: '历史入库单', value: 'stock-in' },
  { label: '历史出库单', value: 'stock-out' },
  { label: '库存变动', value: 'stock-record' },
];
const templates = reactive<Record<PalletPrintType, PalletPrintTemplate>>({
  order: getPalletPrintTemplate('order'),
  pass: getPalletPrintTemplate('pass'),
  'stock-in': getPalletPrintTemplate('stock-in'),
  'stock-out': getPalletPrintTemplate('stock-out'),
  'stock-record': getPalletPrintTemplate('stock-record'),
});

function open(type: PalletPrintType = 'order') {
  active.value = type;
  visible.value = true;
}

function save() {
  const template = templates[active.value];
  if (!template.title.trim()) return message.warning('请填写模板标题');
  savePalletPrintTemplate(active.value, template);
  message.success('打印模板已保存到当前浏览器');
}

function reset() {
  templates[active.value] = resetPalletPrintTemplate(active.value);
  message.success('已恢复默认模板');
}

defineExpose({ open });
</script>

<template>
  <a-modal
    v-model:open="visible"
    title="卡板打印模板设置"
    width="760px"
    :footer="null"
  >
    <a-tabs v-model:active-key="active" type="card">
      <a-tab-pane v-for="item in types" :key="item.value" :tab="item.label" />
    </a-tabs>
    <a-form
      layout="horizontal"
      :label-col="{ span: 5 }"
      :wrapper-col="{ span: 19 }"
    >
      <a-form-item label="标题" required>
        <a-input v-model:value="templates[active].title" :maxlength="30" />
      </a-form-item>
      <a-form-item label="副标题">
        <a-input v-model:value="templates[active].subtitle" :maxlength="50" />
      </a-form-item>
      <a-form-item label="纸张">
        <a-radio-group v-model:value="templates[active].paperSize">
          <a-radio-button value="A4">A4</a-radio-button>
          <a-radio-button value="A5">A5</a-radio-button>
        </a-radio-group>
      </a-form-item>
      <a-form-item label="方向">
        <a-radio-group v-model:value="templates[active].orientation">
          <a-radio-button value="portrait">纵向</a-radio-button>
          <a-radio-button value="landscape">横向</a-radio-button>
        </a-radio-group>
      </a-form-item>
      <a-form-item label="正文字号">
        <a-input-number
          v-model:value="templates[active].fontSize"
          :min="10"
          :max="20"
          addon-after="px"
        />
      </a-form-item>
      <a-form-item label="显示设置">
        <a-space :size="24">
          <a-checkbox v-model:checked="templates[active].showBorder">
            表格边框
          </a-checkbox>
          <a-checkbox v-model:checked="templates[active].showSignature">
            签字区域
          </a-checkbox>
          <a-checkbox v-model:checked="templates[active].showPrintTime">
            打印时间
          </a-checkbox>
        </a-space>
      </a-form-item>
      <a-form-item label="页脚">
        <a-textarea
          v-model:value="templates[active].footer"
          :maxlength="200"
          :rows="3"
          show-count
        />
      </a-form-item>
      <a-form-item :wrapper-col="{ offset: 5, span: 19 }">
        <a-space>
          <a-button @click="reset">恢复默认</a-button>
          <a-button type="primary" @click="save">保存模板</a-button>
        </a-space>
      </a-form-item>
    </a-form>
  </a-modal>
</template>
