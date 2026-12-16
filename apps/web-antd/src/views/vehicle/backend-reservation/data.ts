import type { VbenFormSchema } from '#/adapter/form';

import { getSimpleDeptList } from '#/api/system/dept';

const deptSelectProps = {
  api: getSimpleDeptList,
  labelField: 'name',
  valueField: 'id',
  showSearch: true,
  allowClear: true,
};

export function useCreateFormSchema(): VbenFormSchema[] {
  return [
    { fieldName: 'plateNumber', label: '车牌号', component: 'Input', rules: 'required', componentProps: { placeholder: '请输入车牌号', maxlength: 20 } },
    { fieldName: 'driverName', label: '司机姓名', component: 'Input', rules: 'required', componentProps: { placeholder: '请输入司机姓名', maxlength: 50 } },
    { fieldName: 'phone', label: '手机号', component: 'Input', rules: 'required', componentProps: { placeholder: '请输入手机号', maxlength: 20 } },
    {
      fieldName: 'estimatedArrivalTime',
      label: '预计进场时间',
      component: 'DatePicker',
      rules: 'required',
      componentProps: { showTime: true, format: 'YYYY-MM-DD HH:mm:ss', valueFormat: 'YYYY-MM-DD HH:mm:ss', placeholder: '请选择预计进场时间', style: { width: '100%' } },
    },
    { fieldName: 'approveDeptId', label: '审批部门', component: 'ApiSelect', rules: 'selectRequired', componentProps: { ...deptSelectProps, placeholder: '请选择审批部门' } },
    { fieldName: 'reason', label: '来访事由', component: 'Textarea', componentProps: { placeholder: '请输入来访事由', rows: 3, maxlength: 500, showCount: true } },
  ];
}
