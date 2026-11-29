# DeepSeek Browser Assistant · DeepSeek 浏览器助手

<p align="center">
  <img src="icons/icon128.png" width="88" height="88" alt="DeepSeek Browser Assistant">
</p>

<p align="center">
  <strong>A DeepSeek AI assistant built into the Microsoft Edge side panel<br>内置于 Microsoft Edge 侧边栏的 DeepSeek AI 助手</strong>
</p>

<p align="center">
  <a href="#english">English</a> · <a href="#中文">中文</a>
</p>

> Product ideas are inspired by [HoppouAI/OctoBrowser](https://github.com/HoppouAI/OctoBrowser). OctoBrowser is an Electron-based standalone browser; this project is a **Manifest V3 Edge extension** with no build step and no runtime dependencies.
>
> 产品形态参考了 [HoppouAI/OctoBrowser](https://github.com/HoppouAI/OctoBrowser) 的 AI 侧边栏思路。OctoBrowser 是基于 Electron 的独立浏览器；本项目是 **Manifest V3 Edge 扩展**，零依赖、零构建，加载解压目录即可使用。

---

<a id="english"></a>

## English

### Overview

DeepSeek Browser Assistant brings the DeepSeek open-platform models into the native Microsoft Edge side panel. It can read the current page, explain selected text, search the web, and analyze your browsing history when you explicitly ask it to. The UI supports **Chinese / English**.

- Models: `deepseek-flash`, `deepseek-v4-pro` (custom model names supported)
- Streaming responses, visible reasoning, citations
- Zero build: plain HTML / CSS / JavaScript
- Data stays local by default

### Features

- **Native Edge side panel** — open from the toolbar or with `Ctrl+Shift+Y`.
- **Streaming chat** — stop, regenerate, copy messages, copy code.
- **Deep thinking** — collapsible reasoning with low / high / max effort.
- **Current-page context** — one-click extraction of the main article text, with navigation, footers, sidebars, and ads removed.
- **Ask about selected text** — a floating “Ask DeepSeek” button plus a right-click menu.
- **Web search and page reading** — DeepSeek's built-in `deepseek_web_search` and `deepseek_read_url`, with citations.
- **Browsing-history analysis (new)** — click the clock button in the composer to attach browser history for the last 24 hours, 7 days, 30 days, or all time. Choose up to 100 / 300 / 500 entries.
- **Bilingual UI (new)** — Settings → Appearance → Language. Follow the browser, use Chinese, or use English. The selection pill, context menus, and action title follow the setting.
- **Multi-chat history** — local storage, search, switch, delete one, clear all, export JSON.
- **Settings** — API key, API endpoint, model, reasoning effort, page-context length, browsing-history range and cap, theme, language, system prompt, connection test.
- **Light / dark / system theme**.

### Screenshots

| Welcome (English UI) | Chat with page + history context |
| --- | --- |
| <img src="screenshots/en-welcome.png" width="420" alt="English welcome"> | <img src="screenshots/en-chat.png" width="420" alt="English chat"> |

| Settings: models and generation | Settings: browsing history and language |
| --- | --- |
| <img src="screenshots/en-settings.png" width="420" alt="English settings"> | <img src="screenshots/en-settings-history.png" width="420" alt="English history and language settings"> |

### Install

1. Open Edge and go to `edge://extensions/`.
2. Enable **Developer mode**.
3. Click **Load unpacked** and select this project folder (the folder containing `manifest.json`).
4. Pin **DeepSeek Browser Assistant** to the toolbar.
5. Click the toolbar icon or press `Ctrl+Shift+Y` to open the side panel.

> Microsoft Edge 114 or later is required (`chrome.sidePanel`).

### Get and configure an API key

1. Sign in at the [DeepSeek Platform](https://platform.deepseek.com/).
2. Create a key on the **API Keys** page (it looks like `sk-...`).
3. Make sure your account has credit.
4. Open the side panel → Settings (sliders icon) → paste the key → choose a model → **Test connection** → **Save settings**.

### Usage

#### Chat

Type a question and press `Enter` to send; `Shift+Enter` inserts a newline. The send button becomes a stop button while a response is streaming.

#### Current page

Click the **book** button in the composer to attach the current page's main text. A page-context chip appears above the composer. Click the book button again or the chip's `×` to remove it.

#### Selected text

Select text on a page and click **Ask DeepSeek** in the floating pill, or use the right-click menu. The selection is added to your next message.

#### Browsing history (new)

1. Click the **clock** button in the composer. The extension reads browsing history for the configured range and attaches it to the current chat.
2. A chip such as “Browsing history · Last 7 days · 128 items” appears above the composer.
3. Every subsequent question in that chat includes the attached history until you remove the chip with `×`.
4. The **Analyze browsing history** card on the welcome screen reads history and sends an analysis prompt automatically.

Settings: **Settings → Browsing history**

- **Range**: last 24 hours, last 7 days, last 30 days, or all history.
- **Max items**: 100, 300, or 500 (default 300).
- “All history” is still limited by the max-items cap; the chip shows “(truncated)” when the cap is reached.
- Entries are deduplicated by URL, sorted by last visit, and include visit counts plus a top-sites summary.

Privacy: history is read **only** when you click the clock button or the “Analyze browsing history” card. Nothing is read in the background. Attached history is stored in the chat and sent to DeepSeek with messages until you remove it or clear the chat. Browsing history can contain sensitive URLs — review the range and cap before attaching.

#### Web search and deep thinking

- **Globe button**: toggles web search (on by default). The model can use DeepSeek's server-side search and page reading; answers show sources at the bottom.
- **Brain button**: toggles deep thinking. The reasoning is shown in a collapsible block above the answer; effort is configured in Settings.

#### Chat history

Click the **clock** icon in the header to search, switch, delete chats, or clear everything. Settings also lets you export chat history as JSON (API key excluded, attached browsing-history context included).

#### UI language (new)

**Settings → Appearance → Language**

- **Follow browser** — choose Chinese or English based on Edge's UI language.
- **Chinese** / **English** — pin the side-panel language.

Click **Save settings**; the side panel reloads. If you have not customized the system prompt, the default prompt switches to the selected language; a customized prompt is preserved. The model's answer language is still determined by your question. The extension's name and description in Edge's extension manager use the browser UI language via `_locales`.

#### Shortcuts

| Action | Shortcut |
| --- | --- |
| Open / focus side panel | `Ctrl+Shift+Y` (macOS: `Command+Shift+Y`) |
| Send | `Enter` |
| New line | `Shift+Enter` |
| Close settings / chat history | `Esc` |

Change shortcuts at `edge://extensions/shortcuts`.

### Data and privacy

- **API key** stays in `chrome.storage.local` on this device and is sent only to the configured DeepSeek endpoint.
- **Page content** is read and sent only when you click the book button, a summary card, or the selection/right-click actions.
- **Selected text** is sent only when you trigger the pill or the context menu.
- **Browsing history** is read only when you click the clock button or the “Analyze browsing history” card. Attached entries are stored in the chat and sent to DeepSeek with that chat's messages until removed.
- **Chats** stay on this device; up to 50 conversations are kept.
- **No analytics, telemetry, or third-party scripts.**
- Exported JSON excludes the API key but includes chats and their browsing-history context.
- API requests go directly to the configured DeepSeek endpoint (default `https://api.deepseek.com`).

The API key is stored in plaintext in extension storage; be careful on shared machines. Large attached history increases token usage.

See [PRIVACY.md](PRIVACY.md) for details.

### Permissions

| Permission | Why |
| --- | --- |
| `sidePanel` | Host the assistant in the Edge side panel |
| `storage` | Save settings, chats, and pending selection actions locally |
| `contextMenus` | Right-click actions for selected text and pages |
| `clipboardWrite` | Copy answers and code |
| `history` | Read browser history **only** when you click the history button (`chrome.history.search`) |
| `https://*.deepseek.com/*` | Call the DeepSeek API |
| Optional host permissions | Requested only if you change the API endpoint to a custom domain |
| Content scripts (http/https) | Extract page text and show the “Ask DeepSeek” pill |

The extension does **not** request the `tabs` permission and cannot enumerate your tabs or history in the background. History access goes through the explicit `history` permission and is triggered by user action.

### How it works and file layout

```text
manifest.json              MV3 config: side panel, shortcut, menus, history permission, _locales
background.js              Service worker: panel opening, menus, language-aware menu titles, pending actions
content/selection.js       Page extraction + selection pill (Chinese/English)
sidepanel.html             Side-panel markup
sidepanel.css              Light/dark responsive styles
sidepanel.js               Chat, streaming UI, settings, history, language
lib/api.js                 DeepSeek Chat Completions client (SSE, errors)
lib/history.js             chrome.history pagination, dedupe, stats, caps
lib/i18n.js                Chinese source strings → English translations, static DOM translation
lib/markdown.js            Safe dependency-free Markdown renderer
lib/storage.js             Defaults, system prompts, chrome.storage helpers
_locales/en/messages.json  Localized extension name/description
_locales/zh_CN/messages.json
icons/                     Extension icons
screenshots/               README images
README.md / PRIVACY.md
```

Request shape:

```json
{
  "model": "deepseek-flash",
  "messages": [
    { "role": "system", "content": "…page context + <browsing_history>…" },
    { "role": "user", "content": "…" }
  ],
  "stream": true,
  "thinking": { "type": "enabled" },
  "reasoning_effort": "high",
  "tools": [
    { "type": "deepseek_web_search" },
    { "type": "deepseek_read_url" }
  ]
}
```

- SSE parsing handles `delta.reasoning_content`, `delta.content`, and the final chunk's `annotations`, `server_tool_calls`, and `usage`.
- Browsing history is paginated via `chrome.history.search`, deduplicated by URL, sorted by last visit, and summarized by top domains.
- Previous assistant `reasoning_content` and `server_tool_calls` are passed back for multi-turn tool continuity.
- The UI uses Chinese source strings plus an English translation table; static HTML is translated once at startup, and changing languages reloads the panel.

See the [DeepSeek API docs](https://api-docs.deepseek.com/) for exact fields.

### Differences from OctoBrowser

OctoBrowser is an **Electron browser** with the GitHub Copilot SDK and custom browser tools. This project is an **Edge extension** inspired by its AI sidebar, page summaries, page context, chat history, and themes. It differs in that:

1. It uses the DeepSeek open-platform API instead of Copilot SDK/subscriptions.
2. DeepSeek's Chat Completions API does not allow `deepseek_web_search` / `deepseek_read_url` to be mixed with custom function tools in one request. This extension prioritizes server-side web search and URL reading, so it does not offer autonomous clicking/scrolling.
3. It adds browsing-history analysis and a bilingual UI.

### Limitations

- `edge://` pages, extension-store pages, PDF viewers, and other restricted pages cannot be read.
- Page extraction is heuristic and may miss content on complex sites.
- Pages open before the extension is installed need a reload so the content script can be injected.
- “All history” is still capped by the max-items setting; the browser may also retain only a limited history period.
- Attaching a large history significantly increases token usage; lower the range or cap.
- Browsing history may contain sensitive URLs; review before attaching.
- Changing the UI language reloads the side panel; an unsent draft may be lost.
- The extension name/description in Edge's extension manager follows the browser UI language, not the in-panel language setting.
- DeepSeek ignores `temperature` and other sampling parameters in thinking mode (this extension does not expose them).
- Up to 50 chats are kept locally; saving fails with a warning if local storage is full.
- The API key is stored in plaintext; not ideal for shared devices.
- Custom `http://` API endpoints other than `localhost` / `127.0.0.1` generally cannot be granted host access; use `https://`.

### FAQ

**401 / invalid API key**  
Check that the key is complete and active; use **Test connection** in Settings.

**402 / insufficient balance**  
Add credit on the DeepSeek platform.

**429 / too many requests**  
Retry later or reduce concurrency.

**Side panel does not open**  
Use Edge 114+; make sure the extension is enabled; check for shortcut conflicts at `edge://extensions/shortcuts`.

**“Cannot read this page” from the book button**  
Reload the page first. `edge://` pages, extension stores, and some PDF pages are restricted.

**No browsing history or wrong count**  
Check the range and max-items settings. Edge's own history retention settings may limit available data. If the `history` permission was not granted at install, re-enable the extension and grant it in `edge://extensions`.

**History makes requests very large**  
Set max items to 100 or use the last 24 hours; remove the history chip when it is no longer needed.

**Language did not change**  
Click **Save settings**; the panel reloads. The extension manager name follows the browser UI language, not the in-panel setting.

**Custom API endpoint does not connect**  
Use an OpenAI-compatible base URL. The browser will request host access on first use. Non-localhost `http://` endpoints generally cannot be granted; use `https://`.

**Code changes do not take effect**  
Refresh the extension at `edge://extensions/`; reload pages for content-script changes.

### Development

There is no build step. Reload the extension after editing files.

- UI: `sidepanel.html` / `sidepanel.css` / `sidepanel.js`
- API client: `lib/api.js`
- Browsing history: `lib/history.js`
- Translations: `lib/i18n.js` (add the new Chinese string to `EN_TEXT`; static HTML is translated automatically in English mode)
- Markdown: `lib/markdown.js`
- Content script: `content/selection.js`
- Background: `background.js`
- Manifest localization: `_locales/en/`, `_locales/zh_CN/`

Debugging:

1. `edge://extensions/` → extension card → **Service Worker** for the background console.
2. Right-click the side panel → **Inspect** for side-panel DevTools.
3. Use the page DevTools to inspect the content script's isolated world.

### Credits and disclaimer

- Product inspiration: [HoppouAI/OctoBrowser](https://github.com/HoppouAI/OctoBrowser)
- Model service: [DeepSeek Platform](https://platform.deepseek.com/)
- Side-panel API: [Microsoft Edge Extensions documentation](https://learn.microsoft.com/microsoft-edge/extensions/)

This project is not affiliated with DeepSeek, Microsoft, or GitHub. Please follow DeepSeek's terms of service when using its API.

---

## 中文

### 简介

DeepSeek 浏览器助手把 DeepSeek 开放平台的模型放进 Edge 原生侧边栏。它可以直接读取当前网页、解释选中文字、联网搜索，并在你主动授权时分析浏览历史。全部界面支持 **中文 / English** 切换。

- 模型：`deepseek-flash`、`deepseek-v4-pro`（支持自定义模型名称）
- 流式输出、深度思考过程、来源引用
- 零构建：原生 HTML / CSS / JavaScript
- 数据默认只保存在本机

### 功能

- **Edge 原生侧边栏**：工具栏图标或 `Ctrl+Shift+Y` 打开。
- **流式对话**：实时输出，支持停止、重新生成、复制、复制代码。
- **深度思考**：折叠展示推理过程；强度可选低 / 高 / 最高。
- **当前网页上下文**：一键提取正文，自动去掉导航、页脚、侧栏、广告。
- **划词问 AI**：选中文字后点击「问 DeepSeek」，或使用右键菜单。
- **联网搜索与链接阅读**：使用 DeepSeek 内置 `deepseek_web_search` / `deepseek_read_url`，回答带来源。
- **浏览历史分析（本版新增）**：点击输入框旁的时钟按钮，读取指定时间范围的浏览历史并附加到对话；范围支持最近 24 小时 / 7 天 / 30 天 / 全部历史，最多可附加 100 / 300 / 500 条。
- **中英双语界面（本版新增）**：设置 → 外观 → 语言，可跟随浏览器、中文或 English；划词浮层、右键菜单和扩展名称同步适配。
- **多会话聊天历史**：本地保存、搜索、切换、单项删除、清空、导出 JSON。
- **设置**：API Key、API 地址、模型、思考强度、网页上下文长度、浏览历史范围与条数、主题、语言、系统提示词、连接测试。
- **深浅色主题**：跟随系统 / 浅色 / 深色。

### 界面预览

| 欢迎页 · 浅色 | 欢迎页 · 深色 |
| --- | --- |
| <img src="screenshots/welcome-light.png" width="420" alt="欢迎页浅色"> | <img src="screenshots/welcome-dark.png" width="420" alt="欢迎页深色"> |

| 对话（网页 + 浏览历史上下文） | 流式回答 |
| --- | --- |
| <img src="screenshots/chat-light.png" width="420" alt="对话"> | <img src="screenshots/chat-streaming.png" width="420" alt="流式回答"> |

| 设置：模型与生成 | 设置：浏览历史与语言 |
| --- | --- |
| <img src="screenshots/settings.png" width="420" alt="设置"> | <img src="screenshots/settings-history.png" width="420" alt="浏览历史与语言设置"> |

**聊天历史**

<img src="screenshots/history.png" width="420" alt="聊天历史">

### 安装

1. 打开 Edge，进入 `edge://extensions/`。
2. 开启左下角的 **开发人员模式**。
3. 点击 **加载解压缩的扩展**，选择本项目根目录（包含 `manifest.json` 的目录）。
4. 建议把「DeepSeek 浏览器助手」固定到工具栏。
5. 点击工具栏图标或按 `Ctrl+Shift+Y` 打开侧边栏。

> 需要 Microsoft Edge 114 或更高版本（`chrome.sidePanel`）。

### 获取并配置 API Key

1. 访问 [DeepSeek 开放平台](https://platform.deepseek.com/) 并登录。
2. 在 **API Keys** 页面创建一个 Key（形如 `sk-...`）。
3. 确认账户有可用余额。
4. 打开侧边栏 → 设置（滑块图标）→ 粘贴 API Key → 选择模型 → **测试连接** → **保存设置**。

### 使用

#### 普通对话

输入问题，`Enter` 发送，`Shift+Enter` 换行。生成过程中发送按钮会变成停止按钮。

#### 当前网页

点击输入框左侧的 **书本图标**，把当前网页正文附加到对话。底部会出现网页上下文标签；再次点击书本图标或标签上的 `×` 可移除。

#### 划词提问

在网页中选中文字，点击浮出的 **问 DeepSeek**；或右键选择 **询问 DeepSeek**。选中内容会进入下一条消息。

#### 浏览历史（新增）

1. 点击输入框左侧的 **时钟图标**，扩展会读取当前设置范围内的浏览历史并附加到当前对话。
2. 输入框上方会出现例如「浏览历史 · 最近 7 天 · 128 条」的标签。
3. 之后本对话的每条问题都会携带这份浏览历史上下文，直到你点击标签上的 `×` 移除。
4. 欢迎页的 **分析浏览历史** 卡片会自动读取历史并发送一条分析请求。

设置位置：**设置 → 浏览历史**

- **读取范围**：最近 24 小时 / 最近 7 天 / 最近 30 天 / 全部历史。
- **最多附加条数**：100 / 300 / 500 条（默认 300）。
- **全部历史** 仍受「最多附加条数」限制；达到上限时标签会显示「（已截取）」。
- 扩展按最近访问时间倒序，去重 URL，并附带访问次数与主要网站统计。

隐私说明：浏览历史**只在你点击时钟按钮或「分析浏览历史」时读取**，不会在后台读取；附加后会随消息发送给 DeepSeek，直到你移除标签或清空对话。浏览历史可能包含敏感信息，请先确认范围与条数。

#### 联网搜索与深度思考

- **地球图标**：开关联网搜索（默认开启）。模型会按需使用 DeepSeek 内置搜索和网页阅读，回答底部显示参考来源。
- **大脑图标**：开关深度思考；推理过程会折叠显示在回答上方。强度在设置中调整。

#### 聊天历史

点击顶部 **时钟图标**：搜索、切换、删除对话，或清空全部聊天记录。设置页可将历史导出为 JSON（不含 API Key，但会包含对话中的浏览历史上下文）。

#### 界面语言（新增）

**设置 → 外观 → 语言**

- **跟随浏览器**：按 Edge 的界面语言自动选择中文或 English。
- **中文** / **English**：固定界面语言。

点击 **保存设置** 后侧边栏会重新加载。如果你没有自定义系统提示词，默认提示词会切换到对应语言；如果已经自定义，则保持你的内容。模型回答的语言仍由你的提问决定。Edge 扩展管理器中的扩展名称/描述由 `_locales` 按浏览器 UI 语言显示。

#### 快捷键

| 操作 | 快捷键 |
| --- | --- |
| 打开 / 聚焦侧边栏 | `Ctrl+Shift+Y`（macOS：`Command+Shift+Y`） |
| 发送 | `Enter` |
| 换行 | `Shift+Enter` |
| 关闭设置 / 历史 | `Esc` |

可在 `edge://extensions/shortcuts` 中修改。

### 数据与隐私

- **API Key** 只保存在本机 `chrome.storage.local`，不会发送到 DeepSeek 以外的服务器。
- **网页内容** 只在你点击书本图标、总结卡片或划词/右键时读取并发送。
- **选中文字** 只在你触发划词按钮或右键菜单时发送。
- **浏览历史** 只在你点击时钟按钮或「分析浏览历史」卡片时读取；附加的记录保存在当前对话中，并随该对话的消息发送给 DeepSeek，直到移除。
- **聊天记录** 保存在本机，最多保留最近 50 个会话。
- **无统计分析、无第三方脚本。**
- 导出的 JSON 不包含 API Key，但会包含对话和浏览历史上下文。
- API 请求直接发往你配置的 DeepSeek API 地址（默认 `https://api.deepseek.com`）。

注意：API Key 在扩展存储中是明文保存的；共享设备请谨慎使用。浏览历史上下文可能很大，附加多条记录会增加 token 消耗。

更完整的说明见 [PRIVACY.md](PRIVACY.md)。

### 权限说明

| 权限 | 用途 |
| --- | --- |
| `sidePanel` | 在 Edge 侧边栏显示助手 |
| `storage` | 本地保存设置、聊天记录和待处理划词动作 |
| `contextMenus` | 网页右键菜单「询问 DeepSeek」/「总结此页」 |
| `clipboardWrite` | 复制回答和代码 |
| `history` | **仅在你点击浏览历史按钮时**通过 `chrome.history.search` 读取历史 |
| `https://*.deepseek.com/*` | 调用 DeepSeek API |
| 可选主机权限 | 把 API 地址改为自定义域名时按需申请 |
| 内容脚本（http/https） | 提取网页正文；选中文字时显示「问 DeepSeek」 |

扩展**没有**申请 `tabs` 权限，不能读取全部标签页或浏览记录；浏览历史只能通过 `history` 权限显式查询，并且只在用户操作时调用。

### 工作原理与文件结构

```text
manifest.json              MV3 配置：侧边栏、快捷键、右键菜单、history 权限、_locales
background.js              Service Worker：打开侧边栏、右键菜单、按语言更新菜单、暂存划词动作
content/selection.js       内容脚本：网页正文提取、划词浮层（中英双语）
sidepanel.html             侧边栏结构
sidepanel.css              侧边栏样式（浅色 / 深色 / 响应式）
sidepanel.js               侧边栏交互：会话、流式渲染、设置、历史、语言
lib/api.js                 DeepSeek Chat Completions 客户端（SSE 流式、错误处理）
lib/history.js             chrome.history 分页读取、去重、统计、条数上限
lib/i18n.js                中文源字符串 → 英文翻译、静态 DOM 翻译
lib/markdown.js            无依赖的安全 Markdown 渲染器
lib/storage.js             默认设置、系统提示词、chrome.storage 封装
_locales/en/messages.json  扩展名称/描述的英文版本
_locales/zh_CN/messages.json
icons/                     扩展图标
screenshots/               README 截图
README.md / PRIVACY.md
```

请求示例（由 `lib/api.js` 发起）：

```json
{
  "model": "deepseek-flash",
  "messages": [
    { "role": "system", "content": "…页面上下文 + <browsing_history>…" },
    { "role": "user", "content": "…" }
  ],
  "stream": true,
  "thinking": { "type": "enabled" },
  "reasoning_effort": "high",
  "tools": [
    { "type": "deepseek_web_search" },
    { "type": "deepseek_read_url" }
  ]
}
```

- 流式解析 `delta.reasoning_content`、`delta.content`；最后一块携带 `annotations`、`server_tool_calls`、`usage`。
- 浏览历史由 `chrome.history.search` 分页读取，按最近访问时间倒序、URL 去重，并计算主要网站与访问次数。
- 后续请求会把历史助手消息的 `reasoning_content` 与 `server_tool_calls` 原样带回。
- 界面语言采用「中文源字符串 → 英文翻译表」的方式；静态 HTML 在启动时翻译一次，切换语言后重新加载侧边栏。

详细 API 字段以 [DeepSeek API 文档](https://api-docs.deepseek.com/) 为准。

### 与 OctoBrowser 的差异

OctoBrowser 是内置 GitHub Copilot SDK 的 **Electron 浏览器**，AI 可以调用自定义浏览器工具。本项目是 **Edge 扩展**，参考了它的 AI 侧边栏、网页摘要、页面上下文、历史记录和主题设计，但：

1. 模型改为 DeepSeek 开放平台 API，不再依赖 Copilot SDK / 订阅。
2. 不使用自定义浏览器操作工具：DeepSeek 的 Chat Completions 不允许把 `deepseek_web_search` / `deepseek_read_url` 与自定义函数工具放在同一次请求中。本项目优先保留服务端联网搜索与链接阅读，因此没有实现「让 AI 自动点击网页」的代理。
3. 新增浏览历史分析与中英双语支持。

### 已知限制

- 无法读取 `edge://` 页面、扩展商店页面、PDF 阅读器等受限页面。
- 网页正文提取是通用启发式算法，对复杂站点可能不完美。
- 扩展安装前已打开的页面需要刷新一次，内容脚本才会注入。
- 浏览历史的「全部历史」仍受最多附加条数限制；浏览器自身也可能只保留有限时长的历史。
- 附加大量浏览历史会显著增加 token 消耗，建议按需选择范围与条数。
- 浏览历史可能包含敏感 URL；附加后请确认再发送。
- 切换界面语言后侧边栏会重载，未发送的输入草稿可能丢失。
- 扩展在 Edge 管理器中的名称/描述跟随浏览器 UI 语言，而不是侧边栏内的语言设置。
- 深度思考模式下 DeepSeek 不接受 `temperature` 等采样参数（本扩展未暴露这些参数）。
- 本地聊天记录最多 50 个会话；浏览器存储空间不足时会提示保存失败。
- API Key 为本地明文存储，不适合共享设备。
- 自定义 API 地址若使用非 `https` 域名，除 `localhost` / `127.0.0.1` 外需要单独授予权限。

### 常见问题

**提示 401 / API Key 无效**  
检查 Key 是否完整、是否过期；在设置页点击「测试连接」。

**提示 402 / 余额不足**  
前往 DeepSeek 开放平台充值。

**提示 429 / 请求过于频繁**  
稍后重试，或降低并发。

**侧边栏没有打开**  
确认 Edge 版本 ≥ 114；扩展已启用；到 `edge://extensions/shortcuts` 检查快捷键是否冲突。

**书本图标提示无法读取页面**  
先刷新网页；`edge://`、扩展商店和部分 PDF 页面无法读取。

**没有浏览历史 / 条数不对**  
检查设置中的读取范围与最多条数；Edge 的历史设置可能限制了保留时间；首次安装时若未授予 `history` 权限，需要在 `edge://extensions` 中重新启用扩展并授予权限。

**附加浏览历史后 token 消耗很高**  
把「最多附加条数」改为 100，或把范围改为最近 24 小时；移除不用的浏览历史标签。

**切换语言后界面没变**  
必须在设置中点击「保存设置」；界面会重新加载。扩展管理器里的名称由浏览器 UI 语言决定，不随侧边栏设置变化。

**自定义 API 地址无法连接**  
确认是 OpenAI 兼容基地址；首次使用会请求该域名权限。除 localhost 外的 `http://` 地址通常无法授权，建议使用 `https://`。

**修改代码后没有生效**  
到 `edge://extensions/` 刷新扩展；内容脚本所在的网页需要刷新。

### 开发

项目没有构建步骤，修改文件后刷新扩展即可。

- 主界面：`sidepanel.html` / `sidepanel.css` / `sidepanel.js`
- API 客户端：`lib/api.js`
- 浏览历史：`lib/history.js`
- 双语文案：`lib/i18n.js`（新增中文文案后，在 `EN_TEXT` 中添加对应英文；静态 HTML 会在英文模式下自动替换）
- Markdown：`lib/markdown.js`
- 内容脚本：`content/selection.js`
- 后台：`background.js`
- 清单本地化：`_locales/en/`、`_locales/zh_CN/`

调试建议：

1. `edge://extensions/` → 扩展卡片 → **Service Worker** 打开后台调试器；
2. 右键侧边栏 → **检查** 打开侧边栏 DevTools；
3. 在网页 DevTools 中检查内容脚本的隔离环境。

### 致谢与声明

- 产品灵感：[HoppouAI/OctoBrowser](https://github.com/HoppouAI/OctoBrowser)
- 模型服务：[DeepSeek 开放平台](https://platform.deepseek.com/)
- 侧边栏 API：[Microsoft Edge Extensions 文档](https://learn.microsoft.com/microsoft-edge/extensions/)

本项目不是 DeepSeek、Microsoft 或 GitHub 的官方产品。使用 DeepSeek API 时请遵守其服务条款。
