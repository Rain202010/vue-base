<script lang="ts" setup>
import type { VbenFormSchema } from '@vben/common-ui';

import { computed, onMounted, ref } from 'vue';
import { useRoute } from 'vue-router';

import { AuthenticationLogin, Verification, z } from '@vben/common-ui';
import { isCaptchaEnable, isTenantEnable } from '@vben/hooks';
import { $t } from '@vben/locales';
import { useAccessStore } from '@vben/stores';

import { message } from 'ant-design-vue';

import {
  checkCaptcha,
  getCaptcha,
  getTenantByWebsite,
  getTenantSimpleList,
  socialAuthRedirect,
} from '#/api/core/auth';
import {
  applyTenantBranding,
  useTenantBranding,
} from '#/composables/use-tenant-branding';
import { useAuthStore } from '#/store';

defineOptions({ name: 'Login' });

const { query } = useRoute();
const authStore = useAuthStore();
const accessStore = useAccessStore();
const tenantEnable = isTenantEnable();
const captchaEnable = isCaptchaEnable();

const loginRef = ref();
const verifyRef = ref();
const tenantBranding = useTenantBranding();
const tenantResolved = ref(!tenantEnable);
const tenantList = ref<Awaited<ReturnType<typeof getTenantSimpleList>>>([]);
const hostname = window.location.hostname;
const hasBossParam = Object.prototype.hasOwnProperty.call(query, 'boss');
const isLocalhost = ['127.0.0.1', '::1', 'localhost'].includes(hostname);
// 192.* 等 IP 地址与普通域名一致，只有本机地址或 boss 模式可手动选择租户。
const canSelectTenant = isLocalhost || hasBossParam;

const captchaType = 'blockPuzzle'; // 验证码类型：'blockPuzzle' | 'clickWord'

/** 根据租户管理中绑定的域名自动确定租户 */
async function resolveWebsiteTenant() {
  if (!tenantEnable) {
    return;
  }
  try {
    if (canSelectTenant) {
      tenantList.value = await getTenantSimpleList();
      const tenantId =
        accessStore.tenantId || tenantList.value.find((item) => item.id)?.id;
      accessStore.setTenantId(tenantId || null);
      return;
    }

    const websiteTenant = await getTenantByWebsite(hostname);
    if (!websiteTenant?.id) {
      throw new Error('当前域名未绑定租户');
    }

    accessStore.setTenantId(websiteTenant.id);
    applyTenantBranding(websiteTenant);
  } catch (error) {
    accessStore.setTenantId(null);
    console.error('根据域名获取租户失败:', error);
    message.error('当前域名未绑定可用租户，请联系管理员');
  } finally {
    tenantResolved.value = true;
  }
}

/** 处理登录 */
async function handleLogin(values: any) {
  if (canSelectTenant && values.tenantId) {
    accessStore.setTenantId(Number(values.tenantId));
  }
  if (tenantEnable && !accessStore.tenantId) {
    message.error('未获取到可用租户，暂时无法登录');
    return;
  }
  // 如果开启验证码，则先验证验证码
  if (captchaEnable) {
    verifyRef.value.show();
    return;
  }
  // 无验证码，直接登录
  await authStore.authLogin('username', values);
}

/** 验证码通过，执行登录 */
async function handleVerifySuccess({ captchaVerification }: any) {
  try {
    await authStore.authLogin('username', {
      ...(await loginRef.value.getFormApi().getValues()),
      captchaVerification,
    });
  } catch (error) {
    console.error('Error in handleLogin:', error);
  }
}

/** 处理第三方登录 */
const redirect = query?.redirect;
async function handleThirdLogin(type: number) {
  if (type <= 0) {
    return;
  }
  try {
    // 计算 redirectUri
    // tricky: type、redirect 需要先 encode 一次，否则钉钉回调会丢失。配合 social-login.vue#getUrlValue() 使用
    const redirectUri = `${
      location.origin
    }/auth/social-login?${encodeURIComponent(
      `type=${type}&redirect=${redirect || '/'}`,
    )}`;

    // 进行跳转
    window.location.href = await socialAuthRedirect(type, redirectUri);
  } catch (error) {
    console.error('第三方登录处理失败:', error);
  }
}

/** 组件挂载时获取租户信息 */
onMounted(() => {
  resolveWebsiteTenant();
});

const formSchema = computed((): VbenFormSchema[] => {
  const schema: VbenFormSchema[] = [];
  if (tenantEnable && canSelectTenant) {
    schema.push({
      component: 'Select',
      componentProps: {
        allowClear: false,
        options: tenantList.value.map((item) => ({
          label: item.name,
          value: item.id.toString(),
        })),
        placeholder: $t('authentication.tenantTip'),
      },
      fieldName: 'tenantId',
      label: $t('authentication.tenant'),
      rules: z
        .string()
        .min(1, { message: $t('authentication.tenantTip') })
        .default(accessStore.tenantId?.toString() || ''),
      dependencies: {
        triggerFields: ['tenantId'],
        trigger(values) {
          accessStore.setTenantId(
            values.tenantId ? Number(values.tenantId) : null,
          );
        },
      },
    });
  }

  schema.push(
    {
      component: 'VbenInput',
      componentProps: {
        placeholder: $t('authentication.usernameTip'),
      },
      fieldName: 'username',
      label: $t('authentication.username'),
      rules: z
        .string()
        .min(1, { message: $t('authentication.usernameTip') })
        .default(import.meta.env.VITE_APP_DEFAULT_USERNAME),
    },
    {
      component: 'VbenInputPassword',
      componentProps: {
        placeholder: $t('authentication.passwordTip'),
      },
      fieldName: 'password',
      label: $t('authentication.password'),
      rules: z
        .string()
        .min(1, { message: $t('authentication.passwordTip') })
        .default(import.meta.env.VITE_APP_DEFAULT_PASSWORD),
    },
  );
  return schema;
});
</script>

<template>
  <div>
    <AuthenticationLogin
      ref="loginRef"
      :form-schema="formSchema"
      :loading="authStore.loginLoading || !tenantResolved"
      :sub-title="tenantBranding.loginSubtitle"
      :title="tenantBranding.loginTitle || tenantBranding.name"
      :show-code-login="false"
      :show-register="false"
      :show-qrcode-login="false"
      :show-third-party-login="false"
      @submit="handleLogin"
      @third-login="handleThirdLogin"
    />
    <Verification
      ref="verifyRef"
      v-if="captchaEnable"
      :captcha-type="captchaType"
      :check-captcha-api="checkCaptcha"
      :get-captcha-api="getCaptcha"
      :img-size="{ width: '400px', height: '200px' }"
      mode="pop"
      @on-success="handleVerifySuccess"
    />
  </div>
</template>
