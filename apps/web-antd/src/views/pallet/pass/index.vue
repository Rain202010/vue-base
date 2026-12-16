<script lang="ts" setup>
import { ref } from 'vue';

import { message } from 'ant-design-vue';

import { ACTION_ICON, TableAction } from '#/adapter/vxe-table';
import { getPass, getPassPage } from '#/api/pallet';
import { exportRowsToExcel } from '#/utils/export-excel';
import { mergePassItems } from '#/utils/pallet-pass';
import { goodsDisplay } from '#/utils/pallet-print';

import ListPage from '../components/list-page.vue';
import { actionColumn, dateRange, input, timeColumn } from '../shared';

const detail = ref<any>({});
const open = ref(false);
const listPage = ref();
const exportLoading = ref(false);
const empty = (value: any) => value ?? '—';
const departmentName = (data: any) =>
  data.deptName || data.departmentName || '—';
const columns = [
  { field: 'no', title: '编号', minWidth: 190 },
  { field: 'ownerName', title: '货主名称', minWidth: 130 },
  { field: 'factoryName', title: '工厂名称', minWidth: 130 },
  { field: 'palletName', title: '卡板名称', minWidth: 130 },
  timeColumn('passTime', '放行时间'),
  timeColumn(),
  { ...actionColumn, width: 100 },
];
const schema = [input('no', '编号'), dateRange('passTime', '放行时间')];
async function show(r: any) {
  detail.value = await getPass(r.id);
  open.value = true;
}
async function exportTable() {
  exportLoading.value = true;
  try {
    const params = await listPage.value?.getQueryParams();
    const firstPage = await getPassPage({
      ...params,
      pageNo: 1,
      pageSize: 100,
    });
    const rows = [...firstPage.list];
    const pageCount = Math.ceil(firstPage.total / 100);
    for (let pageNo = 2; pageNo <= pageCount; pageNo++) {
      const page = await getPassPage({ ...params, pageNo, pageSize: 100 });
      rows.push(...page.list);
    }
    exportRowsToExcel(
      `放行条管理-${new Date().toISOString().slice(0, 10)}.xls`,
      [
        { field: 'no', title: '编号' },
        { field: 'ownerName', title: '货主名称' },
        { field: 'factoryName', title: '工厂名称' },
        { field: 'palletName', title: '卡板名称' },
        { field: 'passTime', title: '放行时间' },
        { field: 'createTime', title: '创建时间' },
      ],
      rows,
    );
    message.success(`已导出 ${rows.length} 条数据`);
  } finally {
    exportLoading.value = false;
  }
}
</script>

<template>
  <div class="h-full">
    <ListPage
      ref="listPage"
      title="放行条管理"
      :columns="columns"
      :schema="schema"
      :query="getPassPage"
    >
      <template #toolbar>
        <a-button
          v-access:code="['pallet:pass:query']"
          :loading="exportLoading"
          @click="exportTable"
        >
          下载表格
        </a-button>
      </template>
      <template #actions="{ row }">
        <TableAction
          :actions="[
            {
              label: '详情',
              type: 'link',
              icon: ACTION_ICON.VIEW,
              auth: ['pallet:pass:query'],
              onClick: () => show(row),
            },
          ]"
        />
      </template>
    </ListPage>
    <a-modal v-model:open="open" title="放行条详情" width="820px">
      <div id="pallet-pass-print">
        <div class="pass-header">
          <div>
            <h2>卡板放行条</h2>
            <span>PALLET RELEASE PASS</span>
          </div>
          <div class="pass-no">编号：{{ empty(detail.no) }}</div>
        </div>
        <div class="overview-grid">
          <div class="overview-item">
            <span>货主</span><strong>{{ empty(detail.ownerName) }}</strong>
          </div>
          <div class="overview-item">
            <span>工厂</span><strong>{{ empty(detail.factoryName) }}</strong>
          </div>
          <div class="overview-item">
            <span>车牌号</span><strong>{{ empty(detail.licensePlate) }}</strong>
          </div>
          <div class="overview-item">
            <span>部门</span><strong>{{ departmentName(detail) }}</strong>
          </div>
          <div class="overview-item overview-wide">
            <span>放行时间</span><strong>{{ empty(detail.passTime) }}</strong>
          </div>
          <div class="overview-item overview-wide">
            <span>全部卡板</span><strong>{{ empty(detail.palletName) }}</strong>
          </div>
          <div class="overview-item overview-wide">
            <span>原车是否有货出仓</span
            ><strong>{{ goodsDisplay(detail) }}</strong>
          </div>
        </div>
        <h3 class="section-title">出入库明细</h3>
        <a-table
          size="small"
          bordered
          :pagination="false"
          :data-source="mergePassItems(detail)"
          :columns="[
            {
              title: '序号',
              key: 'index',
              width: 70,
              customRender: ({ index }: any) => index + 1,
            },
            {
              title: '卡板名称',
              dataIndex: 'palletName',
            },
            { title: '卡板编码', dataIndex: 'palletCode' },
            { title: '入仓数量', dataIndex: 'inboundQuantity', width: 120 },
            { title: '出仓数量', dataIndex: 'outboundQuantity', width: 120 },
          ]"
          :row-key="(record: any) => record.palletId || record.palletCode"
        />
        <div class="pass-signatures">
          <div>
            <span>经手人</span><strong>{{ empty(detail.handlerName) }}</strong>
          </div>
          <div class="signature-right">
            <span>司机签名</span><strong>&nbsp;</strong>
          </div>
        </div>
      </div>
      <template #footer>
        <a-button @click="open = false">关闭</a-button>
      </template>
    </a-modal>
  </div>
</template>

<style scoped>
.pass-header {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  margin-bottom: 12px;
  padding-bottom: 8px;
  border-bottom: 2px solid #1677ff;
}
.pass-header h2 {
  margin: 0;
  font-size: 26px;
  font-weight: 700;
  letter-spacing: 4px;
}
.pass-header span {
  color: #94a3b8;
  font-size: 11px;
  letter-spacing: 2px;
}
.pass-no {
  font-size: 14px;
  color: #374151;
}
.section-title {
  margin: 12px 0 6px;
  font-size: 16px;
  font-weight: 600;
}
.pass-signatures {
  display: flex;
  justify-content: space-between;
  margin-top: 14px;
}
.pass-signatures > div {
  display: flex;
  min-width: 220px;
  align-items: center;
  gap: 14px;
  border-bottom: 1px solid #9ca3af;
  padding: 8px 4px;
}
.pass-signatures span {
  color: #6b7280;
  font-size: 13px;
}
.pass-signatures strong {
  color: #111827;
  font-size: 15px;
  font-weight: 600;
}
.signature-right {
  justify-content: flex-end;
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
  line-height: 1.4;
}
.overview-wide {
  grid-column: 1 / -1;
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
:global(.dark) .pass-signatures span {
  color: #a1a1aa;
}
:global(.dark) .overview-item > strong,
:global(.dark) .pass-signatures strong,
:global(.dark) .pass-no {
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
  #pallet-pass-print,
  #pallet-pass-print * {
    visibility: visible;
  }
  #pallet-pass-print {
    position: fixed;
    inset: 0;
    padding: 0;
    background: white;
  }
}
</style>
