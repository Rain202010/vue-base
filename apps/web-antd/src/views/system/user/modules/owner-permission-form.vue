<script lang="ts" setup>
import type { SystemUserApi } from '#/api/system/user';

import { ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import {
  Alert,
  Form,
  FormItem,
  message,
  Radio,
  RadioGroup,
  Select,
} from 'ant-design-vue';

import {
  getOwnerSimpleList,
  getUserOwnerIds,
  updateUserOwners,
  type PalletApi,
} from '#/api/pallet';

type OwnerScope = 'all' | 'assigned';

const emit = defineEmits(['success']);
const currentUser = ref<SystemUserApi.User>();
const scope = ref<OwnerScope>('all');
const ownerIds = ref<number[]>([]);
const ownerOptions = ref<PalletApi.Simple[]>([]);

const [Modal, modalApi] = useVbenModal({
  async onConfirm() {
    const userId = currentUser.value?.id;
    if (!userId) {
      return;
    }
    if (scope.value === 'assigned' && ownerIds.value.length === 0) {
      message.warning('指定货主模式下请至少选择一个货主');
      return;
    }

    modalApi.lock();
    try {
      await updateUserOwners({
        userId,
        ownerIds: scope.value === 'all' ? [] : ownerIds.value,
      });
      await modalApi.close();
      emit('success');
      message.success('货主权限保存成功，被配置用户刷新页面后生效');
    } finally {
      modalApi.unlock();
    }
  },
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      return;
    }
    const user = modalApi.getData<SystemUserApi.User>();
    if (!user?.id) {
      return;
    }

    currentUser.value = user;
    scope.value = 'all';
    ownerIds.value = [];
    ownerOptions.value = [];
    modalApi.lock();
    try {
      const [assignedOwnerIds, owners] = await Promise.all([
        getUserOwnerIds(user.id),
        getOwnerSimpleList(),
      ]);
      scope.value = assignedOwnerIds.length === 0 ? 'all' : 'assigned';
      ownerIds.value = assignedOwnerIds;
      ownerOptions.value = owners;
    } finally {
      modalApi.unlock();
    }
  },
});
</script>

<template>
  <Modal title="货主权限">
    <Form class="mx-4" :label-col="{ span: 5 }" :wrapper-col="{ span: 19 }">
      <FormItem label="用户">
        <span>{{ currentUser?.nickname }}（{{ currentUser?.username }}）</span>
      </FormItem>
      <FormItem label="可见范围" required>
        <RadioGroup v-model:value="scope">
          <div class="flex flex-col gap-4">
            <Radio value="all">全部货主</Radio>
            <Radio value="assigned">指定货主</Radio>
          </div>
        </RadioGroup>
      </FormItem>
      <FormItem v-if="scope === 'assigned'" label="选择货主" required>
        <Select
          v-model:value="ownerIds"
          class="w-full"
          mode="multiple"
          :options="
            ownerOptions.map(({ id, name }) => ({ label: name, value: id }))
          "
          placeholder="请至少选择一个货主"
          show-search
          :filter-option="
            (input, option) =>
              String(option?.label ?? '')
                .toLowerCase()
                .includes(input.toLowerCase())
          "
        />
      </FormItem>
      <Alert
        class="mt-2"
        message="全部货主表示不设置货主限制；保存后，被配置用户刷新页面即可生效。"
        show-icon
        type="info"
      />
    </Form>
  </Modal>
</template>
