import { defineConfig } from '@vben/vite-config';

import { optimizeProductionAssets } from './build/optimize-assets';

export default defineConfig(async () => {
  return {
    application: {
      injectAppLoading: false,
    },
    vite: {
      build: {
        // 大于该值通常意味着重型依赖重新进入公共/首屏链路。
        chunkSizeWarningLimit: 750,
      },
      plugins: [optimizeProductionAssets()],
      server: {
        allowedHosts: true,
        proxy: {
          '/admin-api': {
            changeOrigin: true,
            rewrite: (path) => path.replace(/^\/admin-api/, ''),
            // mock代理目标地址
            target: 'http://127.0.0.1:48080/admin-api',
            ws: true,
          },
          '/app-api': {
            changeOrigin: true,
            rewrite: (path) => path.replace(/^\/app-api/, ''),
            target: 'http://127.0.0.1:48080/app-api',
          },
        },
      },
    },
  };
});
