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

const MENU_TEXT = {
  zh: {
    selection: '询问 DeepSeek：“%s”',
    summarize: '用 DeepSeek 总结此页',
    open: '打开 DeepSeek 助手',
    actionTitle: '打开 DeepSeek 助手',
  },
  en: {
    selection: 'Ask DeepSeek about “%s”',
    summarize: 'Summarize this page with DeepSeek',
    open: 'Open DeepSeek Assistant',
    actionTitle: 'Open DeepSeek Assistant',
  },
};

function resolveMenuLanguage(setting) {
  if (setting === 'zh' || setting === 'en') return setting;
  let ui = '';
  try {
    ui = chrome.i18n?.getUILanguage?.() || '';
  } catch {
    ui = '';
  }
  return String(ui).toLowerCase().startsWith('zh') ? 'zh' : 'en';
}

async function currentMenuLanguage() {
  try {
    const stored = await chrome.storage.local.get('settings');
    return resolveMenuLanguage(stored?.settings?.language);
  } catch {
    return resolveMenuLanguage('auto');
  }
}

chrome.sidePanel
  .setPanelBehavior({ openPanelOnActionClick: true })
  .catch(() => {
    // Older Edge builds: the action click will simply not open the panel.
  });

chrome.runtime.onInstalled.addListener(() => {
  // Create menus immediately with the browser language, then refine them with
  // the in-app language once settings have been read.
  createMenus(resolveMenuLanguage('auto'));
  refreshMenus();
});

chrome.runtime.onStartup.addListener(() => {
  chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true }).catch(() => {});
  createMenus(resolveMenuLanguage('auto'));
  refreshMenus();
});

chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== 'local' || !changes.settings) return;
  const previous = resolveMenuLanguage(changes.settings.oldValue?.language);
  const next = resolveMenuLanguage(changes.settings.newValue?.language);
  if (previous !== next) refreshMenus();
});

async function refreshMenus() {
  const language = await currentMenuLanguage();
  createMenus(language);
  try {
    await chrome.action.setTitle({
      title: (MENU_TEXT[language] || MENU_TEXT.en).actionTitle,
    });
  } catch {
    // ignore
  }
}

function createMenus(language) {
  const text = MENU_TEXT[language] || MENU_TEXT.en;
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({
      id: MENU.selection,
      title: text.selection,
      contexts: ['selection'],
    });
    chrome.contextMenus.create({
      id: MENU.summarize,
      title: text.summarize,
      contexts: ['page'],
    });
    chrome.contextMenus.create({
      id: MENU.open,
      title: text.open,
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
