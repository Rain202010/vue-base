<script lang="ts" setup>
import type { VbenFormSchema } from '#/adapter/form';

import { reactive, ref } from 'vue';

import { Page } from '@vben/common-ui';

import { message } from 'ant-design-vue';
import { zipSync } from 'fflate';

import { ACTION_ICON, TableAction } from '#/adapter/vxe-table';
import {
  getFactorySimpleList,
  getOwnerSimpleList,
  getProductSimpleList,
  getStockPage,
  getStockRecordPage,
  inventoryCheckStock,
  offsetStock,
} from '#/api/pallet';
import { exportPalletDocumentExcel } from '#/utils/pallet-excel';
import { exportPalletDocumentPdf } from '#/utils/pallet-print';

import ListPage from '../components/list-page.vue';
import { bizTypeOptions, dateRange, timeColumn } from '../shared';

function safeExportFilename(value: string) {
  return value.replaceAll(/[\\/:*?"<>|]/g, '_');
}

async function exportOwnerDocuments(
  documents: Array<Parameters<typeof exportPalletDocumentPdf>[1]>,
  archiveName: string,
  downloadSinglePdf: boolean,
) {
  const firstDocument = documents[0];
  if (!firstDocument) return;
  if (downloadSinglePdf) {
    await exportPalletDocumentPdf('stock-record', firstDocument);
    return;
  }
  const files: Record<string, Uint8Array> = {};
  for (const document of documents) {
    const blob = await exportPalletDocumentPdf('stock-record', document, {
      download: false,
    });
    files[`${safeExportFilename(document.filename)}.pdf`] = new Uint8Array(
      await blob.arrayBuffer(),
    );
  }
  const zipBytes = zipSync(files);
  const zipBuffer = zipBytes.buffer.slice(
    zipBytes.byteOffset,
    zipBytes.byteOffset + zipBytes.byteLength,
  ) as ArrayBuffer;
  const archive = new Blob([zipBuffer], { type: 'application/zip' });
  const url = URL.createObjectURL(archive);
  const link = window.document.createElement('a');
  link.href = url;
  link.download = `${safeExportFilename(archiveName)}.zip`;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 0);
}

const props = withDefaults(defineProps<{ recordOnly?: boolean }>(), {
  recordOnly: false,
});
const recordOnly = props.recordOnly;
const tab = ref(recordOnly ? 'record' : 'summary');
const summaryListRef = ref();
const recordListRef = ref();
const exporting = ref(false);
const exportOpen = ref(false);
const exportExcelOpen = ref(false);
const exportRange = ref<string[]>([]);
const inventoryOpen = ref(false);
const inventorySaving = ref(false);
const inventoryForm = reactive({
  ownerId: 0,
  ownerName: '',
  factoryId: 0,
  factoryName: '',
  palletId: 0,
  palletName: '',
  currentQuantity: 0,
  quantity: undefined as number | undefined,
  reason: '',
});
const offsetOpen = ref(false);
const offsetSaving = ref(false);
const selectedSource = ref<any>();
const offsetForm = reactive({
  quantity: undefined as number | undefined,
  reason: '',
});

function createCommonSchema(): VbenFormSchema[] {
  return [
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
      fieldName: 'factoryId',
      label: '工厂',
      component: 'Select',
      dependencies: {
        triggerFields: ['ownerId'],
        disabled: (values) => !values.ownerId,
        componentProps: async (values) => ({
          allowClear: true,
          fieldNames: { label: 'name', value: 'id' },
          options: values.ownerId
            ? await getFactorySimpleList(values.ownerId)
            : [],
          placeholder: values.ownerId ? '请选择工厂' : '请先选择货主',
        }),
        trigger: (_values, actions) => {
          actions.setFieldValue('factoryId', undefined);
        },
      },
    },
    {
      fieldName: 'palletId',
      label: '卡板产品编号',
      component: 'ApiSelect',
      componentProps: {
        api: getProductSimpleList,
        labelField: 'name',
        valueField: 'id',
        allowClear: true,
        showSearch: true,
        optionFilterProp: 'label',
        placeholder: '请选择卡板产品',
      },
    },
  ];
}

