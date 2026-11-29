/**
 * Content script: page text extraction + a small "ask about selection" pill.
 * Runs in the isolated world, on http(s) pages only.
 */

(() => {
  if (window.__deepSeekAssistantLoaded) return;
  window.__deepSeekAssistantLoaded = true;

  const HOST_ID = 'deepseek-assistant-host';
  const MAX_SELECTION = 8000;
  const BLOCK_TAGS = new Set([
    'ADDRESS', 'ARTICLE', 'ASIDE', 'BLOCKQUOTE', 'DD', 'DIV', 'DL', 'DT',
    'FIELDSET', 'FIGCAPTION', 'FIGURE', 'FOOTER', 'H1', 'H2', 'H3', 'H4', 'H5',
    'H6', 'HR', 'LI', 'MAIN', 'NAV', 'OL', 'P', 'PRE', 'SECTION', 'TABLE',
    'TBODY', 'TD', 'TFOOT', 'TH', 'THEAD', 'TR', 'UL',
  ]);
  const SKIP_TAG_SELECTOR = [
    'script', 'style', 'noscript', 'template', 'svg', 'canvas', 'iframe',
    'object', 'embed', 'video', 'audio', 'button', 'input', 'select', 'textarea',
    'option', 'nav', 'footer', 'aside', 'form', 'dialog', 'link', 'meta', 'head',
  ].join(',');
  const SKIP_SELECTOR = [
    '[aria-hidden="true"]',
    '[hidden]',
    '[role="navigation"]',
    '[role="banner"]',
    '[role="contentinfo"]',
    '[role="complementary"]',
    '[role="dialog"]',
    '.visually-hidden',
    '.sr-only',
    '.screen-reader-text',
    '[class*="cookie-banner"]',
    '[class*="cookie-consent"]',
    '[id*="cookie-banner"]',
    '[id*="cookie-consent"]',
    '[class*="newsletter"]',
    '[class*="advert"]',
    '[id*="advert"]',
    '[class~="ad"]',
    '[class~="ads"]',
    '[class*="social-share"]',
    '[class*="share-buttons"]',
    '[class*="breadcrumb"]',
    `#${HOST_ID}`,
  ].join(',');

  const PILL_STRINGS = {
    zh: {
      ask: '问 DeepSeek',
      title: '让 DeepSeek 解释或回答选中内容',
      aria: '问 DeepSeek 关于选中内容',
      notice: '请点击工具栏图标',
    },
    en: {
      ask: 'Ask DeepSeek',
      title: 'Ask DeepSeek about the selected text',
      aria: 'Ask DeepSeek about the selected text',
      notice: 'Click the toolbar icon',
    },
  };

  let pillHost = null;
  let pillShadow = null;
  let pillLabel = null;
  let pillButton = null;
  let pillState = 'ask';
  let uiLang = resolvePillLanguage('auto');
  let lastSelectionText = '';
  let lastSelectionRect = null;
  let hideTimer = 0;

  function resolvePillLanguage(setting) {
    if (setting === 'zh' || setting === 'en') return setting;
    let ui = '';
    try {
      ui = chrome.i18n?.getUILanguage?.() || navigator.language || '';
    } catch {
      ui = '';
    }
    return String(ui).toLowerCase().startsWith('zh') ? 'zh' : 'en';
  }

  function pillStrings() {
    return PILL_STRINGS[uiLang] || PILL_STRINGS.en;
  }

  function applyPillLanguage() {
    if (!pillButton) return;
    const strings = pillStrings();
    pillButton.title = strings.title;
    pillButton.setAttribute('aria-label', strings.aria);
    if (pillLabel) {
      pillLabel.textContent =
        pillState === 'notice' ? strings.notice : strings.ask;
    }
    if (
      lastSelectionRect &&
      pillHost &&
      pillHost.style.display !== 'none'
    ) {
      positionPill(lastSelectionRect);
    }
  }

  function loadPillLanguage() {
    try {
      chrome.storage.local
        .get('settings')
        .then((data) => {
          uiLang = resolvePillLanguage(data?.settings?.language);
          applyPillLanguage();
        })
        .catch(() => {});
      chrome.storage.onChanged.addListener((changes, area) => {
        if (area !== 'local' || !changes.settings) return;
        uiLang = resolvePillLanguage(changes.settings.newValue?.language);
        applyPillLanguage();
      });
    } catch {
      // storage unavailable
    }
  }

  /* ------------------------------------------------------------------ */
  /* Page extraction                                                     */
  /* ------------------------------------------------------------------ */

  function pickRoot() {
    if (!document.body) return document.documentElement;

    const selectors = [
      'article',
      'main',
      '[role="main"]',
      '[itemprop="articleBody"]',
      '.article-body',
      '.article-content',
      '.post-content',
      '.entry-content',
      '.markdown-body',
      '.rich-text',
      '#article',
      '#content',
      '.content',
    ];

    let best = null;
    let bestScore = 0;
    const seen = new Set();

    for (const selector of selectors) {
      let nodes;
      try {
        nodes = document.querySelectorAll(selector);
      } catch {
        continue;
      }

      for (const element of nodes) {
        if (seen.has(element)) continue;
        seen.add(element);

        const text = element.textContent || '';
        if (text.length < 500) continue;

        const paragraphs = element.querySelectorAll('p').length;
        let linkLength = 0;
        for (const link of element.querySelectorAll('a')) {
          linkLength += (link.textContent || '').length;
        }
        const linkDensity = text.length > 0 ? linkLength / text.length : 1;
        if (linkDensity > 0.55) continue;

        const score = text.length * (1 - linkDensity * 0.6) + paragraphs * 150;
        if (score > bestScore) {
          best = element;
          bestScore = score;
        }
      }
    }

    return best || document.body;
  }

  function extractText(root) {
    const clone = root.cloneNode(true);

    for (const element of clone.querySelectorAll(SKIP_TAG_SELECTOR)) element.remove();
    for (const element of clone.querySelectorAll(SKIP_SELECTOR)) element.remove();

    const output = [];
    let lastChar = '';

    const emit = (value) => {
      if (!value) return;
      output.push(value);
      lastChar = value[value.length - 1];
    };

    const pushText = (value) => {
      if (!value) return;
      if (lastChar && /[A-Za-z0-9]/.test(lastChar) && /^[A-Za-z0-9]/.test(value)) {
        emit(' ');
      }
      emit(value);
    };

    const newline = () => emit('\n');

    const visit = (node) => {
      if (node.nodeType === Node.TEXT_NODE) {
        const raw = node.nodeValue || '';
        if (!raw) return;
        const text = raw.replace(/\s+/g, ' ');
        if (text.trim()) {
          pushText(text);
        } else if (lastChar && lastChar !== ' ' && lastChar !== '\n') {
          emit(' ');
        }
        return;
      }

      if (node.nodeType !== Node.ELEMENT_NODE) return;

      const tag = node.tagName;
      if (tag === 'BR') {
        newline();
        return;
      }
      if (tag === 'IMG') {
        const alt = node.getAttribute('alt');
        if (alt && alt.trim()) pushText(`[图片：${alt.trim()}]`);
        return;
      }
      if (tag === 'HR') {
        newline();
        emit('---');
        newline();
        return;
      }

      const isBlock = BLOCK_TAGS.has(tag);
      if (isBlock) newline();

      if (/^H[1-6]$/.test(tag)) {
        emit(`${'#'.repeat(Number(tag[1]))} `);
      } else if (tag === 'LI') {
        emit('- ');
      } else if (tag === 'BLOCKQUOTE') {
        emit('> ');
      } else if (tag === 'PRE') {
        emit('```\n');
      } else if (tag === 'TR') {
        newline();
      } else if (tag === 'TD' || tag === 'TH') {
        emit(' | ');
      }

      for (const child of node.childNodes) visit(child);

      if (tag === 'PRE') emit('\n```');
      if (isBlock) newline();
    };

    visit(clone);

    return output
      .join('')
      .replace(/ /g, ' ')
      .replace(/[ \t]+\n/g, '\n')
      .replace(/[ \t]{2,}/g, ' ')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  }

  function metaContent(names) {
    for (const name of names) {
      const element = document.querySelector(
        `meta[name="${name}"], meta[property="${name}"]`,
      );
      const value = element?.getAttribute('content')?.trim();
      if (value) return value;
    }
    return '';
  }

  function getPageInfo(maxChars) {
    const limit = Math.min(Math.max(Number(maxChars) || 15000, 1000), 60000);
    let text = '';
    let totalChars = 0;
    let truncated = false;

    try {
      text = extractText(pickRoot());
    } catch {
      text = document.body?.innerText || '';
    }

    totalChars = text.length;
    if (text.length > limit) {
      const cut = text.slice(0, limit);
      const paragraphBreak = cut.lastIndexOf('\n\n');
      text = `${paragraphBreak > limit * 0.6 ? cut.slice(0, paragraphBreak) : cut}\n\n…（内容已截断）`;
      truncated = true;
    }

    let selection = '';
    try {
      selection = (window.getSelection()?.toString() || '').trim();
    } catch {
      selection = '';
    }

    return {
      title: document.title || '',
      url: location.href,
      siteName: metaContent(['og:site_name']) || location.hostname,
      description: metaContent(['description', 'og:description']),
      lang: document.documentElement.lang || navigator.language || '',
      text,
      selection: selection.slice(0, MAX_SELECTION),
      totalChars,
      charCount: text.length,
      truncated,
    };
  }

  /* ------------------------------------------------------------------ */
  /* Selection pill                                                      */
  /* ------------------------------------------------------------------ */

  function ensurePill() {
    if (pillHost) return;

    pillHost = document.createElement('div');
    pillHost.id = HOST_ID;
    pillHost.style.cssText = [
      'all: initial',
      'position: fixed',
      'left: 0',
      'top: 0',
      'z-index: 2147483647',
      'display: none',
      'width: max-content',
      'pointer-events: auto',
    ].join(';');

    pillShadow = pillHost.attachShadow({ mode: 'closed' });

    const style = document.createElement('style');
    style.textContent = `
      :host { all: initial; }
      button {
        all: initial;
        box-sizing: border-box;
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 8px 13px;
        border-radius: 999px;
        border: 1px solid rgba(255, 255, 255, 0.22);
        background: linear-gradient(135deg, #5C7AFF 0%, #4D6BFE 55%, #7C5CFF 100%);
        color: #fff;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "Microsoft YaHei", sans-serif;
        font-size: 12.5px;
        font-weight: 600;
        line-height: 1;
        letter-spacing: 0.1px;
        box-shadow: 0 6px 20px rgba(43, 62, 160, 0.38), 0 1px 3px rgba(0, 0, 0, 0.18);
        cursor: pointer;
        user-select: none;
        white-space: nowrap;
        transition: transform 120ms ease, box-shadow 120ms ease;
      }
      button:hover {
        transform: translateY(-1px);
        box-shadow: 0 9px 24px rgba(43, 62, 160, 0.46), 0 2px 5px rgba(0, 0, 0, 0.2);
      }
      button:active { transform: translateY(0); }
      button:focus-visible { outline: 2px solid #fff; outline-offset: 2px; }
      .spark { font-size: 13px; line-height: 1; opacity: 0.95; }
      @media (prefers-reduced-motion: reduce) {
        button { transition: none; }
      }
    `;

    const button = document.createElement('button');
    button.type = 'button';
    pillButton = button;
    button.title = pillStrings().title;
    button.setAttribute('aria-label', pillStrings().aria);

    const spark = document.createElement('span');
    spark.className = 'spark';
    spark.textContent = '✦';

    pillLabel = document.createElement('span');
    pillLabel.textContent =
      pillState === 'notice' ? pillStrings().notice : pillStrings().ask;

    button.append(spark, pillLabel);

    button.addEventListener('mousedown', (event) => {
      event.preventDefault();
      event.stopPropagation();
    });

    button.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
      askAboutSelection();
    });

    pillShadow.append(style, button);
    document.documentElement.appendChild(pillHost);
  }

  function currentSelectionText() {
    try {
      return (window.getSelection()?.toString() || '').trim();
    } catch {
      return '';
    }
  }

  function selectionRect() {
    try {
      const selection = window.getSelection();
      if (!selection || selection.rangeCount === 0) return null;
      const range = selection.getRangeAt(0);
      let rect = range.getBoundingClientRect();
      if ((!rect || (rect.width === 0 && rect.height === 0)) && range.getClientRects().length > 0) {
        rect = range.getClientRects()[0];
      }
      return rect;
    } catch {
      return null;
    }
  }

  function hidePill() {
    if (!pillHost) return;
    pillHost.style.display = 'none';
    pillHost.style.visibility = '';
  }

  function positionPill(rect) {
    if (!rect || !pillHost) return;

    pillHost.style.display = 'block';
    pillHost.style.visibility = 'hidden';

    const measured = pillHost.getBoundingClientRect();
    const pillWidth = measured.width || 134;
    const pillHeight = measured.height || 34;
    const gap = 8;

    let left = rect.left + rect.width / 2 - pillWidth / 2;
    let top = rect.top - pillHeight - gap;

    if (top < gap) top = rect.bottom + gap;
    if (top > window.innerHeight - pillHeight - gap) {
      top = Math.max(gap, rect.top - pillHeight - gap);
    }

    left = Math.max(gap, Math.min(left, window.innerWidth - pillWidth - gap));

    pillHost.style.left = `${Math.round(left)}px`;
    pillHost.style.top = `${Math.round(top)}px`;
    pillHost.style.visibility = '';
  }

  function showPill(text) {
    lastSelectionText = text;

    const rect = selectionRect();
    if (!rect) return;

    const visible =
      rect.bottom > 0 &&
      rect.top < window.innerHeight &&
      rect.right > 0 &&
      rect.left < window.innerWidth;
    if (!visible) return;

    ensurePill();
    pillState = 'ask';
    pillLabel.textContent = pillStrings().ask;
    lastSelectionRect = rect;
    positionPill(rect);
  }

  function maybeShowPill() {
    const text = currentSelectionText();

    if (!text || text.length < 2) {
      hidePill();
      return;
    }

    try {
      const selection = window.getSelection();
      const anchor = selection?.anchorNode;
      const element =
        anchor?.nodeType === Node.ELEMENT_NODE ? anchor : anchor?.parentElement;
      if (element?.closest('input, textarea, select, [contenteditable="true"], [contenteditable=""]')) {
        hidePill();
        return;
      }
    } catch {
      // ignore
    }

    window.clearTimeout(hideTimer);
    hideTimer = window.setTimeout(() => showPill(text.slice(0, MAX_SELECTION)), 30);
  }

  function askAboutSelection() {
    const text = lastSelectionText || currentSelectionText();
    if (!text) {
      hidePill();
      return;
    }

    const page = {
      title: document.title || '',
      url: location.href,
    };

    let responded = false;

    try {
      chrome.runtime.sendMessage(
        {
          type: 'OPEN_WITH_SELECTION',
          text: text.slice(0, MAX_SELECTION),
          page,
        },
        (response) => {
          responded = true;
          if (chrome.runtime.lastError) {
            console.warn('[DeepSeek 助手]', chrome.runtime.lastError.message);
            hidePill();
            return;
          }
          if (response && response.ok && response.opened === false) {
            pillState = 'notice';
            if (pillLabel) pillLabel.textContent = pillStrings().notice;
            positionPill(lastSelectionRect);
            window.setTimeout(hidePill, 3200);
            return;
          }
          if (response && response.ok === false) {
            console.warn('[DeepSeek 助手] 无法打开侧边栏：', response.error);
          }
          hidePill();
        },
      );
    } catch {
      // Extension was reloaded while this page stayed open.
      hidePill();
      return;
    }

    // If the background never answers, don't leave the pill stuck forever.
    window.setTimeout(() => {
      if (!responded) hidePill();
    }, 1500);
  }

  function onMouseUp(event) {
    if (pillHost && (event.target === pillHost || event.composedPath?.().includes(pillHost))) {
      return;
    }
    maybeShowPill();
  }

  function onKeyUp(event) {
    if (event.key === 'Shift' || event.key.startsWith('Arrow')) maybeShowPill();
  }

  document.addEventListener('mouseup', onMouseUp, true);
  document.addEventListener('keyup', onKeyUp, true);

  document.addEventListener(
    'mousedown',
    (event) => {
      if (pillHost && event.composedPath?.().includes(pillHost)) return;
      hidePill();
    },
    true,
  );

  document.addEventListener('selectionchange', () => {
    if (!currentSelectionText()) hidePill();
  });

  window.addEventListener('scroll', hidePill, true);
  window.addEventListener('resize', hidePill, true);
  window.addEventListener('blur', hidePill);
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') hidePill();
  }, true);

  /* ------------------------------------------------------------------ */
  /* Messages from the side panel                                        */
  /* ------------------------------------------------------------------ */

  loadPillLanguage();

  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (message?.type === 'EXTRACT_PAGE') {
      try {
        const page = getPageInfo(message.maxChars);
        sendResponse({ ok: true, page });
      } catch (error) {
        sendResponse({ ok: false, error: String(error?.message || error) });
      }
      return true;
    }

    if (message?.type === 'GET_SELECTION') {
      sendResponse({
        ok: true,
        selection: currentSelectionText().slice(0, MAX_SELECTION),
        page: { title: document.title || '', url: location.href },
      });
      return false;
    }

    return false;
  });
})();
