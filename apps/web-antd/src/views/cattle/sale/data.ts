import type { VbenFormSchema } from '#/adapter/form';
import type { VxeTableGridOptions } from '#/adapter/vxe-table';

import { getCattleInfoPage } from '#/api/cattle/info';
import { getCattlePenList } from '#/api/cattle/pen';
import { getRangePickerDefaultProps } from '#/utils';

export function useSaleFormSchema(): VbenFormSchema[] {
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
      fieldName: 'saleDate',
      label: '出售日期',
      component: 'DatePicker',
      rules: 'required',
      componentProps: {
        format: 'YYYY-MM-DD',
        valueFormat: 'YYYY-MM-DD',
        placeholder: '请选择出售日期',
        allowClear: true,
      },
    },
    {
      fieldName: 'saleWeight',
      label: '出售重量(斤)',
      component: 'InputNumber',
      rules: 'required',
      componentProps: {
        placeholder: '请输入出售重量',
        min: 0,
        style: { width: '100%' },
      },
    },
    {
      fieldName: 'saleUnitPrice',
      label: '出售单价(元/斤)',
      component: 'InputNumber',
      rules: 'required',
      componentProps: {
        placeholder: '请输入出售单价',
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

export function useSaleGridFormSchema(): VbenFormSchema[] {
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
      fieldName: 'dateRange',
      label: '出售日期',
      component: 'RangePicker',
      componentProps: {
        ...getRangePickerDefaultProps(),
        placeholder: ['开始日期', '结束日期'],
        allowClear: true,
      },
    },
  ];
}

export function useSaleGridColumns(): VxeTableGridOptions['columns'] {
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
      field: 'arrivalWeight',
      title: '到场重量(斤)',
      minWidth: 110,
    },
    {
      field: 'saleDate',
      title: '出售日期',
      minWidth: 110,
    },
    {
      field: 'saleWeight',
      title: '出售重量(斤)',
      minWidth: 110,
    },
    {
      field: 'saleUnitPrice',
      title: '出售单价(元/斤)',
      minWidth: 120,
    },
    {
      field: 'saleTotalPrice',
      title: '售出价值(元)',
      minWidth: 110,
    },
    {
      field: 'totalCost',
      title: '成本合计(元)',
      minWidth: 110,
    },
    {
      field: 'profit',
      title: '收益(元)',
      minWidth: 100,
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
