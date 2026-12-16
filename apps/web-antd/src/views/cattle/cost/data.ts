import type { VbenFormSchema } from '#/adapter/form';
import type { VxeTableGridOptions } from '#/adapter/vxe-table';

import { getCattlePenList } from '#/api/cattle/pen';
import { getRangePickerDefaultProps } from '#/utils';

export function useFeedFormSchema(): VbenFormSchema[] {
  return [
    {
      fieldName: 'costDate',
      label: '费用日期',
      component: 'DatePicker',
      rules: 'required',
      componentProps: {
        format: 'YYYY-MM-DD',
        valueFormat: 'YYYY-MM-DD',
        placeholder: '请选择费用日期',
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
      fieldName: 'totalAmount',
      label: '饲料总费用(元)',
      component: 'InputNumber',
      rules: 'required',
      componentProps: {
        placeholder: '请输入饲料总费用',
        min: 0,
        style: { width: '100%' },
      },
    },
  ];
}

export function useMedicineFormSchema(): VbenFormSchema[] {
  return [
    {
      fieldName: 'costDate',
      label: '费用日期',
      component: 'DatePicker',
      rules: 'required',
      componentProps: {
        format: 'YYYY-MM-DD',
        valueFormat: 'YYYY-MM-DD',
        placeholder: '请选择费用日期',
        allowClear: true,
      },
    },
    {
      fieldName: 'totalAmount',
      label: '药品总费用(元)',
      component: 'InputNumber',
      rules: 'required',
      componentProps: {
        placeholder: '请输入药品总费用',
        min: 0,
        style: { width: '100%' },
      },
    },
  ];
}

export function useOtherFormSchema(): VbenFormSchema[] {
  return [
    {
      fieldName: 'costDate',
      label: '费用日期',
      component: 'DatePicker',
      rules: 'required',
      componentProps: {
        format: 'YYYY-MM-DD',
        valueFormat: 'YYYY-MM-DD',
        placeholder: '请选择费用日期',
        allowClear: true,
      },
    },
    {
      fieldName: 'costType',
      label: '费用类型',
      component: 'Select',
      rules: 'required',
      componentProps: {
        options: [
          { label: '人工', value: 1 },
          { label: '折旧摊销', value: 2 },
          { label: '其他', value: 3 },
        ],
        placeholder: '请选择费用类型',
        allowClear: true,
      },
    },
    {
      fieldName: 'totalAmount',
      label: '总费用(元)',
      component: 'InputNumber',
      rules: 'required',
      componentProps: {
        placeholder: '请输入总费用',
        min: 0,
        style: { width: '100%' },
      },
    },
  ];
}

export function useFeedGridFormSchema(): VbenFormSchema[] {
  return [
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
      fieldName: 'dateRange',
      label: '日期范围',
      component: 'RangePicker',
      componentProps: {
        ...getRangePickerDefaultProps(),
        placeholder: ['开始日期', '结束日期'],
        allowClear: true,
      },
    },
  ];
}

export function useCostGridFormSchema(): VbenFormSchema[] {
  return [
    {
      fieldName: 'dateRange',
      label: '日期范围',
      component: 'RangePicker',
      componentProps: {
        ...getRangePickerDefaultProps(),
        placeholder: ['开始日期', '结束日期'],
        allowClear: true,
      },
    },
  ];
}

export function useFeedGridColumns(): VxeTableGridOptions['columns'] {
  return [
    {
      field: 'costDate',
      title: '费用日期',
      minWidth: 110,
    },
    {
      field: 'penId',
      title: '圈号ID',
      minWidth: 80,
    },
    {
      field: 'totalAmount',
      title: '饲料总费用(元)',
      minWidth: 130,
    },
    {
      field: 'headCount',
      title: '当日头数',
      minWidth: 90,
    },
    {
      field: 'perHeadAmount',
      title: '每头均摊(元)',
      minWidth: 120,
    },
  ];
}

export function useMedicineGridColumns(): VxeTableGridOptions['columns'] {
  return [
    {
      field: 'costDate',
      title: '费用日期',
      minWidth: 110,
    },
    {
      field: 'totalAmount',
      title: '药品总费用(元)',
      minWidth: 130,
    },
    {
      field: 'totalHeadCount',
      title: '全场总头数',
      minWidth: 110,
    },
    {
      field: 'perHeadAmount',
      title: '每头均摊(元)',
      minWidth: 120,
    },
  ];
}

export function useOtherGridColumns(): VxeTableGridOptions['columns'] {
  return [
    {
      field: 'costDate',
      title: '费用日期',
      minWidth: 110,
    },
    {
      field: 'costType',
      title: '费用类型',
      minWidth: 100,
      cellRender: {
        name: 'CellTag',
        props: {
          options: [
            { label: '人工', value: 1, color: 'blue' },
            { label: '折旧摊销', value: 2, color: 'orange' },
            { label: '其他', value: 3, color: 'purple' },
          ],
        },
      },
    },
    {
      field: 'totalAmount',
      title: '总费用(元)',
      minWidth: 120,
    },
    {
      field: 'totalHeadCount',
      title: '全场总头数',
      minWidth: 110,
    },
    {
      field: 'perHeadAmount',
      title: '每头均摊(元)',
      minWidth: 120,
    },
  ];
}
