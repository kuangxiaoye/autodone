# automation.js 使用说明

针对 Stripe/安全 iframe 表单的自动化脚本，基于 `puppeteer-core` + `puppeteer-extra` + stealth 插件，适配 Ungoogled Chromium。

## 功能
- 自动读取 `checkout_urls.txt`（每行一个，`#` 为注释），逐个打开支付页。
- 找到安全 iframe（匹配 `__privateStripeFrame`），填写卡号/有效期/CVC。
- 在主页面填写姓名、邮箱。
- 注入 `--fingerprint=<seed>`、启用 stealth，增加随机鼠标、滚动、2-10 秒延迟模拟真人。
- 提交后等待跳转或成功提示；批量处理多链接。
- 兼容 Stripe 直接渲染表单（无 iframe）与 `__privateStripeFrame`，可填写账单地址并勾选条款。

## 前置
- Node.js 16+（推荐 18+）。
- Ungoogled Chromium 路径可用。

## 安装
```bash
npm install puppeteer-core puppeteer-extra puppeteer-extra-plugin-stealth
```

## 配置
- 浏览器路径：`CHROMIUM_PATH=/你的/ungoogled-chromium/路径`  
  例：`/Applications/Chromium.app/Contents/MacOS/Chromium`
- 目标链接：编辑 `checkout_urls.txt`，一行一个链接，支持 `#` 注释。

## 运行
```bash
node automation.js
```

常用环境变量：
- `HEADLESS=true`（默认 false，方便观察）
- `USER_AGENT`、`ACCEPT_LANGUAGE`
- `CARD_NUMBER`、`CARD_EXP`、`CARD_CVC`、`BILLING_NAME`、`BILLING_EMAIL`
- `BILLING_LINE1`、`BILLING_CITY`、`BILLING_POSTAL`、`BILLING_COUNTRY`、`BILLING_STATE`
- `CHECKOUT_URLS_FILE`（自定义链接文件路径）

## 行为细节
- 使用随机 fingerprint 种子、新建 profile 目录 `profiles/<seed>`。
- viewport 随机，启用 `--disable-blink-features=AutomationControlled` 等规避参数。
- 输入采用人类延迟、随机鼠标移动/滚动，提交按钮按常见文本/属性匹配。

## 扩展建议
- 需要不同 seed/上下文：将 `processCheckout` 改为每个 URL 新开 context/page。
- 需要代理：在 `launch` 的 `args` 中追加 `--proxy-server=...`。
- 需要自定义字段：扩展 `fillFrameInput` / `fillPageInput` 的选择器列表。