// 两个页签使用独立表单实例，因此各自创建一份 schema。
const summarySchema = createCommonSchema();
const recordSchema: VbenFormSchema[] = [
  ...createCommonSchema(),
  {
    fieldName: 'bizType',
    label: '业务类型',
    component: 'Select',
    componentProps: { allowClear: true, options: bizTypeOptions },
  },
  dateRange('recordTime', '记录时间'),
];

const summaryColumns = [
  { field: 'ownerName', title: '货主名称', minWidth: 140 },
  { field: 'factoryName', title: '工厂名称', minWidth: 140 },
  { field: 'palletName', title: '卡板名称', minWidth: 140 },
  { field: 'quantity', title: '当前库存', minWidth: 110 },
  {
    field: 'actions',
    title: '操作',
    fixed: 'right' as const,
    width: 120,
    slots: { default: 'actions' },
  },
];
const recordColumns = [
  { type: 'expand', width: 54, slots: { content: 'expand_content' } },
  { field: 'bizNo', title: '业务单号', minWidth: 190 },
  { field: 'bizTypeName', title: '业务类型', minWidth: 150 },
  { field: 'ownerName', title: '货主名称', minWidth: 130 },
  { field: 'factoryName', title: '工厂名称', minWidth: 130 },
  { field: 'handlerName', title: '操作人', minWidth: 110 },
  { field: 'remark', title: '备注', minWidth: 180 },
  {
    field: 'sourceRecordId',
    title: '关联原单',
    minWidth: 110,
    formatter: ({ cellValue }: any) => cellValue || '—',
  },
  { field: 'itemCount', title: '明细项数', width: 100 },
  timeColumn('recordTime', '记录时间'),
];

function openInventory(row: any) {
  Object.assign(inventoryForm, {
    ownerId: row.ownerId,
    ownerName: row.ownerName,
    factoryId: row.factoryId,
    factoryName: row.factoryName,
    palletId: row.palletId,
    palletName: row.palletName,
    currentQuantity: row.quantity,
    quantity: undefined,
    reason: '',
  });
  inventoryOpen.value = true;
}

async function submitInventory() {
  if (!inventoryForm.quantity)
    return message.warning('盘点数量不能为 0 或留空');
  if (!inventoryForm.reason.trim()) return message.warning('请填写盘点原因');
  inventorySaving.value = true;
  try {
    await inventoryCheckStock({
      ownerId: inventoryForm.ownerId,
      factoryId: inventoryForm.factoryId,
      palletId: inventoryForm.palletId,
      quantity: inventoryForm.quantity,
      reason: inventoryForm.reason,
    });
    inventoryOpen.value = false;
    message.success('库存盘点已生效');
    summaryListRef.value?.query();
    recordListRef.value?.query();
  } finally {
    inventorySaving.value = false;
  }
}

function summaryActions(row: any): any[] {
  return [
    {
      label: '库存盘点',
      type: 'link',
      icon: ACTION_ICON.EDIT,
      auth: ['pallet:stock:inventory-check'],
      onClick: () => openInventory(row),
    },
  ];
}

function openOffset(record: any) {
  selectedSource.value = record;
  offsetForm.quantity = undefined;
  offsetForm.reason = '';
  offsetOpen.value = true;
}

async function submitOffset() {
  if (!selectedSource.value) return message.warning('请选择原入库或出库记录');
  if (!offsetForm.quantity) return message.warning('对冲数量不能为 0 或留空');
  if (!offsetForm.reason.trim()) return message.warning('请填写对冲原因');
  offsetSaving.value = true;
  try {
    await offsetStock({
      sourceRecordId: selectedSource.value.id,
      quantity: offsetForm.quantity,
      reason: offsetForm.reason,
    });
    offsetOpen.value = false;
    message.success('库存对冲已生效');
    summaryListRef.value?.query();
    recordListRef.value?.query();
  } finally {
    offsetSaving.value = false;
  }
}

