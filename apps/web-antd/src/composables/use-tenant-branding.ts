import type { AuthApi } from '#/api/core/auth';

import { reactive } from 'vue';

import { updatePreferences } from '@vben/preferences';

const tenantBranding = reactive<Partial<AuthApi.TenantResult>>({});

function setFavicon(source?: string) {
  let favicon = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
  if (!source) {
    favicon?.remove();
    return;
  }

  if (!favicon) {
    favicon = document.createElement('link');
    favicon.rel = 'icon';
    document.head.append(favicon);
  }
  favicon.href = source;
}

export function applyTenantBranding(tenant: AuthApi.TenantResult) {
  Object.assign(tenantBranding, tenant);

  const appName = tenant.loginTitle || tenant.name;
  updatePreferences({
    app: { name: appName },
    logo: {
      source: tenant.logo || '',
      sourceDark: tenant.logo || '',
    },
  });
  setFavicon(tenant.favicon);
  document.title = appName;
}

export function useTenantBranding() {
  return tenantBranding;
}
