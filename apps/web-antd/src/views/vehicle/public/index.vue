<script lang="ts" setup>
import type { Dayjs } from 'dayjs';

import { computed, onMounted, reactive, ref } from 'vue';

import {
  Button,
  Card,
  Checkbox,
  DatePicker,
  Empty,
  Form,
  FormItem,
  Input,
  RadioButton,
  RadioGroup,
  Result,
  Select,
  SelectOption,
  Spin,
  Textarea,
  message,
} from 'ant-design-vue';
import dayjs from 'dayjs';

import {
  createPublicVehicleReservation,
  createPublicVisitorReservation,
  getPublicDeptList,
  getPublicVisitorReasonList,
} from '#/api/vehicle/public';

type AppointmentType = 'vehicle' | 'visitor';

const type = ref<AppointmentType>('vehicle');
const loading = ref(false);
const initializing = ref(true);
const submittedId = ref<number>();
const departments = ref<Array<{ id: number; name: string }>>([]);
const reasons = ref<Array<{ id: number; name: string }>>([]);

const form = reactive({
  approveDeptId: undefined as number | undefined,
  consent: false,
  driverName: '',
  estimatedArrivalTime: undefined as Dayjs | undefined,
  idCard: '',
  name: '',
  phone: '',
  plateNumber: '',
  purpose: '',
  reason: '',
  visitCompany: '',
  visitDeptId: undefined as number | undefined,
});

const title = computed(() =>
  type.value === 'vehicle' ? '车辆进场预约' : '访客来访预约',
);

function disabledDate(current: Dayjs) {
  return current.isBefore(dayjs().startOf('day'));
}

function normalizePlateNumber(value: string) {
  form.plateNumber = value.replace(/\s/g, '').toUpperCase();
}

async function loadOptions() {
  initializing.value = true;
  try {
    const [deptList, reasonList] = await Promise.all([
      getPublicDeptList(),
      getPublicVisitorReasonList(),
    ]);
    departments.value = deptList ?? [];
    reasons.value = reasonList ?? [];
  } catch {
    message.error('预约基础数据加载失败，请稍后重试');
  } finally {
    initializing.value = false;
  }
}

async function submit() {
  if (!form.consent) {
    message.warning('请先阅读并同意个人信息使用说明');
    return;
  }
  loading.value = true;
  try {
    if (type.value === 'vehicle') {
      submittedId.value = await createPublicVehicleReservation({
        approveDeptId: form.approveDeptId!,
        driverName: form.driverName.trim(),
        estimatedArrivalTime: form.estimatedArrivalTime!.format(
          'YYYY-MM-DD HH:mm:ss',
        ),
        phone: form.phone.trim(),
        plateNumber: form.plateNumber.trim(),
        purpose: form.purpose.trim(),
      });
    } else {
      submittedId.value = await createPublicVisitorReservation({
        idCard: form.idCard.trim() || undefined,
        name: form.name.trim(),
        phone: form.phone.trim(),
        reason: form.reason.trim() || undefined,
        visitCompany: form.visitCompany.trim() || undefined,
        visitDeptId: form.visitDeptId,
      });
    }
  } finally {
    loading.value = false;
  }
}

function reset() {
  submittedId.value = undefined;
  Object.assign(form, {
    approveDeptId: undefined,
    consent: false,
    driverName: '',
    estimatedArrivalTime: undefined,
    idCard: '',
    name: '',
    phone: '',
    plateNumber: '',
    purpose: '',
    reason: '',
    visitCompany: '',
    visitDeptId: undefined,
  });
}

onMounted(loadOptions);
</script>