async function getGroupedStockRecordPage(params: any) {
  const result = await getStockRecordPage(params);
  const groups = new Map<string, any>();
  for (const item of result.list || []) {
    const key = item.bizNo || `record-${item.id}`;
    const group = groups.get(key);
    if (group) {
      group.items.push(item);
      group.itemCount++;
      if (!group.bizTypes.includes(item.bizType)) {
        group.bizTypes.push(item.bizType);
        group.bizTypeName = group.bizTypes
          .map(
            (type: number) =>
              bizTypeOptions.find((option) => option.value === type)?.label ??
              item.bizTypeName,
          )
          .join(' / ');
      }
    } else {
      groups.set(key, {
        ...item,
        id: key,
        bizTypes: [item.bizType],
        bizTypeName:
          item.bizTypeName ??
          bizTypeOptions.find((option) => option.value === item.bizType)
            ?.label ??
          '未知类型',
        itemCount: 1,
        items: [item],
      });
    }
  }
  return { ...result, list: [...groups.values()] };
}

const detailColumns = [
  { title: '关联原单', dataIndex: 'sourceRecordId' },
  { title: '卡板编码', dataIndex: 'palletCode' },
  { title: '卡板名称', dataIndex: 'palletName' },
  { title: '变动前库存', dataIndex: 'beforeQuantity' },
  {
    title: '变动数量',
    dataIndex: 'quantity',
    customRender: ({ text }: any) => (text > 0 ? `+${text}` : String(text)),
  },
  { title: '变动后库存', dataIndex: 'totalQuantity' },
  {
    title: '操作',
    dataIndex: 'actions',
    key: 'actions',
    fixed: 'right' as const,
    width: 100,
  },
];

async function exportStocksByOwner() {
  exporting.value = true;
  try {
    const queryParams = await summaryListRef.value?.getQueryParams();
    const ownerId = queryParams?.ownerId;
    const stocks: any[] = [];
    const pageSize = 100;
    let pageNo = 1;
    for (;;) {
      const result = await getStockPage({
        pageNo,
        pageSize,
        ...(ownerId ? { ownerId } : {}),
      });
      stocks.push(...(result.list || []));
      if (
        !result.list?.length ||
        result.list.length < pageSize ||
        stocks.length >= Number(result.total || 0)
      )
        break;
      pageNo++;
    }
    if (stocks.length === 0) return message.warning('暂无库存数据可导出');

    const owners = new Map<string, any[]>();
    for (const stock of stocks) {
      const key = `${stock.ownerId ?? 'unknown'}-${stock.ownerName || '未命名货主'}`;
      const list = owners.get(key) || [];
      list.push(stock);
      owners.set(key, list);
    }
    const documents = [...owners.values()].map((list) => {
      const first = list[0];
      return {
        title: '库存汇总',
        filename: `库存汇总-${first.ownerName || '未命名货主'}`,
        meta: [
          { label: '货主', value: first.ownerName },
          { label: '库存记录数', value: list.length },
          {
            label: '当前库存合计',
            value: list.reduce(
              (total, item) => total + (Number(item.quantity) || 0),
              0,
            ),
          },
        ],
        columns: [
          { key: 'factoryName', label: '工厂' },
          { key: 'palletName', label: '卡板名称' },
          { key: 'quantity', label: '当前库存' },
        ],
        items: list,
      };
    });
    await exportOwnerDocuments(documents, '全部货主库存汇总', Boolean(ownerId));
    message.success(
      ownerId
        ? '已导出所选货主的库存 PDF'
        : `已按 ${owners.size} 个货主分别导出库存 PDF`,
    );
  } catch (error) {
    console.error('PDF 导出失败:', error);
    message.error('PDF 导出失败，请重试或使用 Excel 导出');
  } finally {
    exporting.value = false;
  }
}

