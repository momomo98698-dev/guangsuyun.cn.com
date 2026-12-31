# DEPLOYMENT.md｜静态部署与发布前检查指南

> 当前项目状态：**仅限本地预览与私有交付，尚未执行正式部署、DNS 修改、远程推送或搜索引擎提交。**

## 1. Cloudflare Pages 部署（推荐零配置）

- 运行环境：仓库根目录包含 `.node-version`（`22`）及 `package.json` `"engines": { "node": ">=20" }`
- 构建命令：`npm run build:production`（等效 `npm run build`）
- 构建输出目录：`dist-production`
- 环境变量：
  - 生产收录默认开启（`INDEXABLE` 未设置或为 `true` 时输出 `index, follow` 与标准 `robots.txt` / `sitemap.xml`）
  - 如需临时封锁测试预览环境，设置 `INDEXABLE=false` 或执行 `npm run build:preview`（输出 `dist-preview`）
  - 可选站长验证变量（未设置不输出标签）：`SITE_VERIFY_GOOGLE`、`SITE_VERIFY_BING`、`SITE_VERIFY_BAIDU`、`SITE_VERIFY_SHENMA`
- 响应头：`public/_headers` 已自动复制至产物根目录，含 `X-Content-Type-Options: nosniff`、`X-Frame-Options: SAMEORIGIN`、`Referrer-Policy`、`Permissions-Policy` 及静态资源长缓存策略（不含 `X-Robots-Tag: noindex`）。

## 2. Apache 静态托管说明（`NOT_RUN`：当前无真实 Apache 环境）

将 `dist-production/` 全量上传至站点文档根目录（启用 HTTPS 与 `mod_rewrite` / `mod_headers` / `mod_deflate`），示例 `.htaccess` 参考：

```apache
ErrorDocument 404 /404.html

<IfModule mod_rewrite.c>
  RewriteEngine On
  RewriteCond %{HTTPS} !=on
  RewriteRule ^ https://guangsuyun.cn.com%{REQUEST_URI} [L,R=301]
  RewriteCond %{HTTP_HOST} ^www\.guangsuyun\.cn\.com$ [NC]
  RewriteRule ^ https://guangsuyun.cn.com%{REQUEST_URI} [L,R=301]
</IfModule>

<IfModule mod_headers.c>
  Header always set X-Content-Type-Options "nosniff"
  Header always set X-Frame-Options "SAMEORIGIN"
  Header always set Referrer-Policy "strict-origin-when-cross-origin"
  Header always set Permissions-Policy "camera=(), microphone=(), geolocation=()"
  <FilesMatch "\.(webp|png|jpg|jpeg|svg|css|js)$">
    Header set Cache-Control "public, max-age=2592000"
  </FilesMatch>
  <FilesMatch "^(robots\.txt)$">
    Header set Cache-Control "public, max-age=300, must-revalidate"
  </FilesMatch>
  <FilesMatch "^(sitemap\.xml)$">
    Header set Cache-Control "public, max-age=0, must-revalidate"
  </FilesMatch>
</IfModule>
```

## 3. 正式上线前必查清单

- [ ] 确认 `guangsuyun.cn.com` 域名控制权与 HTTPS 证书就绪
- [ ] 确认目标托管服务器与发布环境
- [ ] 人工审阅当前套餐数据、价格、FAQ 与联系方式（`@XXFF555333`）
- [ ] 核实适用业务资质与备案要求
- [ ] 获得正式发布授权与搜索引擎索引授权
- [ ] 备份旧版本快照并确认分钟级回滚方案
- [ ] 确认后再决定是否启用 IndexNow（仓库默认 `--dry-run` 安全模式）
