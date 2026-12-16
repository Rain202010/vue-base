import type { VbenFormSchema } from '#/adapter/form';

export const statusOptions = [
  { label: '开启', value: 0, color: 'green' },
  { label: '关闭', value: 1, color: 'red' },
];
export const auditOptions = [
  { label: '待审核', value: 10, color: 'orange' },
  { label: '已生效', value: 20, color: 'green' },
  { label: '已驳回', value: 30, color: 'red' },
  { label: '已撤回', value: 40, color: 'default' },
];
export const completedOptions = [
  { label: '未完成', value: 0, color: 'orange' },
  { label: '已完成', value: 1, color: 'green' },
];
export const orderTypeOptions = [
  { label: '送板入仓', value: 1, color: 'blue' },
  { label: '带板出仓', value: 2, color: 'cyan' },
  { label: '送板入仓带板出仓', value: 3, color: 'purple' },
  { label: '仅放行', value: 4, color: 'default' },
];
export const bizTypeOptions = [
  { label: '入库', value: 10, color: 'green' },
  { label: '入库作废', value: 11, color: 'orange' },
  { label: '出库', value: 20, color: 'red' },
  { label: '出库作废', value: 21, color: 'blue' },
  { label: '库存对冲增加', value: 30, color: 'blue' },
  { label: '库存对冲减少', value: 31, color: 'orange' },
  { label: '库存盘点增加', value: 32, color: 'cyan' },
  { label: '库存盘点减少', value: 33, color: 'purple' },
];
export const tagColumn = (
  field: string,
  title: string,
  options: any[],
  width = 100,
) => ({
  field,
  title,
  minWidth: width,
  // 卡板模块的标签文案以当前前端枚举为准，避免接口返回的旧 statusName
  // 覆盖枚举值对应的正确文案。
  cellRender: {
    name: 'CellTag',
    props: { options, preferOptionLabel: true },
  },
});
export const timeColumn = (field = 'createTime', title = '创建时间') => ({
  field,
  title,
  minWidth: 170,
  formatter: 'formatDateTime',
});
export const actionColumn = {
  field: 'actions',
  title: '操作',
  fixed: 'right' as const,
  width: 160,
  slots: { default: 'actions' },
};
export const dateRange = (
  fieldName: string,
  label: string,
): VbenFormSchema => ({
  fieldName,
  label,
  component: 'RangePicker',
  componentProps: { valueFormat: 'YYYY-MM-DD' },
});
export const input = (fieldName: string, label: string): VbenFormSchema => ({
  fieldName,
  label,
  component: 'Input',
  componentProps: { allowClear: true },
});