async function exportStocksExcel() {
  exporting.value = true;
  try {
    const queryParams = await summaryListRef.value?.getQueryParams();
    const ownerId = queryParams?.ownerId;
    const stocks: any[] = [];
    const pageSize = 100;
    let pageNo = 1;
    for (;;) {
      const result = await getStockPage({
        pageNo,
        pageSize,
        ...(ownerId ? { ownerId } : {}),
      });
      stocks.push(...(result.list || []));
      if (
        !result.list?.length ||
        result.list.length < pageSize ||
        stocks.length >= Number(result.total || 0)
      )
        break;
      pageNo++;
    }
    if (stocks.length === 0) return message.warning('暂无库存数据可导出');

    const owners = new Map<string, any[]>();
    for (const stock of stocks) {
      const key = `${stock.ownerId ?? 'unknown'}-${stock.ownerName || '未命名货主'}`;
      const list = owners.get(key) || [];
      list.push(stock);
      owners.set(key, list);
    }
    const documents = [...owners.values()].map((list) => {
      const first = list[0];
      return {
        title: '库存汇总',
        filename: `库存汇总-${first.ownerName || '未命名货主'}`,
        meta: [
          { label: '货主', value: first.ownerName },
          { label: '库存记录数', value: list.length },
          {
            label: '当前库存合计',
            value: list.reduce(
              (total, item) => total + (Number(item.quantity) || 0),
              0,
            ),
          },
        ],
        columns: [
          { key: 'factoryName', label: '工厂' },
          { key: 'palletName', label: '卡板名称' },
          { key: 'quantity', label: '当前库存' },
        ],
        items: list,
      };
    });
    await exportPalletDocumentExcel(
      'stock-record',
      documents,
      '全部货主库存汇总',
      Boolean(ownerId),
    );
    message.success(
      ownerId
        ? '已导出所选货主的库存 Excel'
        : `已按 ${owners.size} 个货主分别导出库存 Excel`,
    );
  } catch (error) {
    console.error('Excel 导出失败:', error);
    message.error('Excel 导出失败，请重试');
  } finally {
    exporting.value = false;
  }
}

