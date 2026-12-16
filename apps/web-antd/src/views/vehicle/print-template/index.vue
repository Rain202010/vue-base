<script lang="ts" setup>
import type {
  PrintTemplateType,
  VehiclePrintTemplate,
} from '#/utils/vehicle-print';

import { computed, reactive, ref } from 'vue';

import { Page } from '@vben/common-ui';

import {
  Button,
  Card,
  CheckboxGroup,
  Col,
  Form,
  FormItem,
  Input,
  InputNumber,
  message,
  RadioButton,
  RadioGroup,
  Row,
  Space,
  Switch,
  TabPane,
  Tabs,
} from 'ant-design-vue';

import {
  getPrintTemplate,
  printReservation,
  resetPrintTemplate,
  savePrintTemplate,
  vehiclePrintFields,
  visitorPrintFields,
} from '#/utils/vehicle-print';

const activeType = ref<PrintTemplateType>('vehicle');
const templates = reactive<Record<PrintTemplateType, VehiclePrintTemplate>>({
  vehicle: getPrintTemplate('vehicle'),
  visitor: getPrintTemplate('visitor'),
});

const currentTemplate = computed(() => templates[activeType.value]);
const currentFields = computed(() =>
  activeType.value === 'vehicle' ? vehiclePrintFields : visitorPrintFields,
);
const previewFields = computed(() =>
  currentFields.value.filter((field) =>
    currentTemplate.value.fields.includes(field.key),
  ),
);
const fieldOptions = computed(() =>
  currentFields.value.map((field) => ({
    label: field.label,
    value: field.key,
  })),
);

const previewValues: Record<string, string> = {
  approveDeptName: '行政部',
  approveRemark: '同意入场',
  approveTime: '2026-07-14 09:20:00',
  createTime: '2026-07-14 09:10:00',
  driverName: '张三',
  estimatedArrivalTime: '2026-07-14 10:00:00',
  id: '202607140001',
  idCard: '140***********1234',
  name: '李四',
  phone: '13800138000',
  plateNumber: '晋A12345',
  purpose: '送货',
  reason: '商务洽谈',
  visitCompany: 'XX科技有限公司',
  visitDeptName: '销售部',
};

function getPreviewValue(key: string) {
  return previewValues[key] ?? '';
}

const previewStyle = computed(() => ({
  fontSize: `${currentTemplate.value.fontSize}px`,
  maxWidth:
    currentTemplate.value.paperSize === '80mm'
      ? '302px'
      : (currentTemplate.value.paperSize === 'A5'
        ? '520px'
        : '720px'),
}));

const previewGridStyle = computed(() => ({
  gridTemplateColumns: `repeat(${currentTemplate.value.paperSize === '80mm' ? 1 : currentTemplate.value.columns}, minmax(0, 1fr))`,
}));

function handleSave() {
  if (!currentTemplate.value.title.trim()) {
    message.warning('请输入打印标题');
    return false;
  }
  if (currentTemplate.value.fields.length === 0) {
    message.warning('请至少选择一个打印字段');
    return false;
  }
  savePrintTemplate(activeType.value, currentTemplate.value);
  message.success('打印模板已保存到当前浏览器');
  return true;
}

function handleReset() {
  templates[activeType.value] = resetPrintTemplate(activeType.value);
  message.success('已恢复默认模板');
}

function handleTestPrint() {
  if (!handleSave()) return;
  if (activeType.value === 'vehicle') {
    printReservation('vehicle', {
      approveDeptId: 1,
      approveDeptName: getPreviewValue('approveDeptName'),
      approveRemark: getPreviewValue('approveRemark'),
      approveTime: getPreviewValue('approveTime'),
      createTime: getPreviewValue('createTime'),
      driverName: getPreviewValue('driverName'),
      estimatedArrivalTime: getPreviewValue('estimatedArrivalTime'),
      id: 202_607_140_001,
      phone: getPreviewValue('phone'),
      plateNumber: getPreviewValue('plateNumber'),
      purpose: getPreviewValue('purpose'),
      status: 1,
    });
    return;
  }
  printReservation('visitor', {
    createTime: getPreviewValue('createTime'),
    id: 202_607_140_001,
    idCard: '140101199001011234',
    name: getPreviewValue('name'),
    phone: getPreviewValue('phone'),
    reason: getPreviewValue('reason'),
    source: 0,
    status: 0,
    visitDeptName: getPreviewValue('visitDeptName'),
  });
}
</script>

