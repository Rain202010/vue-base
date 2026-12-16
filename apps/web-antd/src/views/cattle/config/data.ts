import type { VbenFormSchema } from '#/adapter/form';
import type { VxeTableGridOptions } from '#/adapter/vxe-table';

export function usePriceFormSchema(): VbenFormSchema[] {
  return [
    {
      fieldName: 'id',
      component: 'Input',
      dependencies: {
        triggerFields: [''],
        show: () => false,
      },
    },
    {
      fieldName: 'weightMin',
      label: '重量下限(斤)',
      component: 'InputNumber',
      rules: 'required',
      componentProps: {
        placeholder: '请输入重量下限',
        min: 0,
        style: { width: '100%' },
      },
    },
    {
      fieldName: 'weightMax',
      label: '重量上限(斤)',
      component: 'InputNumber',
      componentProps: {
        placeholder: '不填表示无上限',
        min: 0,
        style: { width: '100%' },
      },
    },
    {
      fieldName: 'unitPrice',
      label: '单价(元/斤)',
      component: 'InputNumber',
      rules: 'required',
      componentProps: {
        placeholder: '请输入单价',
        min: 0,
        style: { width: '100%' },
      },
    },
    {
      fieldName: 'sort',
      label: '排序',
      component: 'InputNumber',
      componentProps: {
        placeholder: '请输入排序',
        min: 0,
        style: { width: '100%' },
      },
    },
  ];
}

export function useGlobalFormSchema(): VbenFormSchema[] {
  return [
    {
      fieldName: 'id',
      component: 'Input',
      dependencies: {
        triggerFields: [''],
        show: () => false,
      },
    },
    {
      fieldName: 'configKey',
      label: '配置键',
      component: 'Input',
      componentProps: {
        disabled: true,
      },
    },
    {
      fieldName: 'configValue',
      label: '配置值',
      component: 'Input',
      rules: 'required',
      componentProps: {
        placeholder: '请输入配置值',
        allowClear: true,
      },
    },
    {
      fieldName: 'remark',
      label: '说明',
      component: 'Textarea',
      componentProps: {
        placeholder: '请输入说明',
        allowClear: true,
      },
    },
  ];
}

export function usePriceGridColumns(): VxeTableGridOptions['columns'] {
  return [
    {
      field: 'weightMin',
      title: '重量下限(斤)',
      minWidth: 110,
    },
    {
      field: 'weightMax',
      title: '重量上限(斤)',
      minWidth: 110,
    },
    {
      field: 'unitPrice',
      title: '单价(元/斤)',
      minWidth: 110,
    },
    {
      field: 'sort',
      title: '排序',
      minWidth: 80,
    },
    {
      field: 'actions',
      title: '操作',
      fixed: 'right',
      minWidth: 160,
      slots: { default: 'actions' },
    },
  ];
}

export function useGlobalGridColumns(): VxeTableGridOptions['columns'] {
  return [
    {
      field: 'configKey',
      title: '配置键',
      minWidth: 180,
    },
    {
      field: 'configValue',
      title: '配置值',
      minWidth: 120,
    },
    {
      field: 'remark',
      title: '说明',
      minWidth: 200,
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