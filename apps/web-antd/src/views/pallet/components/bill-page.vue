<script lang="ts" setup>
import { ref } from 'vue';

import { message } from 'ant-design-vue';

import { ACTION_ICON, TableAction } from '#/adapter/vxe-table';

import {
  actionColumn,
  auditOptions,
  dateRange,
  input,
  tagColumn,
  timeColumn,
} from '../shared';
import ListPage from './list-page.vue';

const props = defineProps<{
  audit?: (data: any) => Promise<any>;
  billType: 'in' | 'out';
  get: (id: number) => Promise<any>;
  permission: string;
  query: (p: any) => Promise<any>;
  timeField: string;
  timeTitle: string;
  title: string;
}>();
const listRef = ref();
const detailOpen = ref(false);
const auditOpen = ref(false);
const detail = ref<any>({});
const auditForm = ref({ id: 0, approved: true, auditOpinion: '' });
const billName = props.billType === 'in' ? '卡板入库单' : '卡板出库单';
const empty = (value: any) => value ?? '—';

const columns = [
  { field: 'no', title: '编号', fixed: 'left' as const, minWidth: 190 },
  { field: 'ownerName', title: '货主名称', minWidth: 130 },
  { field: 'factoryName', title: '工厂名称', minWidth: 130 },
  { field: 'palletName', title: '卡板名称', minWidth: 130 },
  tagColumn('status', '状态', auditOptions),
  timeColumn(props.timeField, props.timeTitle),
  timeColumn(),
  { ...actionColumn, width: 180 },
];
const schema = [
  input('no', '编号'),
  {
    fieldName: 'status',
    label: '状态',
    component: 'Select',
    componentProps: { allowClear: true, options: auditOptions },
  },
  dateRange(props.timeField, props.timeTitle),
];
async function loadDetail(r: any) {
  detail.value = await props.get(r.id);
  detailOpen.value = true;
}
function openAudit(r: any) {
  auditForm.value = { id: r.id, approved: true, auditOpinion: '' };
  auditOpen.value = true;
}
async function submit() {
  await props.audit!(auditForm.value);
  auditOpen.value = false;
  message.success(auditForm.value.approved ? '审核已通过' : '审核已驳回');
  listRef.value?.query();
}
function actions(r: any): any[] {
  return [
    {
      label: '详情',
      type: 'link',
      icon: ACTION_ICON.VIEW,
      auth: [`${props.permission}:query`],
      onClick: () => loadDetail(r),
    },
    ...(props.audit && (r.status === 10 || r.statusName === '待审核')
      ? [
          {
            label: '审核',
            type: 'link',
            icon: ACTION_ICON.EDIT,
            auth: [`${props.permission}:audit`],
            onClick: () => openAudit(r),
          },
        ]
      : []),
  ];
}
</script>

<template>
  <div class="h-full">
    <ListPage
      ref="listRef"
      :title="title"
      :columns="columns"
      :schema="schema"
      :query="query"
    >
      <template #actions="{ row }">
