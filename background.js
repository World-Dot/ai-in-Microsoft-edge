/**
 * Background service worker.
 * Responsibilities:
 *  - open the side panel from the toolbar / keyboard shortcut / context menu
 *  - receive "ask about selection" requests from content scripts
 *  - hand a small pending action to the side panel
 */

const MENU = {
  selection: 'dsh-ask-selection',
  summarize: 'dsh-summarize-page',
  open: 'dsh-open-assistant',
};

const SESSION_KEY = 'pendingAction';

chrome.sidePanel
  .setPanelBehavior({ openPanelOnActionClick: true })
  .catch(() => {
    // Older Edge builds: the action click will simply not open the panel.
  });

chrome.runtime.onInstalled.addListener(() => {
  createMenus();
});

chrome.runtime.onStartup.addListener(() => {
  chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true }).catch(() => {});
});

function createMenus() {
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({
      id: MENU.selection,
      title: '询问 DeepSeek：“%s”',
      contexts: ['selection'],
    });
    chrome.contextMenus.create({
      id: MENU.summarize,
      title: '用 DeepSeek 总结此页',
      contexts: ['page'],
    });
    chrome.contextMenus.create({
      id: MENU.open,
      title: '打开 DeepSeek 助手',
      contexts: ['page'],
    });
  });
}

function createId() {
  if (globalThis.crypto?.randomUUID) return crypto.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

async function storePending(pending) {
  await chrome.storage.session.set({
    [SESSION_KEY]: {
      ...pending,
      id: createId(),
      ts: Date.now(),
    },
  });
}

async function openPanel(windowId) {
  try {
    const options = typeof windowId === 'number' ? { windowId } : {};
    await chrome.sidePanel.open(options);
    return true;
  } catch (error) {
    console.warn('[DeepSeek 助手] 无法自动打开侧边栏：', error);
    return false;
  }
}

async function showPendingBadge() {
  try {
    await chrome.action.setBadgeBackgroundColor({ color: '#4D6BFE' });
    await chrome.action.setBadgeText({ text: '1' });
  } catch {
    // ignore
  }
}

async function clearPendingBadge() {
  try {
    await chrome.action.setBadgeText({ text: '' });
  } catch {
    // ignore
  }
}

chrome.contextMenus.onClicked.addListener((info, tab) => {
  handleContextMenu(info, tab).catch((error) => {
    console.warn('[DeepSeek 助手] 右键菜单处理失败：', error);
  });
});

async function handleContextMenu(info, tab) {
  const windowId = tab?.windowId;
  let pending = null;

  if (info.menuItemId === MENU.selection) {
    const text = String(info.selectionText || '').slice(0, 8000);
    if (!text.trim()) return;
    pending = {
      type: 'selection',
      text,
      page: { title: tab?.title || '', url: info.pageUrl || '' },
      tabId: tab?.id,
    };
  } else if (info.menuItemId === MENU.summarize) {
    pending = {
      type: 'summarize',
      page: { title: tab?.title || '', url: info.pageUrl || '' },
      tabId: tab?.id,
    };
  } else if (info.menuItemId === MENU.open) {
    pending = {
      type: 'open',
      page: { title: tab?.title || '', url: info.pageUrl || '' },
      tabId: tab?.id,
    };
  } else {
    return;
  }

  // Start the storage write and call sidePanel.open() in the same task so the
  // user gesture is still valid. The panel listens for the storage change, so
  // it will pick the pending action up even if it opens a moment earlier.
  const storing = storePending(pending);
  const opened = await openPanel(windowId);
  try {
    await storing;
  } catch (error) {
    console.warn('[DeepSeek 助手] 暂存动作失败：', error);
  }

  if (!opened) await showPendingBadge();
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.type === 'OPEN_WITH_SELECTION') {
    handleOpenWithSelection(message, sender)
      .then(sendResponse)
      .catch((error) => {
        console.warn('[DeepSeek 助手] 划词请求失败：', error);
        sendResponse({ ok: false, error: String(error?.message || error) });
      });
    return true;
  }

  if (message?.type === 'PENDING_CONSUMED') {
    clearPendingBadge();
    sendResponse({ ok: true });
    return false;
  }

  return false;
});

async function handleOpenWithSelection(message, sender) {
  const tab = sender.tab;
  if (!tab?.id) return { ok: false, error: 'no-tab' };

  const text = String(message.text || '').slice(0, 8000);
  if (!text.trim()) return { ok: false, error: 'empty-selection' };

  const storing = storePending({
    type: 'selection',
    text,
    page: {
      title: message.page?.title || tab.title || '',
      url: message.page?.url || tab.url || '',
    },
    tabId: tab.id,
  });

  const opened = await openPanel(tab.windowId);
  try {
    await storing;
  } catch (error) {
    console.warn('[DeepSeek 助手] 暂存划词失败：', error);
  }

  if (!opened) await showPendingBadge();
  return { ok: true, opened };
}