async function exportRecordsByOwner(format: 'pdf' | 'excel' = 'pdf') {
  if (exportRange.value.length !== 2) {
    return message.warning('请选择导出日期范围');
  }
  exporting.value = true;
  try {
    const queryParams = await recordListRef.value?.getQueryParams();
    const ownerId = queryParams?.ownerId;
    const records: any[] = [];
    const pageSize = 100;
    let pageNo = 1;
    const startTime = `${exportRange.value[0]} 00:00:00`;
    const endTime = `${exportRange.value[1]} 23:59:59`;
    for (;;) {
      const result = await getStockRecordPage({
        pageNo,
        pageSize,
        recordTime: [startTime, endTime],
        ...(ownerId ? { ownerId } : {}),
      });
      records.push(...(result.list || []));
      if (
        !result.list?.length ||
        result.list.length < pageSize ||
        records.length >= Number(result.total || 0)
      )
        break;
      pageNo++;
    }
    if (records.length === 0) return message.warning('暂无库存变动记录可导出');
    const stocks: any[] = [];
    let stockPageNo = 1;
    for (;;) {
      const result = await getStockPage({
        pageNo: stockPageNo,
        pageSize,
        ...(ownerId ? { ownerId } : {}),
      });
      stocks.push(...(result.list || []));
      if (
        !result.list?.length ||
        result.list.length < pageSize ||
        stocks.length >= Number(result.total || 0)
      )
        break;
      stockPageNo++;
    }
    const stocksByOwner = new Map<string, any[]>();
    for (const stock of stocks) {
      if (Number(stock.quantity) === 0) continue;
      const key = `${stock.ownerId ?? 'unknown'}-${stock.ownerName || '未命名货主'}`;
      const list = stocksByOwner.get(key) || [];
      list.push(stock);
      stocksByOwner.set(key, list);
    }
    const owners = new Map<string, any[]>();
    for (const record of records) {
      const key = `${record.ownerId ?? 'unknown'}-${record.ownerName || '未命名货主'}`;
      const list = owners.get(key) || [];
      list.push({
        ...record,
        quantityText:
          record.quantity > 0 ? `+${record.quantity}` : String(record.quantity),
      });
      owners.set(key, list);
    }
    const documents = [...owners.entries()].map(([ownerKey, list]) => {
      const first = list[0];
      const ownerStocks = stocksByOwner.get(ownerKey) || [];
      const stockTotal = ownerStocks.reduce(
        (total, item) => total + (Number(item.quantity) || 0),
        0,
      );
      const dailySummary = new Map<
        string,
        { date: string; palletName: string; stockIn: number; stockOut: number }
      >();
      for (const record of list) {
        const date = String(record.recordTime || '').slice(0, 10) || '未知日期';
        const palletName = record.palletName || '未命名卡板';
        const key = `${date}-${palletName}`;
        const summary = dailySummary.get(key) || {
          date,
          palletName,
          stockIn: 0,
          stockOut: 0,
        };
        const quantity = Number(record.quantity) || 0;
        if (quantity > 0) summary.stockIn += quantity;
        if (quantity < 0) summary.stockOut += Math.abs(quantity);
        dailySummary.set(key, summary);
      }
      const dailyList = [...dailySummary.values()];
      const totalStockIn = dailyList.reduce(
        (total, item) => total + item.stockIn,
        0,
      );
      const totalStockOut = dailyList.reduce(
        (total, item) => total + item.stockOut,
        0,
      );
      return {
        additionalTables: [
          {
            title: '每日出入库汇总',
            columns: [
              { key: 'date', label: '日期' },
              { key: 'palletName', label: '卡板类型' },
              { key: 'stockIn', label: '入库数量' },
              { key: 'stockOut', label: '出库数量' },
            ],
            items: dailyList,
          },
          {
            title: '当前导出文件出入库汇总',
            columns: [
              { key: 'label', label: '项目' },
              { key: 'value', label: '数值' },
            ],
            items: [
              { label: '总计入库', value: totalStockIn },
              { label: '总计出库', value: totalStockOut },
              { label: '净变动', value: totalStockIn - totalStockOut },
              { label: '变动笔数', value: list.length },
            ],
          },
          {
            title: `当前全部产品剩余库存（合计：${stockTotal}）`,
            columns: [
              { key: 'factoryName', label: '工厂' },
              { key: 'palletName', label: '卡板名称' },
              { key: 'quantity', label: '剩余库存' },
            ],
            items: ownerStocks,
          },
        ],
        filename: `库存变动明细-${first.ownerName || '未命名货主'}`,
        meta: [
          { label: '货主', value: first.ownerName },
          { label: '导出记录数', value: list.length },
          {
            label: '日期范围',
            value: `${exportRange.value[0]} 至 ${exportRange.value[1]}`,
          },
          { label: '说明', value: '按货主和日期范围汇总导出' },
        ],
        columns: [
          { key: 'bizNo', label: '业务单号' },
          { key: 'bizTypeName', label: '业务类型' },
          { key: 'sourceRecordId', label: '关联原单' },
          { key: 'factoryName', label: '工厂' },
          { key: 'palletName', label: '卡板名称' },
          { key: 'beforeQuantity', label: '变动前库存' },
          { key: 'quantityText', label: '变动数量' },
          { key: 'totalQuantity', label: '变动后库存' },
          { key: 'handlerName', label: '操作人' },
          { key: 'recordTime', label: '时间' },
        ],
        items: list,
      };
    });
    const archiveName = `全部货主库存变动明细-${exportRange.value[0]}至${exportRange.value[1]}`;
    if (format === 'pdf') {
      await exportOwnerDocuments(documents, archiveName, Boolean(ownerId));
      exportOpen.value = false;
    } else {
      await exportPalletDocumentExcel(
        'stock-record',
        documents,
        archiveName,
        Boolean(ownerId),
      );
      exportExcelOpen.value = false;
    }
    message.success(
      ownerId
        ? `已导出所选货主的 ${format === 'pdf' ? 'PDF' : 'Excel'}`
        : `已按 ${owners.size} 个货主分别导出 ${format === 'pdf' ? 'PDF' : 'Excel'}`,
    );
  } catch (error) {
    console.error(`${format === 'pdf' ? 'PDF' : 'Excel'} 导出失败:`, error);
    message.error(`${format === 'pdf' ? 'PDF' : 'Excel'} 导出失败，请重试`);
  } finally {
    exporting.value = false;
  }
}