<template>
  <main class="appointment-page">
    <section class="appointment-shell">
      <header class="appointment-header">
        <div class="brand-mark">访</div>
        <div>
          <h1>来访预约</h1>
          <p>请如实填写信息，车辆预约将在审核后生效</p>
        </div>
      </header>

      <Card class="appointment-card" :bordered="false">
        <Result
          v-if="submittedId"
          status="success"
          title="预约提交成功"
          :sub-title="`预约编号：${submittedId}，请妥善保存`"
        >
          <template #extra>
            <Button type="primary" @click="reset">继续预约</Button>
          </template>
        </Result>

        <Spin v-else :spinning="initializing" tip="正在加载...">
          <RadioGroup v-model:value="type" button-style="solid" class="type-tabs">
            <RadioButton value="vehicle">车辆预约</RadioButton>
            <RadioButton value="visitor">访客预约</RadioButton>
          </RadioGroup>

          <h2>{{ title }}</h2>
          <Form :model="form" layout="vertical" autocomplete="off" @finish="submit">
            <template v-if="type === 'vehicle'">
              <FormItem
                label="车牌号"
                name="plateNumber"
                :rules="[
                  { required: true, message: '请输入车牌号' },
                  { pattern: /^.{5,10}$/, message: '请输入有效车牌号' },
                ]"
              >
                <Input
                  v-model:value="form.plateNumber"
                  :maxlength="10"
                  placeholder="例如：京A12345"
                  @change="normalizePlateNumber(form.plateNumber)"
                />
              </FormItem>
              <FormItem label="司机姓名" name="driverName" :rules="[{ required: true, message: '请输入司机姓名' }]">
                <Input v-model:value="form.driverName" :maxlength="50" placeholder="请输入司机姓名" />
              </FormItem>
              <FormItem label="车辆用途" name="purpose" :rules="[{ required: true, message: '请输入车辆用途' }]">
                <Textarea v-model:value="form.purpose" :maxlength="200" :rows="3" show-count placeholder="例如：送货、设备维修" />
              </FormItem>
              <FormItem label="预计进场时间" name="estimatedArrivalTime" :rules="[{ required: true, message: '请选择预计进场时间' }]">
                <DatePicker
                  v-model:value="form.estimatedArrivalTime"
                  class="w-full"
                  format="YYYY-MM-DD HH:mm"
                  :disabled-date="disabledDate"
                  :show-time="{ format: 'HH:mm' }"
                  placeholder="请选择日期和时间"
                />
              </FormItem>
              <FormItem label="审批部门" name="approveDeptId" :rules="[{ required: true, message: '请选择审批部门' }]">
                <Select v-model:value="form.approveDeptId" placeholder="请选择审批部门" show-search option-filter-prop="label">
                  <SelectOption v-for="item in departments" :key="item.id" :value="item.id" :label="item.name">{{ item.name }}</SelectOption>
                </Select>
              </FormItem>
            </template>

            <template v-else>
              <FormItem label="访客姓名" name="name" :rules="[{ required: true, message: '请输入访客姓名' }]">
                <Input v-model:value="form.name" :maxlength="50" placeholder="请输入访客姓名" />
              </FormItem>
              <FormItem label="身份证号（选填）" name="idCard" :rules="[{ pattern: /^(?:\d{15}|\d{17}[\dXx])$/, message: '请输入有效身份证号' }]">
                <Input v-model:value="form.idCard" :maxlength="18" placeholder="用于门岗快速核验" />
              </FormItem>
              <FormItem label="拜访部门" name="visitDeptId">
                <Select v-model:value="form.visitDeptId" allow-clear placeholder="请选择拜访部门" show-search option-filter-prop="label">
                  <SelectOption v-for="item in departments" :key="item.id" :value="item.id" :label="item.name">{{ item.name }}</SelectOption>
                </Select>
              </FormItem>
              <FormItem label="来访事由" name="reason">
                <Select v-if="reasons.length" v-model:value="form.reason" allow-clear placeholder="请选择来访事由">
                  <SelectOption v-for="item in reasons" :key="item.id" :value="item.name">{{ item.name }}</SelectOption>
                </Select>
                <Empty v-else :image="Empty.PRESENTED_IMAGE_SIMPLE" description="暂无可选事由" />
              </FormItem>
              <FormItem label="来访单位" name="visitCompany">
                <Input v-model:value="form.visitCompany" :maxlength="200" show-count placeholder="请输入来访单位（选填，最多200字）" />
              </FormItem>
            </template>

            <FormItem
              label="手机号"
              name="phone"
              :rules="[
                { required: true, message: '请输入手机号' },
                { pattern: /^1\d{10}$/, message: '请输入有效手机号' },
              ]"
            >
              <Input v-model:value="form.phone" inputmode="tel" :maxlength="11" placeholder="请输入11位手机号" />
            </FormItem>

            <div class="privacy-note">
              <Checkbox v-model:checked="form.consent">
                我已阅读并同意个人信息使用说明
              </Checkbox>
              <p>所填信息仅用于本次来访审批、身份核验和出入记录管理。</p>
            </div>

            <Button type="primary" html-type="submit" size="large" block :loading="loading">
              提交预约
            </Button>
          </Form>
        </Spin>
      </Card>
      <footer>如需协助，请联系现场管理人员</footer>
    </section>
  </main>
</template>

<style scoped>
.appointment-page {
  min-height: 100vh;
  padding: 32px 16px;
  color: #172033;
  background:
    radial-gradient(circle at 20% 0%, rgb(43 108 176 / 18%), transparent 34%),
    linear-gradient(145deg, #edf4fb 0%, #f7f9fc 50%, #eef5f2 100%);
}

.appointment-shell { max-width: 640px; margin: 0 auto; }
.appointment-header { display: flex; gap: 16px; align-items: center; margin: 12px 4px 24px; }
.appointment-header h1 { margin: 0 0 4px; font-size: 28px; font-weight: 700; }
.appointment-header p { margin: 0; color: #657084; }
.brand-mark { display: grid; width: 52px; height: 52px; color: white; font-size: 24px; font-weight: 700; background: #176b55; border-radius: 16px; place-items: center; box-shadow: 0 10px 24px rgb(23 107 85 / 24%); }
.appointment-card { border-radius: 18px; box-shadow: 0 18px 60px rgb(26 50 76 / 12%); }
.type-tabs { display: flex; margin-bottom: 24px; }
.type-tabs :deep(label) { flex: 1; text-align: center; }
h2 { margin-bottom: 22px; font-size: 20px; }
.privacy-note { padding: 14px; margin: 6px 0 20px; background: #f6f8fa; border-radius: 10px; }
.privacy-note p { margin: 6px 0 0 24px; color: #778196; font-size: 12px; }
footer { padding: 22px 0; color: #7b8495; font-size: 12px; text-align: center; }

@media (max-width: 520px) {
  .appointment-page { padding: 16px 10px; }
  .appointment-header { margin-top: 4px; }
  .appointment-header h1 { font-size: 24px; }
  .appointment-card :deep(.ant-card-body) { padding: 20px 16px; }
}
</style>
