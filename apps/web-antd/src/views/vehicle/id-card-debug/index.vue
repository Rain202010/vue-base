<script lang="ts" setup>
import { onBeforeUnmount, ref } from 'vue';
import { Page } from '@vben/common-ui';
import {
  Alert,
  Button,
  Card,
  Col,
  Descriptions,
  DescriptionsItem,
  Empty,
  Input,
  message,
  Row,
  Space,
  Tag,
} from 'ant-design-vue';
import { scanIdCard } from '#/api/vehicle/visitor';
import { IdCardReader, type IdCardData } from '#/utils/id-card-reader';

const reader = new IdCardReader();
const supported = ref(false);
const reading = ref(false);
const submitting = ref(false);
const card = ref<IdCardData>({ success: false });
const logs = ref<
  { id: number; level: string; message: string; time: string }[]
>([]);
const reservationId = ref<number>();
const phone = ref('');
const reason = ref('');
let logId = 0;
function addLog(level: string, text: string) {
  logs.value.unshift({
    id: ++logId,
    level,
    message: text,
    time: new Date().toLocaleTimeString('zh-CN', { hour12: false }),
  });
  logs.value = logs.value.slice(0, 30);
}
function mask(value?: string) {
  return value && value.length >= 8
    ? `${value.slice(0, 4)}**********${value.slice(-4)}`
    : value || '';
}
async function read() {
  if (reading.value) return;
  reading.value = true;
  try {
    await reader.connect();
    supported.value = true;
    const result = await reader.readCard();
    if (!result.success) {
      addLog(
        'warning',
        result.errorMessage || '读卡失败，请重新放置身份证后重试',
      );
      return;
    }
    card.value = result;
    addLog('success', `读卡成功：${result.name}（${mask(result.idCard)}）`);
  } catch (error) {
    supported.value = false;
    addLog('error', error instanceof Error ? error.message : '读卡失败');
  } finally {
    reading.value = false;
    reader.disconnect();
    supported.value = false;
  }
}
async function submit(info = card.value) {
  if (!info.name || !info.idCard) {
    addLog('error', '读卡结果缺少姓名或证件号码，已阻止提交');
    return;
  }
  submitting.value = true;
  try {
    reservationId.value = await scanIdCard({
      idCard: info.idCard,
      name: info.name,
      phone: phone.value.trim() || undefined,
      reason: reason.value.trim() || undefined,
    });
    message.success(`读取成功，已生成预约（编号：${reservationId.value}）`);
    addLog('success', `预约提交成功，编号 ${reservationId.value}`);
  } catch (error) {
    addLog(
      'error',
      `预约提交失败：${error instanceof Error ? error.message : '接口请求失败'}`,
    );
  } finally {
    submitting.value = false;
  }
}
function clear() {
  card.value = { success: false };
  reservationId.value = undefined;
  addLog('info', '已清空本次读卡数据');
}
reader.onStatusChange = (status) => {
  supported.value = status !== 'disconnected';
};
onBeforeUnmount(() => reader.disconnect());
</script>
<template>
  <Page
    title="身份证读卡调试"
    description="通过神思 SS628100 读卡服务 WebSocket 接口读取身份证"
  >
    <Alert
      class="mb-4"
      type="info"
      show-icon
      message="使用神思读卡服务 WebSocket 接口"
      description="点击“读取身份证”后只读取一次；服务监听 ws://127.0.0.1:9000。"
    />
    <Row :gutter="16"
      ><Col :xs="24" :xl="15"
        ><Card title="读卡与预约"
          ><template #extra
            ><Space
              >手动填写手机号后提交</Space></template
          ><Descriptions :column="2" bordered size="small" class="mb-4"
            ><DescriptionsItem label="服务状态"
              ><Tag :color="supported ? 'success' : 'default'">{{
                supported ? '读取中' : '未连接'
              }}</Tag></DescriptionsItem
            ><DescriptionsItem label="预约编号">{{
              reservationId || '-'
            }}</DescriptionsItem
            ><DescriptionsItem label="手机号"
              ><Input
                v-model:value="phone"
                placeholder="请输入手机号" /></DescriptionsItem
            ><DescriptionsItem label="来访事由"
              ><Input
                v-model:value="reason"
                placeholder="选填" /></DescriptionsItem></Descriptions
          ><Space wrap class="mb-4"
            ><Button type="primary" :loading="reading" @click="read">{{
              reading ? '读取中...' : '读取身份证'
            }}</Button
            ><Button
              :disabled="!card.idCard || submitting"
              :loading="submitting"
              @click="submit()"
              >提交当前预约</Button
            ><Button @click="clear">清空数据</Button></Space
          ></Card
        ><Card title="证件读取结果"
          ><Empty
            v-if="!card.idCard"
            description="请启动读卡服务，直接扫描身份证"
          /><Descriptions v-else :column="2" bordered size="small"
            ><DescriptionsItem label="姓名">{{
              card.name || '-'
            }}</DescriptionsItem
            ><DescriptionsItem label="性别">{{
              card.sex || '-'
            }}</DescriptionsItem
            ><DescriptionsItem label="证件号码" :span="2">{{
              card.idCard
            }}</DescriptionsItem
            ><DescriptionsItem label="民族">{{
              card.nation || '-'
            }}</DescriptionsItem
            ><DescriptionsItem label="出生日期">{{
              card.bornDate || '-'
            }}</DescriptionsItem
            ><DescriptionsItem label="住址" :span="2">{{
              card.address || '-'
            }}</DescriptionsItem
            ><DescriptionsItem label="签发机关" :span="2">{{
              card.issueDept || '-'
            }}</DescriptionsItem
            ><DescriptionsItem label="有效期限" :span="2"
              >{{ card.issueDate || '-' }} -
              {{ card.expireDate || '-' }}</DescriptionsItem
            ></Descriptions
          ></Card
        ></Col
      ><Col :xs="24" :xl="9"
        ><Card title="调试日志"
          ><template #extra
            ><Button type="link" @click="logs = []">清空日志</Button></template
          ><Empty v-if="!logs.length" description="暂无日志" />
          <div v-for="log in logs" v-else :key="log.id" class="log-row">
            <span>{{ log.time }}</span
            ><Tag
              :color="
                log.level === 'error'
                  ? 'error'
                  : log.level === 'success'
                    ? 'success'
                    : 'blue'
              "
              >{{ log.level }}</Tag
            ><span>{{ log.message }}</span>
          </div></Card
        ></Col
      ></Row
    >
  </Page>
</template>
<style scoped>
.log-row {
  display: grid;
  grid-template-columns: 70px 58px 1fr;
  gap: 8px;
  padding: 9px 0;
  border-bottom: 1px solid hsl(var(--border));
  overflow-wrap: anywhere;
}
</style>
