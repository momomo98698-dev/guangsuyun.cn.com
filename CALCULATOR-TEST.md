# CALCULATOR-TEST.md｜智能流量计算器与 25 项浏览器 E2E 实测报告

## 单元测试（`npm run test` / Vitest）

- `tests/calculator.test.ts`：6/6 PASS
- `tests/plan-matcher.test.ts`：11/11 PASS
- 总计：**17/17 PASS**（涵盖默认示例、全部 8 个边界点、0 需求、异常值防 NaN/Infinity、年付/一次性独立判断、倍率与已计费口径防重复乘倍率、定制套餐隔离）

## 强制 25 项真实浏览器功能测试（`npm run test:e2e`，`reports/e2e-results.json`）

| 编号 | 测试项 | 预期 | 实际结果 | 状态 |
| --- | --- | --- | --- | --- |
| 01 | 每日 5GB，30天 | 150GB / 极速A版 / 剩余18GB | `150GB / 极速A版 / row=JC-001-P03` | PASS |
| 02 | 每日 10GB，30天 | 300GB / 量子B版 / 剩余268GB | `300GB / 量子B版 / rem268` | PASS |
| 03 | 边界值 168GB | 极速A版 | `168GB / 极速A版 / row=JC-001-P03` | PASS |
| 04 | 边界值 168.01GB | 流光C版 | `168.01GB / 流光C版 / row=JC-001-P04` | PASS |
| 05 | 边界值 268GB | 流光C版 | `268GB / 流光C版 / row=JC-001-P04` | PASS |
| 06 | 边界值 268.01GB | 量子B版 | `268.01GB / 量子B版 / row=JC-001-P05` | PASS |
| 07 | 边界值 568GB | 量子B版 | `568GB / 量子B版 / row=JC-001-P05` | PASS |
| 08 | 边界值 568.01GB | 无界A版 | `568.01GB / 无界A版 / row=JC-001-P06` | PASS |
| 09 | 边界值 938GB | 无界A版 | `938GB / 无界A版 / row=JC-001-P06` | PASS |
| 10 | 边界值 938.01GB | 提示标准月付套餐不足 | `938.01GB / 现有标准月付套餐额度不足 / row=null` | PASS |
| 11 | 输入 0 | 不强制推荐 | `无需求 / 当前没有预计流量需求 / row=null` | PASS |
| 12 | 负数、空白、非数字、极值 | 提示错误，无 NaN/Infinity | 全部正确拦截 | PASS |
| 13 | 年付 99 元 | 折算月均 8.25 元、首付 99 元、非月付 | 字段完整 | PASS |
| 14 | 一次性 147 元 | 总量 247GB，不得显示每月 247GB | `true`（未出现 `247 GB/月`） | PASS |
| 15 | 实际传输 10GB×2 vs 已计费 20GB | 均为 20GB，不重复乘倍率 | `actual=20, billed=20` | PASS |
| 16 | 七款产品名称、价格与顺序 | 完整一致 | `轻量B版/极速A版/流光C版/量子B版/无界A版/一次性套餐/定制套餐` | PASS |
| 17 | 500GB 不自动匹配定制套餐 | 量子B版（`JC-001-P05`） | `量子B版 (JC-001-P05)` | PASS |
| 18 | 锚点定位 | 4 个主锚点均存在 | 全部存在 | PASS |
| 19 | FAQ 键盘展开/关闭 | `Enter` 展开、`Space` 关闭 | `opened=true, closed=true` | PASS |
| 20 | 联系方式 `@XXFF555333` 与复制 | 准确且有反馈 | `true / 已复制：@XXFF555333` | PASS |
| 21 | 规范域名 `guangsuyun.cn.com` | 准确展示 | `true` | PASS |
| 22 | 禁用 JS 静态可读 | 读到产品、价格与计算公式 | 静态完整 | PASS |
| 23 | 减少动态效果模式 | 核心功能正常 | `300` | PASS |
| 24 | 无登录/注册/支付/订单接口 | 全部 `false` | `{"hasPass":false,"hasCheckout":false,"hasFormAction":false}` | PASS |
| 25 | 无未授权外部网络数据传输 | 0 条外部请求、0 控制台报错 | `0 条 (0 console errors)` | PASS |

**总计：25/25 PASS，0 FAIL。**