async function exportRecordsExcel() {
  return exportRecordsByOwner('excel');
}
</script>

<template>
  <Page auto-content-height>
    <a-tabs v-model:active-key="tab" class="h-full">
      <a-tab-pane v-if="!recordOnly" key="summary" tab="库存汇总">
        <ListPage
          ref="summaryListRef"
          title="库存汇总"
          :columns="summaryColumns"
          :schema="summarySchema"
          :query="getStockPage"
        >
          <template #toolbar>
            <a-button
              v-access:code="['pallet:stock:query']"
              :loading="exporting"
              @click="exportStocksByOwner"
            >
              按货主导出PDF
            </a-button>
            <a-button
              v-access:code="['pallet:stock:query']"
              :loading="exporting"
              @click="exportStocksExcel"
            >
              按货主导出Excel
            </a-button>
          </template>
          <template #actions="{ row }">
            <TableAction :actions="summaryActions(row)" />
          </template>
        </ListPage>
      </a-tab-pane>
      <a-tab-pane v-if="recordOnly" key="record" tab="变动明细">
        <ListPage
          ref="recordListRef"
          title="变动明细"
          :columns="recordColumns"
          :schema="recordSchema"
          :query="getGroupedStockRecordPage"
        >
          <template #toolbar>
            <a-button
              v-access:code="['pallet:stock:query']"
              :loading="exporting"
              @click="exportOpen = true"
            >
              按货主导出PDF
            </a-button>
            <a-button
              v-access:code="['pallet:stock:query']"
              :loading="exporting"
              @click="exportExcelOpen = true"
            >
              按货主导出Excel
            </a-button>
          </template>
          <template #expand_content="{ row }">
            <a-table
              class="m-3"
              size="small"
              bordered
              :pagination="false"
              :columns="detailColumns"
              :data-source="row.items"
              :row-class-name="
                (record: any) =>
                  record.quantity < 0 || record.totalQuantity < 0
                    ? 'stock-warning-row'
                    : ''
              "
              :row-key="(record: any) => record.id"
            >
              <template #bodyCell="{ column, record }">
                <template v-if="column.key === 'actions'">
                  <a-button
                    v-if="[10, 20].includes(record.bizType)"
                    v-access:code="['pallet:stock:offset']"
                    type="link"
                    size="small"
                    @click="openOffset(record)"
                  >
                    库存对冲
                  </a-button>
                </template>
              </template>
            </a-table>
          </template>
        </ListPage>
      </a-tab-pane>
    </a-tabs>
    <a-modal
      v-model:open="exportOpen"
      title="按货主导出 PDF"
      ok-text="开始导出"
      cancel-text="取消"
      :confirm-loading="exporting"
      @ok="() => exportRecordsByOwner('pdf')"
    >
      <a-form layout="vertical">
        <a-form-item label="导出日期范围" required>
          <a-range-picker
            v-model:value="exportRange"
            class="w-full"
            value-format="YYYY-MM-DD"
          />
        </a-form-item>
        <div class="text-gray-500">
          已选择货主时只导出该货主；未选择时按全部货主分别生成 PDF。
        </div>
      </a-form>
    </a-modal>
    <a-modal
      v-model:open="exportExcelOpen"
      title="按货主导出 Excel"
      ok-text="开始导出"
      cancel-text="取消"
      :confirm-loading="exporting"
      @ok="exportRecordsExcel"
    >
      <a-form layout="vertical">
        <a-form-item label="导出日期范围" required>
          <a-range-picker
            v-model:value="exportRange"
            class="w-full"
            value-format="YYYY-MM-DD"
          />
        </a-form-item>
        <div class="text-gray-500">
          已选择货主时只导出该货主；未选择时按全部货主分别导出到 Excel 的不同 Sheet。
        </div>
      </a-form>
    </a-modal>
    <a-modal
      v-model:open="inventoryOpen"
      title="库存盘点"
      :confirm-loading="inventorySaving"
      ok-text="确认并立即生效"
      @ok="submitInventory"
    >
      <a-descriptions class="mb-4" bordered size="small" :column="1">
        <a-descriptions-item label="货主 / 工厂">
          {{ inventoryForm.ownerName }} / {{ inventoryForm.factoryName }}
        </a-descriptions-item>
        <a-descriptions-item label="卡板">
          {{ inventoryForm.palletName }}
        </a-descriptions-item>
        <a-descriptions-item label="当前库存">
          <span :class="{ 'text-red-500': inventoryForm.currentQuantity < 0 }">
            {{ inventoryForm.currentQuantity }}
          </span>
        </a-descriptions-item>
      </a-descriptions>
      <a-form layout="vertical">
        <a-form-item label="盘点调整数量" required>
          <a-input-number
            v-model:value="inventoryForm.quantity"
            class="w-full"
            :precision="0"
            placeholder="正数增加库存，负数减少库存"
          />
          <div v-if="inventoryForm.quantity" class="mt-1 text-xs text-gray-500">
            调整后库存：
            <span
              :class="{
                'text-red-500':
                  inventoryForm.currentQuantity + inventoryForm.quantity < 0,
              }"
            >
              {{ inventoryForm.currentQuantity + inventoryForm.quantity }}
            </span>
          </div>
        </a-form-item>
        <a-form-item label="盘点原因" required>
          <a-textarea
            v-model:value="inventoryForm.reason"
            :maxlength="500"
            show-count
            :rows="4"
            placeholder="请填写盘点差异原因"
          />
        </a-form-item>
      </a-form>
    </a-modal>
    <a-modal
      v-model:open="offsetOpen"
      title="库存对冲"
      width="1100px"
      :confirm-loading="offsetSaving"
      ok-text="确认对冲并立即生效"
      @ok="submitOffset"
    >
      <a-alert
        class="mb-4"
        type="info"
        show-icon
        message="本次对冲将关联当前选中的原始入库或出库记录。"
      />
      <a-descriptions
        v-if="selectedSource"
        class="mb-4"
        bordered
        size="small"
        :column="3"
      >
        <a-descriptions-item label="已选原单">
          {{ selectedSource.bizNo }}
        </a-descriptions-item>
        <a-descriptions-item label="货主 / 工厂">
          {{ selectedSource.ownerName }} / {{ selectedSource.factoryName }}
        </a-descriptions-item>
        <a-descriptions-item label="卡板">
          {{ selectedSource.palletName }}
        </a-descriptions-item>
      </a-descriptions>
      <a-form layout="vertical">
        <a-form-item label="对冲数量" required>
          <a-input-number
            v-model:value="offsetForm.quantity"
            class="w-full"
            :precision="0"
            placeholder="正数增加库存，负数减少库存"
          />
        </a-form-item>
        <a-form-item label="对冲原因" required>
          <a-textarea
            v-model:value="offsetForm.reason"
            :maxlength="500"
            show-count
            :rows="3"
            placeholder="请填写原单数量差异或数据纠正原因"
          />
        </a-form-item>
      </a-form>
    </a-modal>
  </Page>
</template>

<style scoped>
:deep(.stock-warning-row td) {
  color: #cf1322;
  background: #fff2f0;
}
</style>
