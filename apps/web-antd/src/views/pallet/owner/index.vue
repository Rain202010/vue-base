<script lang="ts" setup>
import { reactive, ref } from 'vue';
import { message, Modal } from 'ant-design-vue';
import { ACTION_ICON, TableAction } from '#/adapter/vxe-table';
import { createOwner, deleteOwner, getOwner, getOwnerPage, updateOwner } from '#/api/pallet';
import ListPage from '../components/list-page.vue';
import { actionColumn, dateRange, input, statusOptions, tagColumn, timeColumn } from '../shared';
const listRef=ref(); const open=ref(false); const saving=ref(false); const editing=ref(false);
const blank=()=>({id:undefined,name:'',contactPerson:'',contactPhone:'',address:'',remark:'',status:0,sort:0}); const form=reactive<any>(blank());
const columns=[{field:'id',title:'编号',width:90},{field:'name',title:'名称',minWidth:150},{field:'contactPerson',title:'联系人',width:110},{field:'contactPhone',title:'联系电话',width:140},tagColumn('status','状态',statusOptions),{field:'sort',title:'排序',width:80},timeColumn(),actionColumn];
const schema=[input('name','名称'),{fieldName:'status',label:'状态',component:'Select',componentProps:{allowClear:true,options:statusOptions}},dateRange('createTime','创建时间')];
function create(){Object.assign(form,blank());editing.value=false;open.value=true} async function edit(row:any){Object.assign(form,await getOwner(row.id));editing.value=true;open.value=true}
async function save(){if(!form.name.trim())return message.warning('请输入货主名称');saving.value=true;try{await(editing.value?updateOwner(form):createOwner(form));open.value=false;message.success('保存成功');listRef.value?.query()}finally{saving.value=false}}
function remove(row:any){Modal.confirm({title:`确认删除货主“${row.name}”吗？`,async onOk(){await deleteOwner(row.id);message.success('删除成功');listRef.value?.query()}})}
</script>
<template><div class="h-full"><ListPage ref="listRef" title="货主管理" :columns="columns" :schema="schema" :query="getOwnerPage"><template #toolbar><a-button v-access:code="'pallet:owner:create'" type="primary" @click="create">新增</a-button></template><template #actions="{row}"><TableAction :actions="[{label:'编辑',type:'link',icon:ACTION_ICON.EDIT,auth:['pallet:owner:update'],onClick:()=>edit(row)},{label:'删除',type:'link',danger:true,icon:ACTION_ICON.DELETE,auth:['pallet:owner:delete'],onClick:()=>remove(row)}]"/></template></ListPage><a-modal v-model:open="open" :title="editing?'编辑货主':'新增货主'" :confirm-loading="saving" @ok="save"><a-form layout="vertical"><a-form-item label="名称" required><a-input v-model:value="form.name"/></a-form-item><a-row :gutter="16"><a-col :span="12"><a-form-item label="联系人"><a-input v-model:value="form.contactPerson"/></a-form-item></a-col><a-col :span="12"><a-form-item label="联系电话"><a-input v-model:value="form.contactPhone"/></a-form-item></a-col></a-row><a-form-item label="地址"><a-input v-model:value="form.address"/></a-form-item><a-form-item label="备注"><a-textarea v-model:value="form.remark"/></a-form-item><a-row :gutter="16"><a-col :span="12"><a-form-item label="状态" required><a-select v-model:value="form.status" :options="statusOptions"/></a-form-item></a-col><a-col :span="12"><a-form-item label="排序"><a-input-number v-model:value="form.sort" class="w-full"/></a-form-item></a-col></a-row></a-form></a-modal></div></template>
