<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { VisitorReservationApi } from '#/api/vehicle/visitor';

import { ref } from 'vue';

import { Page, useVbenModal } from '@vben/common-ui';

import { Button, Input, Select, Space, message } from 'ant-design-vue';
import dayjs from 'dayjs';

import { ACTION_ICON, TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import {
  getVisitorReservation,
  getVisitorReservationPage,
  getVisitorReservationPageAll,
} from '#/api/vehicle/visitor';
import { findActiveAccessRecord } from '#/utils/access-record-lookup';
import { EXPORT_MAX_COUNT, fetchAllPages } from '#/utils/fetch-all-pages';
import { exportReservationExcel } from '#/utils/vehicle-reservation-excel';
import { printReservation } from '#/utils/vehicle-print';
import GateModal from '#/views/vehicle/access/modules/gate-modal.vue';

import { useGridColumns } from './data';
import DetailModal from './modules/detail-modal.vue';
import ScanIdCardModal from './modules/scan-id-card-modal.vue';

const [ScanIdCardFormModal, scanIdCardFormModalApi] = useVbenModal({
  connectedComponent: ScanIdCardModal,
  destroyOnClose: true,
});
const [DetailFormModal, detailFormModalApi] = useVbenModal({
  connectedComponent: DetailModal,
  destroyOnClose: true,
});
const [GateFormModal, gateFormModalApi] = useVbenModal({
  connectedComponent: GateModal,
  destroyOnClose: true,
});
/** 正在执行进/出门操作的预约 id 与方向 */
const activeGateAction = ref<{ id: number; mode: 'in' | 'out' } | null>(null);
/** 已完成进门操作的预约 id（前端临时跟踪，避免重复按钮显示闪烁） */
const enteredReservationIds = ref(new Set<number>());
/** 已完成出门操作的预约 id（前端临时跟踪） */
const exitedReservationIds = ref(new Set<number>());

/**
 * 进出操作「意图序号」。
 * 「出门」需要先异步反查出入记录再打开弹窗；若反查期间操作员又发起了别的操作
 * （进门 / 查看详情 / 另一次出门），这个延迟返回的结果必须丢弃——否则弹窗会在
 * 几秒后自己弹出来（且模式是「出门」），操作员顺手点确认就成了一次非预期的出门。
 */
let gateIntentSeq = 0;
type QuickDate = 'all' | 'month' | 'sevenDays' | 'today' | 'yesterday';
const activeQuickDate = ref<QuickDate>('today');
/** 导出中（按钮 loading） */
const exporting = ref(false);
const source = ref<number>();
const bridgeRequestId = ref('');
const name = ref('');
const phone = ref('');
const idCard = ref('');
const visitCompany = ref('');

const quickDates: Array<{ label: string; value: QuickDate }> = [
  { label: '今天', value: 'today' },
  { label: '昨天', value: 'yesterday' },
  { label: '近七天', value: 'sevenDays' },
  { label: '一个月', value: 'month' },
  { label: '全部', value: 'all' },
];

/** 各快捷时间对应的起止时间；「全部」返回 undefined 表示不传时间条件 */
function getCreateTimeRange(value: QuickDate): [string, string] | undefined {
  if (value === 'all') return undefined;
  const end = dayjs().endOf('day');
  if (value === 'yesterday') {
    const yesterday = dayjs().subtract(1, 'day');
    return [
      yesterday.startOf('day').format('YYYY-MM-DDTHH:mm:ss'),
      yesterday.endOf('day').format('YYYY-MM-DDTHH:mm:ss'),
    ];
  }
  let start = dayjs().startOf('day');
  if (value === 'month') {
    start = dayjs().subtract(29, 'day').startOf('day');
  } else if (value === 'sevenDays') {
    start = dayjs().subtract(6, 'day').startOf('day');
  }
  return [
    start.format('YYYY-MM-DDTHH:mm:ss'),
    end.format('YYYY-MM-DDTHH:mm:ss'),
  ];
}

function handleQuickDate(value: QuickDate) {
  if (activeQuickDate.value === value) return;
  activeQuickDate.value = value;
  gridApi.reload();
}

function handleRefresh() {
  gridApi.query();
}

function handleResetSearch() {
  bridgeRequestId.value = '';
  name.value = '';
  phone.value = '';
  idCard.value = '';
  visitCompany.value = '';
  gridApi.query();
}

/** 组装基础查询参数（不含时间条件）：列表查询与导出共用 */
function buildBaseParams(page: { currentPage: number; pageSize: number }) {
  return {
    bridgeRequestId: bridgeRequestId.value.trim() || undefined,
    idCard: idCard.value.trim() || undefined,
    name: name.value.trim() || undefined,
    pageNo: page.currentPage,
    pageSize: page.pageSize,
    phone: phone.value.trim() || undefined,
    source: source.value,
    visitCompany: visitCompany.value.trim() || undefined,
  };
}

/**
 * 拉取一页访客预约数据。
 * 预约时间选「全部」时走不带时间条件的接口，否则带上当前快捷时间范围。
 */
function fetchReservationPage(page: { currentPage: number; pageSize: number }) {
  const base = buildBaseParams(page);
  if (activeQuickDate.value === 'all') {
    return getVisitorReservationPageAll(base);
  }
  return getVisitorReservationPage({
    ...base,
    createTime: getCreateTimeRange(activeQuickDate.value),
  });
}

/** 拼出筛选条件描述，写入导出文件的副标题 */
function buildFilterText() {
  const parts: string[] = [];
  const range = getCreateTimeRange(activeQuickDate.value);
  if (range) {
    const quickDateLabel =
      quickDates.find((item) => item.value === activeQuickDate.value)?.label ??
      '';
    parts.push(
      `预约时间：${quickDateLabel}（${dayjs(range[0]).format('YYYY-MM-DD')} ~ ${dayjs(range[1]).format('YYYY-MM-DD')}）`,
    );
  } else {
    parts.push('预约时间：全部');
  }
  if (source.value !== undefined && source.value !== null) {
    parts.push(`预约来源：${source.value === 0 ? '扫码预约' : '刷身份证'}`);
  }
  if (bridgeRequestId.value.trim()) {
    parts.push(`预约编号：${bridgeRequestId.value.trim()}`);
  }
  if (name.value.trim()) parts.push(`姓名：${name.value.trim()}`);
  if (phone.value.trim()) parts.push(`手机号：${phone.value.trim()}`);
  if (idCard.value.trim()) parts.push(`身份证号：${idCard.value.trim()}`);
  if (visitCompany.value.trim()) {
    parts.push(`来访单位：${visitCompany.value.trim()}`);
  }
  return parts.join('，');
}

/** 导出当前筛选条件下的全部访客预约记录为 Excel */
async function handleExport() {
  exporting.value = true;
  const hideLoading = message.loading({
    content: '正在导出访客预约记录…',
    duration: 0,
  });
  try {
    const { list, truncated } =
      await fetchAllPages<VisitorReservationApi.VisitorReservation>({
        fetchPage: (pageNo, pageSize) =>
          fetchReservationPage({ currentPage: pageNo, pageSize }),
      });
    if (list.length === 0) {
      message.warning('当前筛选条件下没有可导出的记录');
      return;
    }
    await exportReservationExcel({
      type: 1,
      records: list,
      filterText: buildFilterText(),
    });
    if (truncated) {
      message.warning(
        `记录过多，仅导出前 ${EXPORT_MAX_COUNT} 条，请缩小筛选范围后重试`,
      );
    } else {
      message.success(`已导出 ${list.length} 条记录`);
    }
  } catch (error) {
    console.error('访客预约导出失败:', error);
    message.error('导出失败，请重试');
  } finally {
    hideLoading();
    exporting.value = false;
  }
}

function handleScanIdCard() {
  scanIdCardFormModalApi.open();
}
function handleDetail(row: VisitorReservationApi.VisitorReservation) {
  // 打开详情视为一次新的操作意图，丢弃在途的出门反查结果
  gateIntentSeq += 1;
  detailFormModalApi.setData({ id: row.id }).open();
}
async function handlePrint(row: VisitorReservationApi.VisitorReservation) {
  const detail = row.id ? await getVisitorReservation(row.id) : row;
  printReservation('visitor', detail);
}
/**
 * 按钮显示规则（以后端 accessStatus 为准）：
 * 未进门(0) → 显示「进门」；已进门(1) → 显示「出门」；已出门(2) → 不显示。
 * 后端未返回 accessStatus 时回退旧字段 hasAccessRecord。
 */

/** 是否显示「进门」按钮：仅未进门时显示 */
function canShowIn(row: VisitorReservationApi.VisitorReservation): boolean {
  if (row.id == null) return false;
  if (enteredReservationIds.value.has(row.id)) return false;
  if (exitedReservationIds.value.has(row.id)) return false;
  if (row.accessStatus === 0) return true;
  if (row.accessStatus === 1 || row.accessStatus === 2) return false;
  return row.hasAccessRecord !== true;
}

/** 是否显示「出门」按钮：仅已进门时显示 */
function canShowOut(row: VisitorReservationApi.VisitorReservation): boolean {
  if (row.id == null) return false;
  if (exitedReservationIds.value.has(row.id)) return false;
  if (enteredReservationIds.value.has(row.id)) return true;
  if (row.accessStatus === 1) return true;
  if (row.accessStatus === 0 || row.accessStatus === 2) return false;
  return row.hasAccessRecord === true;
}

function handleIn(row: VisitorReservationApi.VisitorReservation) {
  if (row.id == null) return;
  gateIntentSeq += 1;
  activeGateAction.value = { id: row.id, mode: 'in' };
  gateFormModalApi
    .setData({
      mode: 'in',
      type: 1,
      reservationId: row.id,
      label: row.name,
    })
    .open();
}

/** 打开出门弹窗：先按预约 ID 精确查到对应出入记录，再用 mode='out' 打开 */
async function handleOut(row: VisitorReservationApi.VisitorReservation) {
  if (row.id == null) return;
  const seq = ++gateIntentSeq;
  try {
    // 只用文档确认支持的参数拉取，再用响应里的 reservationId 精确匹配。
    // 匹配不到就报错返回——绝不回退到「列表第一条」，否则会把别的记录关掉
    const activeRecord = await findActiveAccessRecord(row.id, 1);

    // 反查期间若操作员又做了别的操作（进门/详情/另一次出门），丢弃这次过期结果，
    // 避免「出门弹窗」在几秒后自己弹出来被误确认
    if (seq !== gateIntentSeq) return;

    if (!activeRecord?.id) {
      message.error(
        '未找到该预约对应的进门记录，请到「出入记录」页面确认后再操作',
      );
      return;
    }

    activeGateAction.value = { id: row.id, mode: 'out' };
    gateFormModalApi
      .setData({
        mode: 'out',
        id: Number(activeRecord.id),
        label: row.name,
      })
      .open();
  } catch (error) {
    message.error(
      `查询进门记录失败：${error instanceof Error ? error.message : '未知错误'}`,
    );
  }
}

/** 进出操作成功后更新前端临时跟踪状态并刷新 */
function handleGateSuccess() {
  if (!activeGateAction.value) {
    handleRefresh();
    return;
  }
  const { id, mode } = activeGateAction.value;
  if (mode === 'in') {
    enteredReservationIds.value = new Set([...enteredReservationIds.value, id]);
  } else {
    exitedReservationIds.value = new Set([...exitedReservationIds.value, id]);
  }
  activeGateAction.value = null;
  handleRefresh();
}

const [Grid, gridApi] = useVbenVxeGrid({
  gridOptions: {
    columns: useGridColumns(),
    height: 'auto',
    keepSource: true,
    proxyConfig: {
      ajax: {
        query: async ({ page }) => {
          return await fetchReservationPage(page);
        },
      },
    },
    rowConfig: {
      keyField: 'id',
      isHover: true,
    },
    toolbarConfig: {
      custom: true,
      refresh: true,
    },
  } as VxeTableGridOptions<VisitorReservationApi.VisitorReservation>,
});
</script>

<template>
  <Page auto-content-height>
    <ScanIdCardFormModal @success="handleRefresh" />
    <DetailFormModal />
    <GateFormModal @success="handleGateSuccess" />
    <Grid class="reservation-grid">
      <template #toolbar-actions>
        <Space :size="10" wrap>
          <span class="quick-date-label">预约时间</span>
          <Button
            v-for="item in quickDates"
            :key="item.value"
            class="quick-date-button"
            :type="activeQuickDate === item.value ? 'primary' : 'default'"
            size="large"
            @click="handleQuickDate(item.value)"
          >
            {{ item.label }}
          </Button>
          <span class="quick-date-label">预约来源</span>
          <Select
            v-model:value="source"
            allow-clear
            class="w-32"
            placeholder="全部来源"
            size="large"
            :options="[
              { label: '扫码预约', value: 0 },
              { label: '刷身份证', value: 1 },
            ]"
            @change="handleRefresh"
          />
          <Input
            v-model:value="bridgeRequestId"
            allow-clear
            class="w-36"
            inputmode="numeric"
            placeholder="预约编号"
            size="large"
            @press-enter="handleRefresh"
          />
          <Input
            v-model:value="name"
            allow-clear
            class="w-36"
            placeholder="姓名"
            size="large"
            @press-enter="handleRefresh"
          />
          <Input
            v-model:value="phone"
            allow-clear
            class="w-44"
            inputmode="tel"
            placeholder="手机号"
            size="large"
            @press-enter="handleRefresh"
          />
          <Input
            v-model:value="idCard"
            allow-clear
            class="w-48"
            placeholder="身份证号"
            size="large"
            @press-enter="handleRefresh"
          />
          <Input
            v-model:value="visitCompany"
            allow-clear
            class="w-48"
            placeholder="来访单位"
            size="large"
            @press-enter="handleRefresh"
          />
          <Button size="large" type="primary" @click="handleRefresh">
            查询
          </Button>
          <Button size="large" @click="handleResetSearch">重置</Button>
        </Space>
      </template>
      <template #toolbar-tools>
        <TableAction
          class="gate-actions"
          :actions="[
            {
              label: '读取身份证',
              type: 'primary',
              size: 'large',
              icon: ACTION_ICON.ADD,
              onClick: handleScanIdCard,
            },
            {
              label: '导出表格',
              type: 'default',
              size: 'large',
              icon: ACTION_ICON.DOWNLOAD,
              loading: exporting,
              onClick: handleExport,
            },
          ]"
        />
      </template>
      <template #actions="{ row }">
        <TableAction
          :actions="[
            {
              label: '详情',
              type: 'default',
              size: 'large',
              icon: ACTION_ICON.VIEW,
              auth: ['vehicle:visitor:query'],
              disabled: row.id == null,
              onClick: handleDetail.bind(null, row),
            },
            {
              label: '进门',
              type: 'primary',
              size: 'large',
              icon: ACTION_ICON.AUDIT,
              auth: ['vehicle:access:in'],
              ifShow: canShowIn(row),
              onClick: handleIn.bind(null, row),
            },
            {
              label: '出门',
              type: 'default',
              size: 'large',
              icon: ACTION_ICON.CLOSE,
              auth: ['vehicle:access:out'],
              ifShow: canShowOut(row),
              // 进门成功后「出门」会顶替「进门」出现在同一位置，连点/触屏很容易误触，
              // 因此出门必须二次确认（出门后不可撤销）
              popConfirm: {
                title: '确认让该访客出门？出门后不可撤销',
                okText: '确认出门',
                cancelText: '取消',
                confirm: () => handleOut(row),
              },
            },
            {
              label: '打印',
              type: 'default',
              size: 'large',
              icon: ACTION_ICON.PRINT,
              auth: ['vehicle:visitor:print'],
              disabled: row.id == null,
              onClick: handlePrint.bind(null, row),
            },
          ]"
        />
      </template>
    </Grid>
  </Page>
</template>

<style scoped>
.quick-date-label {
  color: hsl(var(--foreground));
  font-size: 17px;
  font-weight: 700;
}

.quick-date-button {
  min-width: 88px;
  font-size: 16px;
  font-weight: 600;
}

.reservation-grid :deep(.vxe-table--header .vxe-header--column) {
  font-size: 16px;
  font-weight: 700;
}

.reservation-grid :deep(.vxe-table--body .vxe-body--column) {
  font-size: 16px;
}

.reservation-grid :deep(.vxe-cell) {
  padding-bottom: 10px;
  padding-top: 10px;
}

.gate-actions :deep(.ant-btn) {
  min-width: 76px;
  font-size: 16px;
  font-weight: 600;
}
</style>
