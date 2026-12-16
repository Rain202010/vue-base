import type { VbenFormSchema } from '#/adapter/form';
import type { VxeTableGridOptions } from '#/adapter/vxe-table';

import { getRangePickerDefaultProps } from '#/utils';
import { maskIdCard } from '#/utils/data-mask';

/** 列表的搜索表单 */
export function useGridFormSchema(type: 0 | 1): VbenFormSchema[] {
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
    ...(type === 0
      ? [
          {
            fieldName: 'plateNumber',
            label: '车牌号',
            component: 'Input' as const,
            componentProps: {
              allowClear: true,
              placeholder: '请输入车牌号',
            },
          },
        ]
      : [
          {
            fieldName: 'idCard',
            label: '身份证号',
            component: 'Input' as const,
            componentProps: {
              allowClear: true,
              placeholder: '请输入身份证号',
            },
          },
        ]),
    {
      fieldName: 'phone',
      label: '手机号',
      component: 'Input',
      componentProps: {
        allowClear: true,
        placeholder: '请输入手机号',
      },
    },
    {
      fieldName: 'reason',
      label: '事由',
      component: 'Input',
      componentProps: { allowClear: true, placeholder: '请输入事由' },
    },
    {
      fieldName: 'status',
      label: '状态',
      component: 'Select',
      componentProps: {
        options: [
          { label: '已进门', value: 1 },
          { label: '已出门', value: 2 },
        ],
        placeholder: '请选择状态',
        allowClear: true,
      },
    },
    {
      fieldName: 'inTime',
      label: '进门时间',
      component: 'RangePicker',
      componentProps: {
        ...getRangePickerDefaultProps(),
        allowClear: true,
      },
    },
    {
      fieldName: 'outTime',
      label: '出门时间',
      component: 'RangePicker',
      componentProps: {
        ...getRangePickerDefaultProps(),
        allowClear: true,
      },
    },
  ];
}

/**
 * 进门 / 出门表单。
 * 两者共用后端 `remark` 字段，但出门时该字段语义为「对接人」，故文案分开。
 */
export function useGateFormSchema(mode: 'in' | 'out' = 'in'): VbenFormSchema[] {
  const isOut = mode === 'out';
  return [
    {
      fieldName: 'remark',
      label: isOut ? '对接人' : '操作备注',
      component: 'Textarea',
      componentProps: {
        placeholder: isOut ? '请输入对接人（选填）' : '请输入备注（选填）',
        rows: 3,
      },
    },
  ];
}

/** 补充事由表单 */
export function useUpdateReasonFormSchema(): VbenFormSchema[] {
  return [
    {
      component: 'Input',
      fieldName: 'id',
      dependencies: {
        triggerFields: [''],
        show: () => false,
      },
    },
    {
      fieldName: 'reason',
      label: '事由',
      component: 'Textarea',
      componentProps: {
        placeholder: '请输入来访事由',
        rows: 3,
      },
      rules: 'required',
    },
  ];
}

/** 列表的字段 */
export function useGridColumns(type: 0 | 1): VxeTableGridOptions['columns'] {
  return [
    {
      field: 'reservationId',
      title: '预约编号',
      width: 90,
    },
    {
      field: 'name',
      title: '姓名',
      minWidth: 90,
    },
    ...(type === 0
      ? [{ field: 'plateNumber', title: '车牌号', minWidth: 110 }]
      : [
          {
            field: 'idCard',
            title: '身份证号',
            minWidth: 165,
            formatter: ({ cellValue }: { cellValue: unknown }) =>
              maskIdCard(cellValue as string),
          },
        ]),
    {
      field: 'deptName',
      title: '部门',
      minWidth: 100,
    },
    {
      field: 'reason',
      title: '事由',
      minWidth: 130,
    },
    {
      field: 'status',
      title: '状态',
      width: 90,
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
      field: 'inTime',
      title: '进门时间',
      minWidth: 145,
      formatter: 'formatDateTime',
    },
    {
      field: 'inGateDeptName',
      title: '进门岗',
      minWidth: 85,
    },
    {
      field: 'outTime',
      title: '出门时间',
      minWidth: 145,
      formatter: 'formatDateTime',
    },
    {
      field: 'outGateDeptName',
      title: '出门岗',
      minWidth: 85,
    },
    {
      // 后端 remark 字段：出门登记时填写，语义为「对接人」
      field: 'outRemark',
      title: '对接人',
      minWidth: 100,
    },
    {
      title: '操作',
      width: type === 0 ? 160 : 210,
      fixed: 'right',
      slots: { default: 'actions' },
    },
  ];
}
