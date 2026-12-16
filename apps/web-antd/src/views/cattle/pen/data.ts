import type { VbenFormSchema } from '#/adapter/form';
import type { VxeTableGridOptions } from '#/adapter/vxe-table';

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
      fieldName: 'penCode',
      label: '圈号编码',
      component: 'Input',
      rules: 'required',
      componentProps: {
        placeholder: '请输入圈号编码（如5-9）',
        allowClear: true,
      },
    },
    {
      fieldName: 'capacity',
      label: '容量',
      component: 'InputNumber',
      componentProps: {
        placeholder: '请输入容量',
        min: 0,
        style: { width: '100%' },
      },
    },
    {
      fieldName: 'status',
      label: '状态',
      component: 'Select',
      rules: 'required',
      componentProps: {
        options: [
          { label: '启用', value: 0 },
          { label: '停用', value: 1 },
        ],
        placeholder: '请选择状态',
        allowClear: true,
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
  return [];
}

export function useGridColumns(): VxeTableGridOptions['columns'] {
  return [
    {
      field: 'penCode',
      title: '圈号编码',
      fixed: 'left',
      minWidth: 100,
    },
    {
      field: 'barnName',
      title: '棚舍名称',
      minWidth: 100,
    },
    {
      field: 'capacity',
      title: '容量',
      minWidth: 80,
    },
    {
      field: 'status',
      title: '状态',
      minWidth: 80,
      cellRender: {
        name: 'CellTag',
        props: {
          options: [
            { label: '启用', value: 0, color: 'green' },
            { label: '停用', value: 1, color: 'red' },
          ],
        },
      },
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
      minWidth: 160,
      slots: { default: 'actions' },
    },
  ];
}
