<script lang="ts" setup>
import { ref } from 'vue';
import { useRouter } from 'vue-router';

import { message, Modal } from 'ant-design-vue';

import { ACTION_ICON, TableAction } from '#/adapter/vxe-table';
import {
  auditOrder,
  completeOrder,
  correctOrderQuantity,
  getOrder,
  getOrderCorrectionLogList,
  getOrderPage,
  getOwnerSimpleList,
  withdrawOrder,
} from '#/api/pallet';
import { exportRowsToExcel } from '#/utils/export-excel';
import {
  createOrderPrintDocument,
  goodsDisplay,
  printPalletDocument,
} from '#/utils/pallet-print';

import ListPage from '../components/list-page.vue';
import {
  actionColumn,
  auditOptions,
  completedOptions,
  dateRange,
  input,
  orderTypeOptions,
  tagColumn,
  timeColumn,
} from '../shared';
const router = useRouter();
const listPage = ref();
const exportLoading = ref(false);
const detailOpen = ref(false);
const detailLoading = ref(false);
const auditOpen = ref(false);
const auditSaving = ref(false);
const withdrawOpen = ref(false);
const withdrawSaving = ref(false);
const withdrawForm = ref({ id: 0, reason: '' });
const detail = ref<any>({});
const correctionLogs = ref<any[]>([]);
const correctionOpen = ref(false);
const correctionSaving = ref(false);
const correctingItem = ref<any>({});
const correctionForm = ref({
  orderId: 0,
  itemId: 0,
  quantity: 1,
  reason: '',
});
const auditForm = ref({ id: 0, approved: true, auditOpinion: '' });
const columns = [
  { field: 'no', title: '编号', minWidth: 190 },
  { field: 'ownerName', title: '货主名称', minWidth: 130 },
  { field: 'factoryName', title: '工厂名称', minWidth: 130 },
  { field: 'palletName', title: '卡板名称', minWidth: 130 },
  {
    field: 'hasGoods',
    title: '是否有货出仓',
    minWidth: 110,
    formatter: ({ row }: any) => row.hasGoodsName || goodsDisplay(row),
  },
  {
    field: 'orderType',
    title: '类型',
    minWidth: 150,
    formatter: ({ cellValue, row }: any) =>
      orderTypeOptions.find(
        (option) => option.value === Number(cellValue ?? row.orderType),
      )?.label ||
      row.orderTypeName ||
      '—',
  },
  tagColumn('status', '状态', auditOptions),
  tagColumn('completed', '完成状态', completedOptions),
  timeColumn('orderTime', '录单时间'),
  timeColumn(),
  { ...actionColumn, width: 310 },
];
const schema = [
  input('no', '编号'),
  {
    fieldName: 'ownerId',
    label: '货主',
    component: 'ApiSelect',
    componentProps: {
      api: getOwnerSimpleList,
      labelField: 'name',
      valueField: 'id',
      allowClear: true,
      showSearch: true,
      optionFilterProp: 'label',
      placeholder: '请选择货主',
    },
  },
  {
    fieldName: 'orderType',
    label: '开单类型',
    component: 'Select',
    componentProps: { allowClear: true, options: orderTypeOptions },
  },
  dateRange('orderTime', '录单时间'),
];
function create() {
  router.push({ name: 'PalletOrderCreate' });
}
async function loadDetail(orderId: number) {
  detailLoading.value = true;
  try {
    const [order, logs] = await Promise.all([
      getOrder(orderId),
      getOrderCorrectionLogList(orderId),
    ]);
    detail.value = order;
    correctionLogs.value = logs || [];
  } finally {
    detailLoading.value = false;
  }
}
async function show(r: any) {
  detailOpen.value = true;
  correctionLogs.value = [];
  await loadDetail(r.id);
}
function openCorrection(item: any) {
  if (!item.id) {
    message.warning('该明细缺少 ID，暂时无法更正');
    return;
  }
  correctingItem.value = item;
  correctionForm.value = {
    orderId: detail.value.id,
    itemId: item.id,
    quantity: item.quantity,
    reason: '',
  };
  correctionOpen.value = true;
}
async function submitCorrection() {
  const reason = correctionForm.value.reason.trim();
  if (
    !Number.isInteger(correctionForm.value.quantity) ||
    correctionForm.value.quantity <= 0
  ) {
    message.warning('新数量必须为大于 0 的整数');
    return;
  }
  if (!reason) {
    message.warning('请填写更正原因');
    return;
  }
  if (reason.length > 500) {
    message.warning('更正原因不能超过 500 字');
    return;
  }
  correctionSaving.value = true;
  try {
    const logId = await correctOrderQuantity({
      ...correctionForm.value,
      reason,
    });
    correctionOpen.value = false;
    message.success(`数量更正成功${logId ? `（日志 ID：${logId}）` : ''}`);
    await Promise.all([
      loadDetail(correctionForm.value.orderId),
      listPage.value?.query(),
    ]);
  } finally {
    correctionSaving.value = false;
  }
}
async function printOrder(row: any) {
  const data = await getOrder(row.id);
  printPalletDocument('order', createOrderPrintDocument(data));
}
function openAudit(row: any) {
  auditForm.value = { id: row.id, approved: true, auditOpinion: '' };
  auditOpen.value = true;
}
async function submitAudit() {
  auditSaving.value = true;
  try {
    await auditOrder(auditForm.value);
    auditOpen.value = false;
    message.success(auditForm.value.approved ? '审核已通过' : '审核已驳回');
    listPage.value?.query();
  } finally {
    auditSaving.value = false;
  }
}
function complete(row: any) {
  Modal.confirm({
    title: `确认完成开单“${row.no}”吗？`,
    content: '完成后将不能再审核、驳回、撤回或修改数量。',
    okText: '确认完成',
    async onOk() {
      await completeOrder(row.id);
      message.success('开单已完成');
      await Promise.all([
        listPage.value?.query(),
        detailOpen.value && detail.value.id === row.id
          ? loadDetail(row.id)
          : undefined,
      ]);
    },
  });
}
function openWithdraw(row: any) {
  withdrawForm.value = { id: row.id, reason: '' };
  withdrawOpen.value = true;
}
async function submitWithdraw() {
  if (withdrawSaving.value) return;
  const reason = withdrawForm.value.reason.trim();
  if (!reason) {
    message.warning('撤回原因不能为空');
    return;
  }
  if (reason.length > 200) {
    message.warning('撤回原因不能超过 200 个字符');
    return;
  }
  withdrawSaving.value = true;
  try {
    await withdrawOrder({ id: withdrawForm.value.id, reason });
    withdrawOpen.value = false;
    message.success('开单撤回成功');
    await Promise.all([
      listPage.value?.query(),
      detailOpen.value ? loadDetail(withdrawForm.value.id) : undefined,
    ]);
  } finally {
    withdrawSaving.value = false;
  }
}
async function exportTable() {
  exportLoading.value = true;
  try {
    const params = await listPage.value?.getQueryParams();
    const firstPage = await getOrderPage({
      ...params,
      pageNo: 1,
      pageSize: 100,
    });
    const rows = [...firstPage.list];
    const pageCount = Math.ceil(firstPage.total / 100);
    for (let pageNo = 2; pageNo <= pageCount; pageNo++) {
      const page = await getOrderPage({ ...params, pageNo, pageSize: 100 });
      rows.push(...page.list);
    }
    exportRowsToExcel(
      `开单管理-${new Date().toISOString().slice(0, 10)}.xls`,
      [
        { field: 'no', title: '编号' },
        { field: 'ownerName', title: '货主名称' },
        { field: 'factoryName', title: '工厂名称' },
        { field: 'palletName', title: '卡板名称' },
        {
          field: 'orderType',
          title: '类型',
          formatter: (row: any) =>
            orderTypeOptions.find(
              (option) => option.value === Number(row.orderType),
            )?.label ||
            row.orderTypeName ||
            '',
        },
        { field: 'statusName', title: '状态' },
        {
          field: 'completed',
          title: '完成状态',
          formatter: (row: any) =>
            completedOptions.find(
              (option) => option.value === Number(row.completed),
            )?.label ||
            row.completedName ||
            '',
        },
        { field: 'orderTime', title: '录单时间' },
        { field: 'createTime', title: '创建时间' },
      ],
      rows,
    );
    message.success(`已导出 ${rows.length} 条数据`);
  } finally {
    exportLoading.value = false;
  }
}
function actions(row: any): any[] {
  return [
    {
      label: '详情',
      type: 'link',
      icon: ACTION_ICON.VIEW,
      auth: ['pallet:order:query'],
      onClick: () => show(row),
    },
    ...(row.status === 40
      ? []
      : [
          {
            label: '打印',
            type: 'link',
            icon: ACTION_ICON.DOWNLOAD,
            auth: ['pallet:order:query'],
            onClick: () => printOrder(row),
          },
        ]),
    ...((row.status === 10 || row.statusName === '待审核') &&
    Number(row.completed) !== 1
      ? [
          {
            label: '审核',
            type: 'link',
            icon: ACTION_ICON.EDIT,
            auth: ['pallet:order:audit'],
            onClick: () => openAudit(row),
          },
        ]
      : []),
    ...(Number(row.completed) !== 1 && Number(row.status) !== 40
      ? [
          {
            label: '完成',
            type: 'link',
            icon: ACTION_ICON.EDIT,
            auth: ['pallet:order:audit'],
            onClick: () => complete(row),
          },
          {
            label: '撤回',
            type: 'link',
            danger: true,
            icon: ACTION_ICON.DELETE,
            auth: ['pallet:order:create'],
            onClick: () => openWithdraw(row),
          },
        ]
      : []),
  ];
}
</script>
<template>
  <div class="h-full">
    <ListPage
      ref="listPage"
      title="开单管理"
      :columns="columns"
      :schema="schema"
      :query="getOrderPage"
    >
      <template #toolbar-left>
        <a-button
          v-access:code="['pallet:order:create']"
          class="order-create-button"
          size="large"
          type="primary"
          @click="create"
        >
          新增开单
        </a-button>
      </template>
      <template #toolbar>
        <a-space>
          <a-button
            v-access:code="['pallet:order:query']"
            :loading="exportLoading"
            @click="exportTable"
          >
            下载表格
          </a-button>
        </a-space> </template
      ><template #actions="{ row }">
        <TableAction :actions="actions(row)" />
      </template> </ListPage
    ><a-modal
      v-model:open="detailOpen"
      title="开单详情"
      width="820px"
      :footer="null"
      :loading="detailLoading"
    >
      <div
        class="mb-5 flex items-end justify-between border-b-2 border-blue-500 pb-3"
      >
        <div>
          <div class="text-2xl font-semibold">卡板开单</div>
          <div class="mt-1 text-gray-400">{{ detail.no }}</div>
        </div>
        <a-tag color="blue">
          {{
            orderTypeOptions.find((v) => v.value === detail.orderType)?.label
          }}
        </a-tag>
      </div>
      <div class="order-overview">
        <div class="overview-item">
          <span>货主</span><strong>{{ detail.ownerName || '—' }}</strong>
        </div>
        <div class="overview-item">
          <span>工厂</span><strong>{{ detail.factoryName || '—' }}</strong>
        </div>
        <div class="overview-item">
          <span>开单类型</span
          ><strong>{{
            orderTypeOptions.find((v) => v.value === detail.orderType)?.label ||
            '—'
          }}</strong>
        </div>
        <div class="overview-item">
          <span>单据状态</span
          ><strong>{{
            auditOptions.find((v) => v.value === detail.status)?.label || '—'
          }}</strong>
        </div>
        <div class="overview-item">
          <span>完成状态</span
          ><strong>{{
            completedOptions.find((v) => v.value === Number(detail.completed))
              ?.label ||
            detail.completedName ||
            '—'
          }}</strong>
        </div>
        <div class="overview-item">
          <span>录单时间</span><strong>{{ detail.orderTime || '—' }}</strong>
        </div>
        <div class="overview-item">
          <span>操作人</span><strong>{{ detail.handlerName || '—' }}</strong>
        </div>
        <div class="overview-item overview-wide">
          <span>全部卡板</span><strong>{{ detail.palletName || '—' }}</strong>
        </div>
        <div class="overview-item overview-wide">
          <span>是否有货出仓</span
          ><strong>{{ goodsDisplay(detail) }}</strong>
        </div>
      </div>
      <template v-if="detail.hasGoods && detail.productItems?.length">
        <h3 class="mb-2 mt-5 font-semibold">商品明细</h3>
        <a-table
          size="small"
          bordered
          :pagination="false"
          :data-source="detail.productItems"
          :columns="[
            { title: '商品名称', dataIndex: 'productName' },
            { title: '数量', dataIndex: 'quantity', width: 160 },
          ]"
        />
      </template>
      <template v-if="detail.status === 40">
        <h3 class="mb-2 mt-5 font-semibold">撤回信息</h3>
        <div class="order-overview">
          <div class="overview-item">
            <span>撤回人</span
            ><strong>{{
              detail.withdrawUserName || detail.withdrawUserId || '—'
            }}</strong>
          </div>
          <div class="overview-item">
            <span>撤回时间</span
            ><strong>{{ detail.withdrawTime || '—' }}</strong>
          </div>
          <div class="overview-item overview-wide">
            <span>撤回原因</span
            ><strong>{{ detail.withdrawReason || '—' }}</strong>
          </div>
        </div>
      </template>
      <h3 v-if="detail.deliveryItems?.length" class="mb-2 mt-5 font-semibold">
        送板入仓明细
      </h3>
      <a-table
        v-if="detail.deliveryItems?.length"
        size="small"
        bordered
        :pagination="false"
        :data-source="detail.deliveryItems"
        :columns="[
          { title: '送板入仓产品', dataIndex: 'palletName' },
          { title: '产品编码', dataIndex: 'palletCode' },
          { title: '数量', dataIndex: 'quantity' },
          { title: '操作', key: 'action', width: 80 },
        ]"
        row-key="id"
      >
        <template #bodyCell="{ column, record }">
          <a-button
            v-if="
              column.key === 'action' &&
              detail.status === 20 &&
              Number(detail.completed) !== 1
            "
            v-access:code="['pallet:order:create']"
            type="link"
            size="small"
            @click="openCorrection(record)"
          >
            修改
          </a-button>
        </template>
      </a-table>
      <h3 v-if="detail.carryItems?.length" class="mb-2 mt-5 font-semibold">
        带板出仓明细
      </h3>
      <a-table
        v-if="detail.carryItems?.length"
        size="small"
        bordered
        :pagination="false"
        :data-source="detail.carryItems"
        :columns="[
          { title: '带板出仓产品', dataIndex: 'palletName' },
          { title: '产品编码', dataIndex: 'palletCode' },
          { title: '数量', dataIndex: 'quantity' },
          { title: '操作', key: 'action', width: 80 },
        ]"
        row-key="id"
      >
        <template #bodyCell="{ column, record }">
          <a-button
            v-if="
              column.key === 'action' &&
              detail.status === 20 &&
              Number(detail.completed) !== 1
            "
            v-access:code="['pallet:order:create']"
            type="link"
            size="small"
            @click="openCorrection(record)"
          >
            修改
          </a-button>
        </template>
      </a-table>
      <h3 class="mb-2 mt-5 font-semibold">数量更正记录</h3>
      <a-table
        size="small"
        bordered
        :pagination="false"
        :locale="{ emptyText: '暂无更正记录' }"
        :data-source="correctionLogs"
        :columns="[
          { title: '更正单号', dataIndex: 'correctionNo', width: 180 },
          { title: '明细 ID', dataIndex: 'orderItemId', width: 90 },
          { title: '更正前', dataIndex: 'beforeQuantity', width: 80 },
          { title: '更正后', dataIndex: 'afterQuantity', width: 80 },
          { title: '库存差额', dataIndex: 'stockDelta', width: 90 },
          { title: '库存流水 ID', dataIndex: 'stockRecordId', width: 110 },
          { title: '操作人', dataIndex: 'handlerName', width: 100 },
          { title: '更正时间', dataIndex: 'correctionTime', width: 170 },
          { title: '原因', dataIndex: 'reason' },
        ]"
        :row-key="(record: any) => record.id || record.correctionNo"
        :scroll="{ x: 1100 }"
      />
      <div
        v-if="Number(detail.completed) !== 1 && Number(detail.status) !== 40"
        class="mt-5 text-right"
      >
        <a-button
          v-access:code="['pallet:order:audit']"
          class="mr-2"
          type="primary"
          @click="complete(detail)"
        >
          完成开单
        </a-button>
        <a-button
          v-access:code="['pallet:order:create']"
          danger
          @click="openWithdraw(detail)"
        >
          撤回开单
        </a-button>
      </div>
    </a-modal>
    <a-modal
      v-model:open="withdrawOpen"
      title="撤回开单"
      :confirm-loading="withdrawSaving"
      ok-text="确认撤回"
      ok-type="danger"
      :mask-closable="!withdrawSaving"
      :keyboard="!withdrawSaving"
      @ok="submitWithdraw"
    >
      <a-alert
        class="mb-4"
        type="warning"
        show-icon
        message="撤回后将恢复库存，并作废关联放行条和原库存记录，此操作不可重复。"
      />
      <a-form layout="vertical">
        <a-form-item label="撤回原因" required>
          <a-textarea
            v-model:value="withdrawForm.reason"
            :disabled="withdrawSaving"
            :maxlength="200"
            :rows="4"
            show-count
            placeholder="请输入撤回原因"
          />
        </a-form-item>
      </a-form>
    </a-modal>
    <a-modal
      v-model:open="correctionOpen"
      title="修改开单数量"
      :confirm-loading="correctionSaving"
      ok-text="确认更正"
      @ok="submitCorrection"
    >
      <a-form layout="vertical">
        <a-form-item label="卡板产品">
          <a-input
            :value="`${correctingItem.palletName || '—'}${correctingItem.palletCode ? `（${correctingItem.palletCode}）` : ''}`"
            disabled
          />
        </a-form-item>
        <a-form-item label="当前数量">
          <a-input-number
            :value="correctingItem.quantity"
            class="w-full"
            disabled
          />
        </a-form-item>
        <a-form-item label="新数量" required>
          <a-input-number
            v-model:value="correctionForm.quantity"
            class="w-full"
            :min="1"
            :precision="0"
            placeholder="请输入修正后的数量"
          />
        </a-form-item>
        <a-form-item label="更正原因" required>
          <a-textarea
            v-model:value="correctionForm.reason"
            :maxlength="500"
            :rows="4"
            show-count
            placeholder="请说明数量更正原因"
          />
        </a-form-item>
        <a-alert
          type="info"
          show-icon
          message="请输入修正后的最终数量，库存差额由系统自动计算。"
        />
      </a-form>
    </a-modal>
    <a-modal
      v-model:open="auditOpen"
      title="开单审核"
      :confirm-loading="auditSaving"
      @ok="submitAudit"
    >
      <a-form layout="vertical">
        <a-form-item label="审核结果" required>
          <a-radio-group v-model:value="auditForm.approved">
            <a-radio :value="true">通过</a-radio>
            <a-radio :value="false">驳回</a-radio>
          </a-radio-group>
        </a-form-item>
        <a-form-item label="审核意见">
          <a-textarea v-model:value="auditForm.auditOpinion" />
        </a-form-item>
      </a-form>
    </a-modal>
  </div>
</template>

<style scoped>
.order-create-button {
  height: 42px;
  padding: 0 24px;
  font-size: 16px;
  font-weight: 600;
}
.order-overview {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  overflow: hidden;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  background: #e5e7eb;
  gap: 1px;
}
.overview-item {
  display: flex;
  min-height: 40px;
  align-items: center;
  padding: 6px 10px;
  background: #fff;
}
.overview-item > span {
  width: 76px;
  flex: none;
  color: #6b7280;
  font-size: 13px;
}
.overview-item > strong {
  overflow-wrap: anywhere;
  color: #111827;
  font-size: 14px;
  font-weight: 500;
  line-height: 1.4;
}
.overview-wide {
  grid-column: 1 / -1;
}
:global(.dark) .order-overview {
  border-color: #3f3f46;
  background: #3f3f46;
}
:global(.dark) .overview-item {
  background: #1f2024;
}
:global(.dark) .overview-item > span {
  color: #a1a1aa;
}
:global(.dark) .overview-item > strong {
  color: #f2f2f2;
}
</style>
