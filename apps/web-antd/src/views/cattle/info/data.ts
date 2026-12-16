import type { VbenFormSchema } from '#/adapter/form';
import type { VxeTableGridOptions } from '#/adapter/vxe-table';

import { getCattlePenList } from '#/api/cattle/pen';

export function useFormSchema(): VbenFormSchema[] {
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
      fieldName: 'earTag',
      label: '耳标号',
      component: 'Input',
      rules: 'required',
      componentProps: {
        placeholder: '请输入耳标号',
        allowClear: true,
      },
    },
    {
      fieldName: 'penId',
      label: '圈号',
      component: 'ApiSelect',
      rules: 'required',
      componentProps: {
        api: getCattlePenList,
        labelField: 'penCode',
        valueField: 'id',
        placeholder: '请选择圈号',
        allowClear: true,
      },
    },
    {
      fieldName: 'arrivalDate',
      label: '到场日期',
      component: 'DatePicker',
      rules: 'required',
      componentProps: {
        format: 'YYYY-MM-DD',
        valueFormat: 'YYYY-MM-DD',
        placeholder: '请选择到场日期',
        allowClear: true,
      },
    },
    {
      fieldName: 'arrivalWeight',
      label: '到场重量(斤)',
      component: 'InputNumber',
      rules: 'required',
      componentProps: {
        placeholder: '请输入到场重量',
        min: 0,
        style: { width: '100%' },
      },
    },
    {
      fieldName: 'arrivalPrice',
      label: '到场价格(元)',
      component: 'InputNumber',
      rules: 'required',
      componentProps: {
        placeholder: '请输入到场价格',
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

export function useGridFormSchema(): VbenFormSchema[] {
  return [
    {
      fieldName: 'earTag',
      label: '耳标号',
      component: 'Input',
      componentProps: {
        placeholder: '请输入耳标号',
        allowClear: true,
      },
    },
    {
      fieldName: 'penId',
      label: '圈号',
      component: 'ApiSelect',
      componentProps: {
        api: getCattlePenList,
        labelField: 'penCode',
        valueField: 'id',
        placeholder: '请选择圈号',
        allowClear: true,
      },
    },
    {
      fieldName: 'status',
      label: '状态',
      component: 'Select',
      componentProps: {
        options: [
          { label: '在栏', value: 0 },
          { label: '已出售', value: 1 },
          { label: '死亡', value: 2 },
        ],
        placeholder: '请选择状态',
        allowClear: true,
      },
    },
  ];
}

export function useGridColumns(): VxeTableGridOptions['columns'] {
  return [
    {
      field: 'earTag',
      title: '耳标号',
      fixed: 'left',
      minWidth: 100,
      slots: { default: 'earTag' },
    },
    {
      field: 'penCode',
      title: '圈号',
      minWidth: 80,
    },
    {
      field: 'arrivalDate',
      title: '到场日期',
      minWidth: 110,
    },
    {
      field: 'daysInFarm',
      title: '在场天数',
      minWidth: 90,
    },
    {
      field: 'arrivalWeight',
      title: '到场重量(斤)',
      minWidth: 110,
    },
    {
      field: 'estimatedWeight',
      title: '预估重量(斤)',
      minWidth: 110,
    },
    {
      field: 'estimatedUnitPrice',
      title: '预估单价(元/斤)',
      minWidth: 120,
    },
    {
      field: 'estimatedValue',
      title: '预估价值(元)',
      minWidth: 110,
    },
    {
      field: 'totalCost',
      title: '成本合计(元)',
      minWidth: 110,
    },
    {
      field: 'estimatedProfit',
      title: '预估收益(元)',
      minWidth: 110,
    },
    {
      field: 'status',
      title: '状态',
      minWidth: 80,
      cellRender: {
        name: 'CellTag',
        props: {
          options: [
            { label: '在栏', value: 0, color: 'green' },
            { label: '已出售', value: 1, color: 'blue' },
            { label: '死亡', value: 2, color: 'red' },
          ],
        },
      },
    },
    {
      field: 'actions',
      title: '操作',
      fixed: 'right',
      minWidth: 200,
      slots: { default: 'actions' },
    },
  ];
}
