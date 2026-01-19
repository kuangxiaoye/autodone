# fingerprint-chromium

*一个基于`Ungoogled Chromium`的指纹浏览器*


## 功能特性

### 指纹支持

可以使用 creepjs 和 browserleaks 来测试指纹修改效果。

* **User-Agent**：修改浏览器的 `navigator.userAgent`、`navigator.platform`、`navigator.userAgentData` 和 `Client Hints` 信息。
* **操作系统**
* **音频指纹**
* **插件**：133+版本去除后，浏览器会返回固定的插件列表。
* **CPU核心数**
* **内存**
* **WebGL 图像**
* **WebGL 元数据**：修改 GPU 供应商和显卡型号（暂时只支持 Linux）。
* **字体**
* **Canvas 图像**
* **Canvas 文本**
* **ClientRects**
* **WebRTC**
* **语言支持**
* **时区支持**

### 自动化支持
**优化了自动化使用场景，提供了以下特性：**

1. **封闭 Shadow DOM 的伪造支持**
  新增fakeShadowRoot属性，与shadowRoot属性相同，但是实现对Closed Shadow Root访问，方便自动化工具处理。

2. **避免 CDP 检测**
调用 Runtime.enable 时不会触发 CDP（Chrome DevTools Protocol）检测，进一步增强自动化的隐蔽性。

3. **Webdriver**
`navigator.webdriver`设定为false，避免自动化工具设置为true。

4. **Headless**
只是将`User-Agent`的`HeadlessChrome`的改成`Chrome`，其他Headless特征没有更改，谨慎使用。

### 启用指纹功能的命令行参数

在启动浏览器时，通过命令行参数启用或自定义指纹和隐私保护功能：

| **参数** | **描述** | **可用值/示例** |
|---------|---------|---------------|
| **`--fingerprint`** | 指定指纹种子(seed)，启用后大部分指纹功能生效 | 32位整数 |
| **`--fingerprint-platform`** | 指定操作系统类型 | `windows`, `linux`, `macos` |
| **`--fingerprint-platform-version`** | 指定操作系统版本 | 不填时使用默认版本 |
| **`--fingerprint-brand`** | 指定 `User-Agent` 和 `User-Agent Data` 中的浏览器品牌 | Chrome, Edge, Opera, Vivaldi (不指定时默认为Chromium) |
| **`--fingerprint-brand-version`** | 指定品牌的版本号 | 不填时使用默认版本 |
| **`--fingerprint-hardware-concurrency`** | 指定 CPU 核心数 | 整数值（不提供时由指纹种子随机生成） |
| **`--fingerprint-gpu-vendor`** | 可选：自定义WebGL指纹的GPU供应商信息（Chrome 139+） | 供应商字符串（如`Intel Inc.`、`NVIDIA Corporation`）。未指定时使用指纹种子自动生成 |
| **`--fingerprint-gpu-renderer`** | 可选：自定义WebGL指纹的GPU渲染器/型号信息（Chrome 139+） | 渲染器字符串（如`Intel Iris OpenGL Engine`、`NVIDIA GeForce GTX 1060`）。未指定时使用指纹种子自动生成 |
| **`--disable-non-proxied-udp`** | 指定 WebRTC 策略，默认是禁用非代理 UDP 连接 | 建议保持默认设置 |
| **`--lang`** | 设置浏览器的语言 | 语言代码（如 `zh-CN`） |
| **`--accept-lang`** | 设置浏览器接受的语言 | 语言代码（如 `zh-CN,en-US`） |
| **`--timezone`** | 设置时区 | 时区（如`Asia/Shanghai`, `UTC`） |
| **`--proxy-server`** | 设置代理 | `http`, `socks`代理(不支持密码验证) |
| **`--disable-gpu-fingerprint`** | 禁用 GPU 指纹功能（Chrome 142+） | 当 GPU 指纹存在问题时使用此参数 |

### **Chrome 139 新增命令行参数**

**GPU指纹参数**

从Chrome 139开始，使用`--fingerprint`参数时会自动启用GPU指纹功能。以下可选参数允许自定义GPU配置：

- **`--fingerprint-gpu-vendor`**（可选）
  - 自定义WebGL指纹的GPU供应商字符串。
  - 示例：`Intel Inc.`、`NVIDIA Corporation`、`AMD`、`Apple`
  - 如果未指定，GPU供应商将根据指纹种子自动生成。

- **`--fingerprint-gpu-renderer`**（可选）
  - 自定义WebGL指纹的GPU渲染器/型号字符串。
  - 示例：`Intel Iris OpenGL Engine`、`NVIDIA GeForce GTX 1060`、`AMD Radeon RX 580`
  - 如果未指定，GPU渲染器将根据指纹种子自动生成。

### **User-Agent 自定义命令行参数（Chrome 131）**

Chrome 131 新增了两个用于进阶自定义 `User-Agent` 和 `User-Agent Data` 的命令行参数：

- **`--fingerprint-brand`**
  - 指定在 `User-Agent` 和 `User-Agent Data` 中使用的浏览器品牌。
  - 支持的值：`Chrome`，`Edge`，`Opera`，`Vivaldi`，或自定义品牌名称。
  - 如果不指定，默认品牌为 Chromium。