<TableAction :actions="actions(row)" />
</template>
    </ListPage>
    <a-modal v-model:open="detailOpen" :title="billName" width="820px">
      <div class="bill-print-area">
        <div class="bill-header">
          <h2>{{ billName }}</h2>
          <span>单据编号：{{ empty(detail.no) }}</span>
        </div>
        <div class="overview-grid">
          <div class="overview-item">
            <span>货主</span><strong>{{ empty(detail.ownerName) }}</strong>
          </div>
          <div class="overview-item">
            <span>工厂</span><strong>{{ empty(detail.factoryName) }}</strong>
          </div>
          <div class="overview-item">
            <span>{{ timeTitle }}</span><strong>{{ empty(detail[timeField]) }}</strong>
          </div>
          <div class="overview-item overview-wide">
            <span>备注</span><strong>{{ empty(detail.remark) }}</strong>
          </div>
        </div>
        <h3 class="section-title">商品明细</h3>
        <a-table
          size="small"
          bordered
          :pagination="false"
          :data-source="detail.items || []"
          :columns="[
            {
              title: '序号',
              key: 'index',
              width: 70,
              customRender: ({ index }: any) => index + 1,
            },
            { title: '卡板名称', dataIndex: 'palletName' },
            { title: '卡板编码', dataIndex: 'palletCode' },
            { title: '数量', dataIndex: 'quantity', width: 130 },
          ]"
          row-key="palletId"
        />
        <div class="bill-signatures">
          <div>
            <span>经手人</span><strong>{{ empty(detail.handlerName) }}</strong>
          </div>
          <div class="signature-right">
            <span>审核人</span><strong>{{ empty(detail.auditUserName) }}</strong>
          </div>
        </div>
      </div>
      <template #footer>
        <a-button @click="detailOpen = false">关闭</a-button>
      </template>
    </a-modal>
    <a-modal v-model:open="auditOpen" title="单据审核" @ok="submit">
      <a-form layout="vertical">
<a-form-item label="审核结果" required>
<a-radio-group v-model:value="auditForm.approved">
<a-radio :value="true">通过</a-radio><a-radio :value="false">驳回</a-radio>
</a-radio-group>
</a-form-item><a-form-item label="审核意见">
<a-textarea v-model:value="auditForm.auditOpinion" />
</a-form-item>
</a-form>
    </a-modal>
  </div>
</template>

<style scoped>
.bill-header {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  margin-bottom: 12px;
  padding-bottom: 8px;
  border-bottom: 2px solid #1677ff;
}
.bill-header h2 {
  margin: 0;
  font-size: 24px;
  font-weight: 600;
  color: #1f2937;
}
.overview-grid {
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
  margin-bottom: 0;
  color: #8c8c8c;
  font-size: 12px;
  line-height: 1.2;
}
.overview-item > strong {
  overflow-wrap: anywhere;
  color: #1f2937;
  font-size: 14px;
  font-weight: 500;
  line-height: 1.5;
}
.overview-item .status-value {
  color: #1677ff;
  font-weight: 600;
}
.overview-wide {
  grid-column: 1 / -1;
}
.section-title {
  margin: 12px 0 6px;
  font-size: 16px;
  font-weight: 600;
}
.bill-signatures {
  display: flex;
  justify-content: space-between;
  margin-top: 12px;
  color: #374151;
}
.bill-signatures > div {
  display: flex;
  min-width: 220px;
  align-items: center;
  gap: 14px;
  border-bottom: 1px solid #9ca3af;
  padding: 8px 4px;
}
.bill-signatures span {
  color: #6b7280;
  font-size: 13px;
}
.bill-signatures strong {
  color: #111827;
  font-size: 15px;
  font-weight: 600;
}
.signature-right {
  justify-content: flex-end;
}
:deep(.ant-table-small .ant-table-thead > tr > th),
:deep(.ant-table-small .ant-table-tbody > tr > td) {
  padding: 5px 8px !important;
}
:global(.dark) .overview-grid {
  border-color: #3f3f46;
  background: #3f3f46;
}
:global(.dark) .overview-item {
  background: #1f2024;
}
:global(.dark) .overview-item > span,
:global(.dark) .bill-signatures span {
  color: #a1a1aa;
}
:global(.dark) .overview-item > strong,
:global(.dark) .bill-signatures strong,
:global(.dark) .bill-header {
  color: #f2f2f2;
}
@media print {
  @page {
    size: A5 portrait;
    margin: 8mm;
  }
  :global(body *) {
    visibility: hidden;
  }
  .bill-print-area,
  .bill-print-area * {
    visibility: visible;
  }
  .bill-print-area {
    position: fixed;
    inset: 0;
    padding: 0;
    background: white;
  }
  .overview-grid {
    print-color-adjust: exact;
  }
}
</style>
