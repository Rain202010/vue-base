<script lang="ts" setup>
import { onMounted, reactive, ref } from 'vue';
import { message, Modal } from 'ant-design-vue';
import { ACTION_ICON, TableAction } from '#/adapter/vxe-table';
import {
  createFactory,
  deleteFactory,
  getFactory,
  getFactoryPage,
  getOwnerSimpleList,
  updateFactory,
} from '#/api/pallet';
import ListPage from '../components/list-page.vue';
import {
  actionColumn,
  dateRange,
  input,
  statusOptions,
  tagColumn,
  timeColumn,
} from '../shared';
const listRef = ref();
const open = ref(false);
const editing = ref(false);
const saving = ref(false);
const lockedDefaultFactory = ref(false);
const owners = ref<any[]>([]);
const blank = () => ({
  id: undefined,
  defaultFactory: false,
  ownerId: undefined,
  name: '',
  address: '',
  contactPerson: '',
  contactPhone: '',
  remark: '',
  status: 0,
  sort: 0,
});
const form = reactive<any>(blank());
onMounted(async () => (owners.value = await getOwnerSimpleList()));
const schema = [
  {
    fieldName: 'ownerId',
    label: '货主',
    component: 'Select',
    componentProps: () => ({
      allowClear: true,
      showSearch: true,
      optionFilterProp: 'name',
      options: owners.value,
      fieldNames: { label: 'name', value: 'id' },
    }),
  },
  input('name', '名称'),
  {
    fieldName: 'status',
    label: '状态',
    component: 'Select',
    componentProps: { allowClear: true, options: statusOptions },
  },
  dateRange('createTime', '创建时间'),
];
const columns = [
  { field: 'id', title: '编号', width: 70 },
  { field: 'ownerName', title: '所属货主', minWidth: 110 },
  { field: 'name', title: '名称', minWidth: 120 },
  tagColumn(
    'defaultFactory',
    '默认工厂',
    [
      { label: '是', value: true, color: 'blue' },
      { label: '否', value: false, color: 'default' },
    ],
    86,
  ),
  { field: 'address', title: '地址', minWidth: 140 },
  { field: 'contactPerson', title: '联系人', width: 80 },
  { field: 'contactPhone', title: '联系电话', width: 120 },
  tagColumn('status', '状态', statusOptions, 76),
  { field: 'sort', title: '排序', width: 60 },
  { ...timeColumn(), minWidth: 150 },
  { ...actionColumn, width: 120 },
];
function create() {
  Object.assign(form, blank());
  editing.value = false;
  lockedDefaultFactory.value = false;
  open.value = true;
}
async function edit(r: any) {
  const factory = await getFactory(r.id);
  Object.assign(form, factory);
  editing.value = true;
  lockedDefaultFactory.value = Boolean(factory.defaultFactory);
  open.value = true;
}
async function save() {
  if (!form.ownerId || !form.name.trim())
    return message.warning('请选择货主并填写名称');
  saving.value = true;
  try {
    const data = { ...form, defaultFactory: Boolean(form.defaultFactory) };
    await (editing.value ? updateFactory(data) : createFactory(data));
    open.value = false;
    message.success('保存成功');
    listRef.value?.query();
  } finally {
    saving.value = false;
  }
}
function remove(r: any) {
  Modal.confirm({
    title: `确认删除工厂“${r.name}”吗？`,
    async onOk() {
      await deleteFactory(r.id);
      message.success('删除成功');
      listRef.value?.query();
    },
  });
}
function actions(row: any): any[] {
  return [
    {
      label: '编辑',
      type: 'link',
      icon: ACTION_ICON.EDIT,
      auth: ['pallet:factory:update'],
      onClick: () => edit(row),
    },
    ...(row.defaultFactory
      ? []
      : [
          {
            label: '删除',
            type: 'link',
            danger: true,
            icon: ACTION_ICON.DELETE,
            auth: ['pallet:factory:delete'],
            onClick: () => remove(row),
          },
        ]),
  ];
}
</script>
<template>
  <div class="h-full">
    <ListPage
      ref="listRef"
      title="工厂管理"
      :columns="columns"
      :schema="schema"
      :query="getFactoryPage"
      ><template #toolbar
        ><a-button
          v-access:code="['pallet:factory:create']"
          type="primary"
          @click="create"
          >新增</a-button
        ></template
      ><template #actions="{ row }"
        ><TableAction :actions="actions(row)" /></template></ListPage
    ><a-modal
      v-model:open="open"
      :width="640"
      :title="editing ? '编辑工厂' : '新增工厂'"
      :confirm-loading="saving"
      :body-style="{
        maxHeight: 'calc(100vh - 200px)',
        overflowX: 'hidden',
        overflowY: 'auto',
      }"
      :style="{ top: '24px' }"
      @ok="save"
      ><a-form class="factory-form" layout="vertical"
        ><a-row :gutter="16"
          ><a-col :span="12"
            ><a-form-item label="所属货主" required
              ><a-select
                v-model:value="form.ownerId"
                show-search
                option-filter-prop="name"
                :disabled="lockedDefaultFactory"
                :options="owners"
                :field-names="{
                  label: 'name',
                  value: 'id',
                }" /></a-form-item></a-col
          ><a-col :span="12"
            ><a-form-item label="名称" required
              ><a-input
                v-model:value="form.name" /></a-form-item></a-col></a-row
        ><a-form-item label="默认工厂"
          ><a-switch
            v-model:checked="form.defaultFactory"
            checked-children="是"
            un-checked-children="否"
          />
          <span class="ml-3 text-xs text-gray-400"
            >开单选择该货主时，将优先选中默认工厂</span
          ></a-form-item
        ><a-form-item label="地址"
          ><a-input v-model:value="form.address" /></a-form-item
        ><a-row :gutter="16"
          ><a-col :span="12"
            ><a-form-item label="联系人"
              ><a-input
                v-model:value="form.contactPerson" /></a-form-item></a-col
          ><a-col :span="12"
            ><a-form-item label="联系电话"
              ><a-input
                v-model:value="
                  form.contactPhone
                " /></a-form-item></a-col></a-row
        ><a-form-item label="备注"
          ><a-textarea v-model:value="form.remark" /></a-form-item
        ><a-row :gutter="16"
          ><a-col :span="12"
            ><a-form-item label="状态"
              ><a-select
                v-model:value="form.status"
                :disabled="lockedDefaultFactory"
                :options="statusOptions" /></a-form-item></a-col
          ><a-col :span="12"
            ><a-form-item label="排序"
              ><a-input-number
                v-model:value="form.sort"
                class="w-full" /></a-form-item></a-col></a-row></a-form
    ></a-modal>
  </div>
</template>

<style>
.factory-form .ant-form-item {
  margin-bottom: 12px;
}
</style>
