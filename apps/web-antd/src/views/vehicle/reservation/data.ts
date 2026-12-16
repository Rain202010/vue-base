import type { VbenFormSchema } from '#/adapter/form';
import type { VxeTableGridOptions } from '#/adapter/vxe-table';

/** 审批表单 */
export function useApproveFormSchema(): VbenFormSchema[] {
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
      fieldName: 'remark',
      label: '审批意见',
      component: 'Textarea',
      componentProps: {
        placeholder: '请输入审批意见',
        rows: 3,
      },
    },
  ];
}

/** 驳回表单 */
export function useRejectFormSchema(): VbenFormSchema[] {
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
      fieldName: 'remark',
      label: '驳回原因',
      component: 'Textarea',
      componentProps: {
        placeholder: '请输入驳回原因',
        rows: 3,
      },
      rules: 'required',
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
      field: 'plateNumber',
      title: '车牌号',
      minWidth: 120,
    },
    {
      field: 'driverName',
      title: '司机姓名',
      minWidth: 100,
    },
    {
      field: 'phone',
      title: '手机号',
      minWidth: 130,
      formatter: ({ cellValue }) => (cellValue ?? '-') as string,
    },
    {
      field: 'purpose',
      title: '车辆用途',
      minWidth: 120,
    },
    {
      field: 'createTime',
      title: '创建时间',
      minWidth: 160,
      formatter: 'formatDateTime',
    },
    {
      title: '操作',
      width: 430,
      fixed: 'right',
      slots: { default: 'actions' },
    },
  ];
}
