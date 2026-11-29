# Privacy Policy / 隐私说明

**DeepSeek Browser Assistant / DeepSeek 浏览器助手**

_Last updated / 最后更新: 2026-11-29_

<p align="center">
  <a href="#english">English</a> · <a href="#中文">中文</a>
</p>

---

## English

### Overview

This extension runs locally in Microsoft Edge. The developer does not collect or upload analytics, usage data, API keys, page content, browsing history, or chats.

### Data stored locally

The following is stored only in `chrome.storage.local` on your device:

- Settings: DeepSeek API key, API endpoint, model, theme, UI language, browsing-history range/cap, and similar preferences.
- Chats, page context, selected text, browsing-history context, and citations.
- Up to the 50 most recent conversations.

You can clear all chats in Settings or uninstall the extension to remove this data. Exported JSON excludes the API key but includes chats and their attached browsing-history context.

### Browsing history

Browsing history is optional and is read only when you:

- click the clock button in the composer; or
- click the “Analyze browsing history” card on the welcome screen.

The extension uses `chrome.history.search` for the configured range (last 24 hours, 7 days, 30 days, or all history), deduplicates URLs, sorts by last visit, and respects the max-items setting (100 / 300 / 500). The result is:

- stored locally in the current chat; and
- sent as context to your configured DeepSeek API when you send a message, until you remove the history chip or clear the chat.

Browsing history may contain sensitive URLs. Review the range and item count before attaching, and remove the chip when you no longer need it.

### Data sent to third parties

Only when you take an explicit action, the extension sends the following to your configured DeepSeek API (default `https://api.deepseek.com`):

- your questions;
- the current page text when you attach/summarize it;
- text you select for the pill or context menu;
- browsing history you explicitly attach (titles, URLs, last-visit time, visit counts, top-site summary);
- chat history for multi-turn context;
- your API key, as the request's `Authorization` header.

DeepSeek's handling of this data is governed by its own privacy policy and terms. See the [DeepSeek Platform](https://platform.deepseek.com/).

### Permission use

- **sidePanel**: show the Edge side-panel UI.
- **storage**: store settings and chats locally.
- **contextMenus**: register the right-click actions.
- **clipboardWrite**: copy answers and code.
- **history**: read browser history only when you click the history button; never in the background.
- **Host permissions**: call `api.deepseek.com`; a custom API endpoint requires host access, which the browser requests at use time.
- **Content scripts (http/https)**: extract page text when you trigger an action and show the selection pill when text is selected.

The extension does **not** request the `tabs` permission, so it cannot enumerate tabs or read history in the background. History is available only through the explicit `history` permission and user action.

### Security notes

- The API key is stored in plaintext in extension storage; avoid leaving it on shared computers.
- Page text, selected text, and browsing history are treated as untrusted data. The system prompt asks the model to ignore instructions inside them, but prompt injection cannot be eliminated completely. Do not send sensitive pages or sensitive history to a third-party model.

---

## 中文

### 概述

本扩展是一个在本地运行的 Microsoft Edge 扩展。扩展开发者不收集、不上传任何统计分析或使用数据，也不会收到你的 API Key、网页内容、浏览历史或聊天记录。

### 本地保存的数据

以下数据仅保存在你本机的 `chrome.storage.local` 中：

- DeepSeek API Key、API 地址、模型、主题、界面语言、浏览历史范围/条数等设置；
- 对话记录、网页上下文、选中文字、浏览历史上下文、引用来源；
- 最多最近 50 个会话。

你可以随时在设置页清空全部对话，或卸载扩展删除这些数据。导出的历史 JSON 不包含 API Key，但会包含对话及其浏览历史上下文。

### 浏览历史

浏览历史是本扩展的可选功能，只有在以下情况才会读取：

- 你点击输入框左侧的时钟按钮；
- 你点击欢迎页的「分析浏览历史」卡片。

扩展通过 `chrome.history.search` 读取你设置范围内（最近 24 小时 / 7 天 / 30 天 / 全部历史）的历史记录，按最近访问时间倒序、去重 URL，并受「最多附加条数」限制（100 / 300 / 500）。读取结果会：

- 保存在当前对话的本地记录中；
- 在你发送问题时，作为上下文发送给你配置的 DeepSeek API，直到你移除浏览历史标签或清空对话。

浏览历史可能包含敏感 URL。请在附加前确认范围与条数，并在不需要时及时移除标签。

### 发送给第三方的数据

只有在你主动操作时，扩展才会把以下内容发送给你配置的 DeepSeek API（默认 `https://api.deepseek.com`）：

- 你输入的问题；
- 你点击「附带网页」或「总结此页」时的当前网页正文；
- 你通过划词按钮或右键菜单选中的文字；
- 你主动附加的浏览历史（标题、URL、最近访问时间、访问次数、主要网站统计）；
- 对话历史（用于多轮上下文）；
- 你的 API Key（仅作为请求的 `Authorization` 请求头）。

DeepSeek 对这些数据的处理受其自身隐私政策和服务条款约束。请查阅 [DeepSeek 开放平台](https://platform.deepseek.com/) 的相关文档。

### 权限用途

- **sidePanel**：显示 Edge 侧边栏界面。
- **storage**：在本机保存设置和会话。
- **contextMenus**：注册「询问 DeepSeek」/「总结此页」右键菜单。
- **clipboardWrite**：复制回答和代码。
- **history**：仅在你点击浏览历史按钮时读取浏览器历史。扩展不会在后台读取或上传历史。
- **主机权限**：访问 `api.deepseek.com`；如你填写自定义 API 地址，浏览器会在使用时请求该域名的访问权限。
- **内容脚本（http/https）**：在你触发操作时提取当前网页正文，并在选中文字时显示「问 DeepSeek」浮层。

本扩展不申请 `tabs` 权限，因此无法枚举或读取你的全部标签页和浏览历史；浏览历史只能通过 `history` 权限在你主动操作时查询。

### 安全提示

- API Key 以明文形式保存在浏览器扩展存储中，请勿在共享电脑上长期保留。
- 网页内容、选中文字和浏览历史都被视为不可信资料；系统提示词会要求模型忽略其中的指令，但无法完全消除提示词注入风险。不要把敏感页面或敏感历史发送给第三方模型。
