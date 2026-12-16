import type { Plugin } from 'vite';

import { readdir, rm, stat } from 'node:fs/promises';
import path from 'node:path';

const TINYMCE_PLUGINS = new Set([
  'accordion',
  'advlist',
  'anchor',
  'autolink',
  'autosave',
  'charmap',
  'code',
  'codesample',
  'directionality',
  'emoticons',
  'fullscreen',
  'help',
  'image',
  'importcss',
  'insertdatetime',
  'link',
  'lists',
  'media',
  'nonbreaking',
  'pagebreak',
  'preview',
  'save',
  'searchreplace',
  'table',
  'visualblocks',
  'visualchars',
  'wordcount',
]);

function keepTinymceFile(relativePath: string) {
  const normalized = relativePath.replaceAll(path.sep, '/');

  if (
    normalized === 'license.md' ||
    normalized === 'tinymce.min.js' ||
    normalized === 'icons/default/icons.min.js' ||
    normalized === 'langs/zh_CN.js' ||
    normalized === 'models/dom/model.min.js' ||
    normalized === 'themes/silver/theme.min.js'
  ) {
    return true;
  }

  const pluginMatch = normalized.match(/^plugins\/([^/]+)\/plugin\.min\.js$/);
  if (pluginMatch?.[1] && TINYMCE_PLUGINS.has(pluginMatch[1])) {
    return true;
  }

  // emoticons/help 会按需读取自己的辅助数据。
  if (
    normalized === 'plugins/emoticons/js/emojis.min.js' ||
    normalized === 'plugins/help/js/i18n/keynav/en.js' ||
    normalized === 'plugins/help/js/i18n/keynav/zh_CN.js'
  ) {
    return true;
  }

  return /^(skins\/ui\/(?:oxide|oxide-dark)\/(?:content(?:\.inline)?|skin(?:\.shadowdom)?)\.min\.css|skins\/content\/(?:default|dark)\/content\.min\.css)$/.test(
    normalized,
  );
}

async function listFiles(directory: string): Promise<string[]> {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = await Promise.all(
    entries.map((entry) => {
      const fullPath = path.join(directory, entry.name);
      return entry.isDirectory() ? listFiles(fullPath) : [fullPath];
    }),
  );
  return files.flat();
}

/**
 * public/tinymce 是完整开发包。生产环境只发布编辑器实际配置会请求的文件，
 * 源文件保持完整，后续新增插件时只需更新上方白名单。
 */
export function optimizeProductionAssets(): Plugin {
  let outputDirectory = '';

  return {
    name: 'cattle:optimize-production-assets',
    apply: 'build',
    enforce: 'post',
    configResolved(config) {
      outputDirectory = path.resolve(config.root, config.build.outDir);
    },
    async writeBundle() {
      const tinymceDirectory = path.join(outputDirectory, 'tinymce');
      const files = await listFiles(tinymceDirectory);
      let removedBytes = 0;
      let removedFiles = 0;

      await Promise.all(
        files.map(async (file) => {
          const relativePath = path.relative(tinymceDirectory, file);
          if (keepTinymceFile(relativePath)) return;
          removedBytes += (await stat(file)).size;
          removedFiles += 1;
          await rm(file);
        }),
      );

      console.info(
        `[assets] TinyMCE removed ${removedFiles} unused files (${(removedBytes / 1024 / 1024).toFixed(2)} MiB)`,
      );
    },
  };
}
