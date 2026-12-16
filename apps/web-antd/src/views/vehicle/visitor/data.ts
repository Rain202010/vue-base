import type { VbenFormSchema } from '#/adapter/form';
import type { VxeTableGridOptions } from '#/adapter/vxe-table';

import { getRangePickerDefaultProps } from '#/utils';

/** 列表的搜索表单 */
export function useGridFormSchema(): VbenFormSchema[] {
  return [
    {
      fieldName: 'name',
      label: '姓名',
      component: 'Input',
      componentProps: {
        placeholder: '请输入姓名',
        allowClear: true,
      },
    },
    {
      fieldName: 'phone',
      label: '手机号',
      component: 'Input',
      componentProps: {
        placeholder: '请输入手机号',
        allowClear: true,
      },
    },
    {
      fieldName: 'idCard',
      label: '身份证号',
      component: 'Input',
      componentProps: {
        placeholder: '请输入身份证号',
        allowClear: true,
      },
    },
    {
      fieldName: 'source',
      label: '预约来源',
      component: 'Select',
      componentProps: {
        options: [
          { label: '扫码预约', value: 0 },
          { label: '刷身份证', value: 1 },
        ],
        placeholder: '请选择预约来源',
        allowClear: true,
      },
    },
    {
      fieldName: 'createTime',
      label: '创建时间',
      component: 'RangePicker',
      componentProps: {
        ...getRangePickerDefaultProps(),
        allowClear: true,
      },
    },
    {
      fieldName: 'visitCompany',
      label: '来访单位',
      component: 'Input',
      componentProps: {
        placeholder: '请输入来访单位',
        allowClear: true,
      },
    },
  ];
}

/** 刷身份证表单 */
export function useScanIdCardFormSchema(): VbenFormSchema[] {
  return [
    {
      fieldName: 'name',
      label: '姓名',
      component: 'Input',
      componentProps: {
        placeholder: '请输入姓名',
      },
      rules: 'required',
    },
    {
      fieldName: 'idCard',
      label: '身份证号',
      component: 'Input',
      componentProps: {
        placeholder: '请输入身份证号',
      },
      rules: 'required',
    },
    {
      fieldName: 'phone',
      label: '手机号',
      component: 'Input',
      componentProps: {
        placeholder: '请输入手机号',
      },
      rules: 'required',
    },
    {
      fieldName: 'reason',
      label: '来访事由',
      component: 'Textarea',
      componentProps: {
        placeholder: '请输入来访事由（可后续补充）',
        rows: 2,
      },
    },
    {
      fieldName: 'visitCompany',
      label: '来访单位',
      component: 'Input',
      componentProps: {
        placeholder: '请输入来访单位（选填，最多200字）',
        maxlength: 200,
        showCount: true,
      },
    },
  ];
}

/** 列表的字段 */
export function useGridColumns(): VxeTableGridOptions['columns'] {
  return [
    {
      field: 'bridgeRequestId',
      title: '预约编号',
      minWidth: 100,
      formatter: ({ cellValue }) => (cellValue ?? '-') as string,
    },
    {
      field: 'name',
      title: '姓名',
      minWidth: 100,
    },
    {
      field: 'idCard',
      title: '身份证号',
      minWidth: 180,
      formatter: ({ cellValue }) => (cellValue ?? '-') as string,
    },
    {
      field: 'phone',
      title: '手机号',
      minWidth: 130,
      formatter: ({ cellValue }) => (cellValue ?? '-') as string,
    },
    {
      field: 'visitDeptName',
      title: '拜访部门',
      minWidth: 120,
    },
    {
      field: 'reason',
      title: '来访事由',
      minWidth: 150,
    },
    {
      field: 'visitCompany',
      title: '来访单位',
      minWidth: 160,
      formatter: ({ cellValue }) => (cellValue ?? '未填写') as string,
    },
    {
      field: 'companions',
      title: '随访人员',
      minWidth: 160,
      formatter: ({ cellValue }) =>
        Array.isArray(cellValue) && cellValue.length > 0
          ? cellValue.join('、')
          : '-',
    },
    {
      field: 'accessStatus',
      title: '进出门状态',
      minWidth: 110,
      align: 'center',
      cellRender: {
        name: 'CellTag',
        props: {
          options: [
            { label: '未进门', value: 0, color: 'orange' },
            { label: '已进门', value: 1, color: 'blue' },
            { label: '已出门', value: 2, color: 'green' },
          ],
        },
      },
    },
    {
      field: 'createTime',
      title: '创建时间',
      minWidth: 160,
      formatter: 'formatDateTime',
    },
    {
      title: '操作',
      width: 180,
      fixed: 'right',
      slots: { default: 'actions' },
    },
  ];
}
