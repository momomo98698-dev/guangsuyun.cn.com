export interface OfficialSource {
  label: string;
  url: string;
  note: string;
}

export const OFFICIAL_SOURCES = {
  nistBinary: {
    label: 'NIST 国际单位制与二进制前缀（GB 与 GiB 定义）',
    url: 'https://physics.nist.gov/cuu/Units/binary.html',
    note: '十进制与二进制存储单位换算权威参考',
  },
  rfc8446: {
    label: 'IETF RFC 8446 — TLS 1.3 传输层安全协议规范',
    url: 'https://www.rfc-editor.org/info/rfc8446/',
    note: '加密握手开销与协议安全标准',
  },
  rfc5905: {
    label: 'IETF RFC 5905 — NTP 网络时间协议规范',
    url: 'https://www.rfc-editor.org/info/rfc5905/',
    note: '终端时钟同步与握手失败排查依据',
  },
  rfc3339: {
    label: 'IETF RFC 3339 — 互联网日期与时间格式规范',
    url: 'https://www.rfc-editor.org/info/rfc3339/',
    note: '滚动 30 天与账期时间戳记录参考',
  },
  rfc9309: {
    label: 'IETF RFC 9309 — Robots 协议标准规范',
    url: 'https://www.rfc-editor.org/info/rfc9309/',
    note: 'robots.txt 抓取控制国际标准',
  },
  androidVersions: {
    label: 'Android Developers — 系统版本概览',
    url: 'https://developer.android.com/about/versions',
    note: 'Android 5.0+ 客户端兼容基线参考',
  },
  appleIos: {
    label: 'Apple 官方支持 — iOS 系统更新说明',
    url: 'https://support.apple.com/en-us/104985',
    note: 'iOS 12.0+ 设备兼容参考',
  },
  appleMacos: {
    label: 'Apple 官方中文手册 — macOS 使用指南',
    url: 'https://support.apple.com/zh-cn/guide/mac-help/welcome/mac',
    note: 'macOS 10.15+ 系统环境参考',
  },
  msWindows: {
    label: 'Microsoft Learn — Windows 版本生命周期文档',
    url: 'https://learn.microsoft.com/en-us/windows/release-health/',
    note: 'Windows 10+ 系统版本状态参考',
  },
  mdnClipboard: {
    label: 'MDN Web Docs — Clipboard API 规范说明',
    url: 'https://developer.mozilla.org/en-US/docs/Web/API/Clipboard_API',
    note: '本地复制联系方式浏览器安全机制',
  },
  googleSitemaps: {
    label: 'Google Search Central — Sitemap 站点地图指南',
    url: 'https://developers.google.com/search/docs/crawling-indexing/sitemaps/overview',
    note: 'XML 网站地图组织与更新建议',
  },
  bingSitemaps: {
    label: 'Bing Webmaster — Sitemap 提交帮助文档',
    url: 'https://www.bing.com/webmasters/help/sitemaps-3b5cf6ed',
    note: 'Bing 搜索索引规范参考',
  },
  brandTelegram: {
    label: '光速云唯一登记站长 Telegram 渠道（@XXFF555333）',
    url: 'https://t.me/XXFF555333',
    note: '资料核对、超额扩容与定制询价官方入口',
  },
} satisfies Record<string, OfficialSource>;
