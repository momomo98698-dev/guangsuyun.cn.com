# BASELINE.md｜Phase 00 工程基线与回滚方案

## 初始状态

- 工作目录：`guangsuyun.cn.com/`（初始为空目录，非 Git 仓库，无未提交修改或既有依赖锁文件）
- 运行环境：Node.js `v24.11.1`、npm `10.9.2`、Python `3.9.6`、本地已安装 Google Chrome
- 新增基准参考：
  - `design/reference/homepage-approved.png`（778×2021，SHA-256：`869313d625a5e3e80cd607716a91d925259568fba6a783971b99e32e6d18edd8`）
  - `design/reference/homepage-approved-upload.jpg`（769×2000，SHA-256：`aa9c9805b3b342c90eaf131d66623c85501f00538f5677fba015ceb6a776f78b`）

## 回滚方案

- 本项目全程仅在本地新建目录与文件，未改动任何其他网站工程或系统配置。
- 构建输出严格隔离为 `dist-preview/`（私有预览）与 `dist-production/`（生产待授权构建），可随时删除后通过 `npm run build:preview` 或 `npm run build:production` 无损重建。
- 如后续正式上线部署，需在服务器保留上一版本静态发布目录快照，切换前核对域名、HTTPS、`_headers` 与 `robots.txt` 即可在分钟级回退。
