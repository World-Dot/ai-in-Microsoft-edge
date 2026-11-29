# DeepSeek 浏览器助手

<p align="center">
  <img src="icons/icon128.png" width="88" height="88" alt="DeepSeek 浏览器助手图标">
</p>

<p align="center">
  <strong>把 DeepSeek 直接放进 Microsoft Edge 侧边栏的 AI 助手</strong>
</p>

一个基于 **Manifest V3** 的 Edge 扩展：接入 DeepSeek 开放平台 API Key，在浏览器原生侧边栏里对话、阅读当前网页、划词提问，并使用 DeepSeek 内置的联网搜索与网页阅读能力。

> 产品形态参考了 [HoppouAI/OctoBrowser](https://github.com/HoppouAI/OctoBrowser) 的 AI 侧边栏思路。OctoBrowser 本身是基于 Electron 的独立浏览器；本项目是纯 Edge 扩展，**零依赖、零构建**，加载解压目录即可使用。

---

## 功能

- **Edge 原生侧边栏**：点击工具栏图标或按 `Ctrl+Shift+Y` 打开，聊天常驻在网页右侧。
- **流式对话**：实时显示回答；支持停止生成、重新生成、复制。
- **深度思考**：展示 DeepSeek 的推理过程（可折叠），思考强度可选低 / 高 / 最高。
- **网页上下文**：一键提取当前网页正文（自动去掉导航、页脚、侧栏、广告），用于总结、提问、翻译。
- **划词问 AI**：在网页中选中文字，点击浮出的「问 DeepSeek」，选中内容自动带入侧边栏。
- **右键菜单**：选中文字后「询问 DeepSeek」，或对整页「用 DeepSeek 总结此页」。
- **联网搜索与链接阅读**：使用 DeepSeek 内置的 `deepseek_web_search` / `deepseek_read_url` 服务端工具，回答附带来源链接。
- **多会话历史**：会话本地保存，支持搜索、切换、单条删除、全部清空、导出 JSON。
- **个性化设置**：API Key、API 地址、模型（`deepseek-flash` / `deepseek-v4-pro` / 自定义）、系统提示词、网页上下文长度、主题（跟随系统 / 浅色 / 深色）。
- **连接自检**：设置页可测试 API Key 是否可用。
- **纯原生实现**：HTML + CSS + JavaScript，无 npm、无打包、无第三方运行时依赖。

## 界面预览

| 欢迎页 · 浅色 | 对话与思考过程 |
| --- | --- |
| ![欢迎页](screenshots/welcome-light.png) | ![对话](screenshots/chat-light.png) |

| 欢迎页 · 深色 | 流式回答与来源 |
| --- | --- |
| ![深色欢迎页](screenshots/welcome-dark.png) | ![流式回答](screenshots/chat-streaming.png) |

| 设置 | 历史记录 |
| --- | --- |
| ![设置](screenshots/settings.png) | ![历史](screenshots/history.png) |

---

## 安装

### 1. 加载扩展

1. 打开 Edge，进入 `edge://extensions/`。
2. 打开左下角的 **开发人员模式**。
3. 点击 **加载解压缩的扩展**，选择本项目根目录（包含 `manifest.json` 的目录）。
4. 建议把「DeepSeek 浏览器助手」固定到工具栏。
5. 点击工具栏图标，或按 `Ctrl+Shift+Y` 打开侧边栏。

> 需要 Microsoft Edge 114 或更高版本（`chrome.sidePanel` 能力）。

### 2. 获取 DeepSeek API Key

1. 访问 [DeepSeek 开放平台](https://platform.deepseek.com/) 并登录。
2. 在 **API Keys** 页面创建一个 Key（形如 `sk-...`）。
3. 确认账户有可用余额。DeepSeek 按 token 计费，具体价格以官方文档为准。

### 3. 配置扩展

1. 点击侧边栏右上角的 **设置**（滑块图标）。
2. 粘贴 API Key。
3. 选择模型：
   - `deepseek-flash`：极速，适合日常问答和网页总结；
   - `deepseek-v4-pro`：旗舰，适合更复杂的推理。
4. 点击 **测试连接**，看到「连接成功」后点击 **保存设置**。

---

## 使用

### 普通对话

在底部输入框输入问题，按 `Enter` 发送，`Shift+Enter` 换行。生成过程中发送按钮会变成停止按钮。

### 阅读当前网页

- 点击输入框左下角的 **书本图标**，把当前网页正文附加到对话。
- 侧边栏顶部会显示「正在参考网页：…」，底部会出现网页上下文标签。
- 再次点击书本图标或标签上的 `×` 可移除上下文。
- 网页内容长度可在设置中调整（默认约 15,000 字符）。

### 划词提问

1. 在任意网页中选中一段文字。
2. 点击浮出的 **问 DeepSeek** 按钮。
3. 侧边栏会带入选中内容，输入你的问题即可。

也可以右键选中文字，选择 **询问 DeepSeek：“…”**。

### 一键总结

- 欢迎页的 **总结此页** / **提炼要点** 卡片；
- 或在网页中右键，选择 **用 DeepSeek 总结此页**。

### 联网搜索

输入框左下角的 **地球图标** 控制本轮是否开启联网搜索（默认开启）。开启后：

- 模型会根据问题自行决定是否搜索；
- 搜索和网页阅读在 DeepSeek 服务端执行；
- 回答底部的「参考来源」会列出引用链接，并显示「联网搜索 × N」标记。

### 深度思考

输入框左下角的 **大脑图标** 控制深度思考。开启后，回答上方会出现可折叠的「思考过程」。思考强度在设置中调整。

### 历史记录

点击顶部的 **时钟图标**：

- 查看 / 搜索历史会话；
- 点击切换会话；
- 悬停会话后点击垃圾桶删除；
- 右上角 **清空** 删除全部会话。

设置页的 **数据** 区域还可以把历史导出为 JSON（不包含 API Key）。

### 快捷键

| 操作 | 快捷键 |
| --- | --- |
| 打开 / 聚焦侧边栏 | `Ctrl+Shift+Y`（macOS：`Command+Shift+Y`） |
| 发送消息 | `Enter` |
| 换行 | `Shift+Enter` |
| 关闭设置 / 历史 | `Esc` |

快捷键可在 `edge://extensions/shortcuts` 中修改。

---

## 数据与隐私

- **API Key** 只保存在本机 `chrome.storage.local` 中，不会上传到 DeepSeek 以外的服务器。
- **网页内容** 只有在你点击书本图标、使用划词 / 右键菜单、或点击总结卡片时才会被读取并发送给 DeepSeek。
- **选中文字** 只有在你点击「问 DeepSeek」或使用右键菜单时才会发送。
- **对话历史** 保存在本机浏览器存储中，最多保留最近 50 个会话。
- **无统计、无分析、无第三方脚本**。
- 导出的 JSON 不包含 API Key。
- 所有 API 请求直接从浏览器发往你配置的 DeepSeek API 地址（默认 `https://api.deepseek.com`）。

注意：API Key 在扩展存储中是明文保存的。如果使用共享电脑，请在离开前清除扩展数据或移除 Key。

更完整的说明见 [PRIVACY.md](PRIVACY.md)。

---

## 权限说明

| 权限 | 用途 |
| --- | --- |
| `sidePanel` | 在 Edge 侧边栏中显示助手 |
| `storage` | 本地保存设置、会话历史、临时划词动作 |
| `contextMenus` | 网页右键菜单「询问 DeepSeek」/「总结此页」 |
| `clipboardWrite` | 复制回答、复制代码 |
| `host_permissions: https://*.deepseek.com/*` | 调用 DeepSeek API |
| `optional_host_permissions` | 仅当你把 API 地址改成自定义域名时，按需申请该域名的访问权限 |
| `content_scripts: http/https` | 提取当前网页正文；在选中文字时显示「问 DeepSeek」按钮 |

扩展**没有**申请 `tabs` 权限，因此无法读取你的全部浏览历史；页面标题和 URL 仅由当前页面的内容脚本在你操作时提供。

---

## 工作原理

```text
manifest.json              MV3 配置：侧边栏、快捷键、右键菜单、内容脚本
background.js              Service Worker：打开侧边栏、右键菜单、暂存划词动作
content/selection.js       内容脚本：网页正文提取 + 划词浮层
sidepanel.html             侧边栏结构
sidepanel.css              侧边栏样式（浅色 / 深色 / 响应式）
sidepanel.js               侧边栏交互：会话、流式渲染、设置、历史
lib/api.js                 DeepSeek Chat Completions 客户端（SSE 流式、错误处理）
lib/markdown.js            无依赖的安全 Markdown 渲染器
lib/storage.js             chrome.storage 封装与默认设置
icons/                     扩展图标
screenshots/               README 截图
```

请求示例（由 `lib/api.js` 发起）：

```json
{
  "model": "deepseek-flash",
  "messages": [{ "role": "system", "content": "..." }, { "role": "user", "content": "..." }],
  "stream": true,
  "thinking": { "type": "enabled" },
  "reasoning_effort": "high",
  "tools": [
    { "type": "deepseek_web_search" },
    { "type": "deepseek_read_url" }
  ]
}
```

- 流式响应解析 `delta.reasoning_content` 和 `delta.content`；
- 最后一块携带 `annotations`（引用来源）、`server_tool_calls`（联网工具调用）、`usage`；
- 后续请求会把历史助手消息的 `reasoning_content` 与 `server_tool_calls` 原样带回，保证多轮工具调用连贯。

详细字段以 [DeepSeek API 文档](https://api-docs.deepseek.com/) 为准。

---

## 与 OctoBrowser 的差异

OctoBrowser 是内置 GitHub Copilot SDK 的 **Electron 浏览器**，AI 可以调用自定义浏览器工具（打开标签页、点击、滚动、截图等）。本项目是 **Edge 扩展**，参考了它的 AI 侧边栏、网页摘要、页面上下文、历史记录和深浅色主题，但做了两点调整：

1. **模型改为 DeepSeek**：使用 DeepSeek 开放平台的 HTTP API，不再依赖 Copilot SDK / Copilot 订阅。
2. **不使用自定义浏览器操作工具**：DeepSeek 的 Chat Completions 目前不允许把 `deepseek_web_search` / `deepseek_read_url` 与自定义函数工具放在同一次请求中。本项目选择保留**服务端联网搜索与链接阅读**，因此没有实现「让 AI 自动点击网页」的代理能力。如果你更想要浏览器自动化，可以在后续版本中加入「联网 / 操作」模式切换，用自定义工具替代内置搜索。

---

## 已知限制

- 无法读取 Edge 内部页面（`edge://...`）、扩展商店页面、PDF 阅读器等受限页面。
- 网页正文提取是通用的启发式算法，对强依赖 JavaScript 渲染、大量侧栏/评论的站点可能不完美，可调大上下文长度或手动复制内容。
- 扩展安装前已经打开的页面需要刷新一次，内容脚本才会注入。
- 联网搜索是否使用、搜索结果质量由 DeepSeek 服务端决定；个别请求可能没有来源。
- 深度思考模式下 DeepSeek 不接受 `temperature` 等采样参数（本扩展也未暴露这些参数）。
- 本地历史最多保留 50 个会话；浏览器存储空间不足时保存会失败并提示。
- API Key 为本地明文存储，不适合共享设备。
- 自定义 API 地址若使用非 `https` 域名，除 `localhost` / `127.0.0.1` 外需要浏览器授予对应域名权限。

---

## 常见问题

**提示 401 / API Key 无效**

检查 Key 是否复制完整、是否已被删除或过期；在设置页点击「测试连接」。

**提示余额不足（402）**

前往 DeepSeek 开放平台充值。

**提示请求过于频繁（429）**

稍后重试，或降低并发。

**侧边栏没有打开**

确认 Edge 版本 ≥ 114；确认扩展已启用并固定到工具栏；到 `edge://extensions/shortcuts` 检查 `Ctrl+Shift+Y` 是否被其他扩展占用。

**点击书本图标提示「无法读取此页面」**

先刷新网页再试；`edge://` 页面和扩展商店页面无法读取。若仍失败，说明该页面的内容脚本被站点或浏览器策略阻止。

**划词按钮没有出现**

先在页面中选中文字；某些内置 PDF 或受保护页面不支持；也可以使用右键菜单。

**自定义 API 地址无法连接**

确认地址是 OpenAI 兼容的 `.../chat/completions` 基地址；首次使用时会弹出域名访问权限请求。非 localhost 的 `http://` 地址通常无法获得权限，建议使用 `https://`。

**修改代码后没有生效**

到 `edge://extensions/` 点击扩展卡片上的刷新按钮；已打开页面的内容脚本需要刷新页面。

---

## 开发

项目没有构建步骤，修改文件后刷新扩展即可。

- 主界面：`sidepanel.html` / `sidepanel.css` / `sidepanel.js`
- API 客户端：`lib/api.js`（流式 SSE、错误映射、连接测试）
- Markdown：`lib/markdown.js`（先转义再渲染，仅允许 http/https 链接）
- 页面提取：`content/selection.js`
- 扩展生命周期：`background.js`

调试建议：

1. `edge://extensions/` → 扩展卡片 → **Service Worker** 链接可打开后台调试器；
2. 右键侧边栏 → **检查** 打开侧边栏 DevTools；
3. 内容脚本在网页 DevTools 的 Console 中切换到扩展的隔离环境（或使用 `edge://extensions` 的 Inspect views）。

---

## 致谢与声明

- 产品灵感：[HoppouAI/OctoBrowser](https://github.com/HoppouAI/OctoBrowser)
- 模型服务：[DeepSeek 开放平台](https://platform.deepseek.com/)
- 侧边栏 API：[Microsoft Edge Extensions 文档](https://learn.microsoft.com/microsoft-edge/extensions/)

本项目不是 DeepSeek、Microsoft 或 GitHub 的官方产品。使用 DeepSeek API 时请遵守其服务条款；在 Edge 扩展商店分发前，请自行补充隐私政策、商店素材和合规审查。