- **`--fingerprint-brand-version`**
  - 指定指定品牌的版本号。
  - 默认值：`Chrome`，`Edge`，`Opera`，`Vivaldi` 都提供默认版本，也可以传入自定义版本。

这些参数增强了浏览器环境模拟的能力，适合自动化和测试场景。如果没有指定 `--fingerprint-brand`，将使用默认品牌。

### **Chrome 142 新特性**

1. **更新 UserAgent 与 UserAgentData 相关指纹实现**
   - 改进了 `navigator.userAgent` 和 `navigator.userAgentData` 的指纹实现。

2. **更新音频指纹实现**
   - 增强了音频指纹修改功能。可以通过 https://pixelscan.net/fingerprint-check 检测验证效果。

3. **更新 Canvas 指纹实现**
   - 改进了 Canvas 指纹修改，提升反检测能力。

4. **GPU 指纹禁用选项**
   - GPU 指纹在某些场景下可能存在问题，可使用 `--disable-gpu-fingerprint` 参数禁用 GPU 指纹功能。

## 使用示例

以下是几个常见使用场景的命令行示例：

### 基本使用

```bash
./chrome --fingerprint=1000 --user-data-dir=/tmp/chromium/1000 --timezone="America/Los_Angeles" --proxy-server="你的代理服务器地址"
```

### 定制`User-Agent`

```bash
chrome.exe --fingerprint=2023 --fingerprint-platform=macos --fingerprint-platform-version="15.2.0" --fingerprint-brand="Edge"  --user-data-dir=%TEMP%\chromium
```

### 指纹测试

| 测试平台          | 状态                               |
| -------------------------------------------------------------------------------------------------- | --------------------------------------------------------- |
| [**CreepJS**](https://abrahamjuliot.github.io/creepjs/)                                            | ✔️ 51.5%。                          |
| [**PixelScan**](https://pixelscan.net/fingerprint-check)                                           | ✔️ 通过音频指纹检测。                     |
| [**BrowserScan**](https://browserscan.net/)                                                        | ✔️ GPU指纹可能存在问题。                 |
| [**BrowserLeaks**](https://browserleaks.com/)                                                      | ✔️ 支持多项指纹泄漏检测                                      |
| **Cloudflare**                                                                                     | ✔️                                                        |
| ‣ [Turnstile](https://nopecha.com/demo/turnstile)                                                  | ✔️                                                        |


## 自动化脚本（puppeteer-core + puppeteer-extra）

`automation.js` 提供一个示例脚本，用于在安全 iframe（如 Stripe 的 `__privateStripeFrame`）中填写表单：

1. 安装依赖：`npm install puppeteer-core puppeteer-extra puppeteer-extra-plugin-stealth`
2. 配置浏览器路径：`CHROMIUM_PATH=/你的/ungoogled-chromium/路径`（示例：`/Applications/Chromium.app/Contents/MacOS/Chromium`）
3. 配置目标链接：将要处理的支付页写入 `checkout_urls.txt`（一行一个，`#` 为注释）
4. 运行：`node automation.js`

可选环境变量：
- `HEADLESS=true`（默认 false，便于观察）
- `USER_AGENT`、`ACCEPT_LANGUAGE`：自定义指纹
- `CARD_NUMBER`、`CARD_EXP`、`CARD_CVC`、`BILLING_NAME`、`BILLING_EMAIL`：自定义测试数据

脚本特性：
- 启用 stealth 插件，启动时注入 `--fingerprint=<seed>` 以匹配本项目浏览器。
- 自动寻找安全 iframe，分别填写卡号、有效期、CVC；姓名和邮箱在主页面填写。
- 引入随机鼠标移动、滚动与 2-10 秒随机延迟，模拟真人操作。
- 支持批量链接，提交后等待跳转或成功提示。

## 用户交流

扫码加入QQ群与其他用户交流

<img src="qqgroup.png" alt="QQ群二维码" width="300">

如果您需要Chrome定制开发服务或寻找定制开发机会，请加开发定制群 (群号 1055930761)

## 赞助商

### Thordata

可靠且高性价比的代理服务提供商，为企业和开发者提供稳定、高效、合规的全球代理IP服务。

**优惠**：注册即送1GB住宅代理试用和2000次SERP API调用。
- 邀请码：`HQI30H2P`

🔗 [立即注册](https://dashboard.thordata.com/zh/register?invitation_code=HQI30H2P)

### IPFly

性价比高、IP质量好、7x24客服的IP服务商。

**优惠**：通过专属链接注册可享全场9折。
- 折扣码：`adryfish`
- 邀请码：`9A2WLGX9`

🔗 [立即注册](https://ipfly.net/activity/OUEyV0xHWDk6TFZKOVhYQzM5NQ==)


## Credits

 * [Ungoogled Chromium](https://github.com/ungoogled-software/ungoogled-chromium)

 ## License

BSD-3-clause. See [LICENSE](LICENSE)
