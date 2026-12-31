import { defineConfig } from 'astro/config';

const outDir = process.env.BUILD_OUT_DIR || './dist-production';

export default defineConfig({
  site: 'https://guangsuyun.cn.com',
  output: 'static',
  outDir,
  trailingSlash: 'ignore',
  compressHTML: true,
  build: {
    format: 'directory',
    assets: 'assets',
  },
  vite: {
    build: {
      sourcemap: false,
      assetsInlineLimit: 4096,
    },
  },
});
