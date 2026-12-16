<script lang="ts" setup>
import { computed } from 'vue';

import { AuthPageLayout } from '@vben/layouts';
import { preferences, updatePreferences } from '@vben/preferences';

import { useTenantBranding } from '#/composables/use-tenant-branding';

updatePreferences({ app: { authPageLayout: 'panel-center' } });

const tenantBranding = useTenantBranding();
const appName = computed(() => preferences.app.name);
const logo = computed(() => preferences.logo.source);
const logoDark = computed(() => preferences.logo.sourceDark);
</script>

<template>
  <AuthPageLayout
    :app-name="appName"
    :background-image="tenantBranding.loginBackground"
    :copyright="false"
    :logo="logo"
    :logo-dark="logoDark"
    :page-description="tenantBranding.loginSubtitle"
    :page-title="tenantBranding.loginTitle"
    :toolbar-list="['color', 'theme']"
  >
    <!-- 自定义工具栏 -->
    <!-- <template #toolbar></template> -->
  </AuthPageLayout>
</template>
