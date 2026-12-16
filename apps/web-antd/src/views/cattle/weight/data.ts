import type { VbenFormSchema } from '#/adapter/form';
import type { VxeTableGridOptions } from '#/adapter/vxe-table';

import { getCattleInfoPage } from '#/api/cattle/info';

export function useFormSchema(): VbenFormSchema[] {
  return [
    {
      fieldName: 'cattleId',
      label: '牛只',
      component: 'ApiSelect',
      rules: 'required',
      componentProps: {
        api: async () => {
          const res = await getCattleInfoPage({ pageNo: 1, pageSize: 9999, status: 0 });
          return (res.list || []).map((item: any) => ({
            label: `${item.earTag} (${item.penCode})`,
            value: item.id,
          }));
        },
        placeholder: '请选择牛只',
        allowClear: true,
        showSearch: true,
        filterOption: 'input',
      },
    },
    {
      fieldName: 'weighDate',
      label: '称重日期',
      component: 'DatePicker',
      rules: 'required',
      componentProps: {
        format: 'YYYY-MM-DD',
        valueFormat: 'YYYY-MM-DD',
        placeholder: '请选择称重日期',
        allowClear: true,
      },
    },
    {
      fieldName: 'weight',
      label: '称重重量(斤)',
      component: 'InputNumber',
      rules: 'required',
      componentProps: {
        placeholder: '请输入称重重量',
        min: 0,
        style: { width: '100%' },
      },
    },
    {
      fieldName: 'remark',
      label: '备注',
      component: 'Textarea',
      componentProps: {
        placeholder: '请输入备注',
        allowClear: true,
      },
    },
  ];
}

export function useGridColumns(): VxeTableGridOptions['columns'] {
  return [
    {
      field: 'cattleId',
      title: '牛只ID',
      minWidth: 80,
    },
    {
      field: 'weighDate',
      title: '称重日期',
      minWidth: 110,
    },
    {
      field: 'weight',
      title: '称重重量(斤)',
      minWidth: 120,
    },
    {
      field: 'remark',
      title: '备注',
      minWidth: 150,
    },
    {
      field: 'actions',
      title: '操作',
      fixed: 'right',
      minWidth: 100,
      slots: { default: 'actions' },
    },
  ];
}