<script lang="ts" setup>
import { requestId } from '#/api/hrbp';
import { ref } from 'vue';
import { invitationClient } from '#/api/request';
const tenant = ref<number>(),
  token = ref(''),
  password = ref(''),
  repeat = ref(''),
  busy = ref(false),
  done = ref(false),
  error = ref('');
async function submit() {
  if (busy.value) return;
  if (password.value !== repeat.value) {
    error.value = '两次密码不一致';
    return;
  }
  busy.value = true;
  error.value = '';
  try {
    await invitationClient.post(
      '/hrbp/accounts/activate',
      { token: token.value, password: password.value },
      {
        headers: {
          'tenant-id': String(tenant.value),
          'X-Hrbp-Tenant': String(tenant.value),
          'X-Request-Id': requestId(),
        },
      },
    );
    token.value = '';
    done.value = true;
  } catch {
    error.value = '激活失败，请检查公司编号、邀请凭据及生效时间。';
  } finally {
    password.value = '';
    repeat.value = '';
    busy.value = false;
  }
}
</script>
<template>
  <section class="mx-auto max-w-md">
    <h1 class="mb-5 text-2xl font-semibold">激活员工账号</h1>
    <form v-if="!done" class="grid gap-4" @submit.prevent="submit">
      <label
        >公司编号<input v-model.number="tenant" type="number" min="1" required
      /></label>
      <label
        >一次性邀请凭据<input
          v-model.trim="token"
          type="password"
          minlength="43"
          maxlength="43"
          autocomplete="off"
          required
      /></label>
      <label
        >新密码（12 至 16 位）<input
          v-model="password"
          type="password"
          autocomplete="new-password"
          minlength="12"
          maxlength="16"
          required
      /></label>
      <label
        >确认密码<input
          v-model="repeat"
          type="password"
          autocomplete="new-password"
          minlength="12"
          maxlength="16"
          required
      /></label>
      <p v-if="error" role="alert">{{ error }}</p>
      <button
        class="rounded bg-primary p-3 text-primary-foreground"
        :disabled="busy"
      >
        激活账号
      </button>
    </form>
    <p v-else>账号已激活。</p>
    <RouterLink class="mt-5 block text-primary" to="/auth/login"
      >返回登录</RouterLink
    >
  </section>
</template>
<style scoped>
input {
  display: block;
  width: 100%;
  border: 1px solid #8293a888;
  border-radius: 6px;
  padding: 10px;
  margin-top: 6px;
}
</style>