<template>
  <Page
    title="打印模板设置"
    description="配置车辆申请单和访客单的纸张、字段及打印样式"
  >
    <Tabs v-model:active-key="activeType" type="card">
      <TabPane key="vehicle" tab="车辆申请单" />
      <TabPane key="visitor" tab="访客单" />
    </Tabs>

    <Row :gutter="16">
      <Col :xs="24" :xl="10">
        <Card title="模板配置" class="mb-4">
          <Form layout="horizontal" :label-col="{ span: 6 }" :wrapper-col="{ span: 18 }">
            <FormItem label="打印标题" required>
              <Input v-model:value="currentTemplate.title" :maxlength="30" />
            </FormItem>
            <FormItem label="副标题">
              <Input v-model:value="currentTemplate.subtitle" :maxlength="50" />
            </FormItem>
            <FormItem label="纸张规格">
              <RadioGroup v-model:value="currentTemplate.paperSize" button-style="solid">
                <RadioButton value="A4">A4</RadioButton>
                <RadioButton value="A5">A5</RadioButton>
                <RadioButton value="80mm">80mm热敏纸</RadioButton>
              </RadioGroup>
            </FormItem>
            <FormItem label="内容列数">
              <RadioGroup
                v-model:value="currentTemplate.columns"
                :disabled="currentTemplate.paperSize === '80mm'"
              >
                <RadioButton :value="1">单列</RadioButton>
                <RadioButton :value="2">双列</RadioButton>
              </RadioGroup>
            </FormItem>
            <FormItem label="正文字号">
              <InputNumber
                v-model:value="currentTemplate.fontSize"
                :min="10"
                :max="20"
                addon-after="px"
              />
            </FormItem>
            <FormItem label="显示边框">
              <Switch v-model:checked="currentTemplate.showBorder" />
            </FormItem>
            <FormItem label="签字区域">
              <Switch v-model:checked="currentTemplate.showSignature" />
            </FormItem>
            <FormItem label="打印时间">
              <Switch v-model:checked="currentTemplate.showPrintTime" />
            </FormItem>
            <FormItem label="页脚说明">
              <Input.TextArea
                v-model:value="currentTemplate.footer"
                :rows="3"
                :maxlength="200"
              />
            </FormItem>
            <FormItem label="打印字段" required>
              <CheckboxGroup
                v-model:value="currentTemplate.fields"
                :options="fieldOptions"
                class="field-options"
              />
            </FormItem>
          </Form>
          <Space class="w-full justify-end">
            <Button @click="handleReset">恢复默认</Button>
            <Button @click="handleTestPrint">测试打印</Button>
            <Button type="primary" @click="handleSave">保存模板</Button>
          </Space>
        </Card>
      </Col>

      <Col :xs="24" :xl="14">
        <Card title="打印效果预览">
          <div class="preview-wrap">
            <div class="print-preview" :style="previewStyle">
              <h1>{{ currentTemplate.title }}</h1>
              <div class="preview-subtitle">{{ currentTemplate.subtitle }}</div>
              <div
                class="preview-fields"
                :class="{ bordered: currentTemplate.showBorder }"
                :style="previewGridStyle"
              >
                <div
                  v-for="field in previewFields"
                  :key="field.key"
                  class="preview-field"
                >
                  <div class="preview-label">{{ field.label }}</div>
                  <div class="preview-value">{{ getPreviewValue(field.key) || '-' }}</div>
                </div>
              </div>
              <div v-if="currentTemplate.showSignature" class="preview-signatures">
                <span>申请人签字：</span><span>门卫签字：</span>
              </div>
              <div class="preview-footer">{{ currentTemplate.footer }}</div>
              <div v-if="currentTemplate.showPrintTime" class="preview-time">
                打印时间：2026-07-14 10:05:00
              </div>
            </div>
          </div>
        </Card>
      </Col>
    </Row>
  </Page>
</template>

<style scoped>
.field-options {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px 4px;
}

.preview-wrap {
  min-height: 620px;
  padding: 24px;
  overflow: auto;
  background: #e9edf2;
}

.print-preview {
  min-height: 500px;
  padding: 28px;
  margin: 0 auto;
  color: #111;
  background: #fff;
  box-shadow: 0 2px 12px rgb(0 0 0 / 12%);
  transition: max-width 0.2s;
}

.print-preview h1 {
  margin: 0;
  font-size: 1.55em;
  letter-spacing: 2px;
  text-align: center;
}

.preview-subtitle {
  margin: 5px 0 18px;
  color: #444;
  text-align: center;
}

.preview-fields {
  display: grid;
}

.preview-fields.bordered {
  border-top: 1px solid #333;
  border-left: 1px solid #333;
}

.preview-field {
  display: grid;
  grid-template-columns: 110px 1fr;
  min-height: 44px;
}

.bordered .preview-field {
  border-right: 1px solid #333;
  border-bottom: 1px solid #333;
}

.preview-label,
.preview-value {
  display: flex;
  align-items: center;
  padding: 7px 9px;
  overflow-wrap: anywhere;
}

.preview-label {
  font-weight: 600;
  background: #f3f3f3;
}

.preview-signatures {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 40px;
  margin-top: 70px;
}

.preview-footer {
  padding-top: 12px;
  margin-top: 36px;
  color: #555;
  border-top: 1px dashed #777;
  font-size: 0.86em;
}

.preview-time {
  margin-top: 8px;
  color: #777;
  text-align: right;
  font-size: 0.8em;
}

@media (max-width: 768px) {
  .field-options {
    grid-template-columns: 1fr;
  }

  .preview-wrap {
    padding: 10px;
  }
}
</style>
