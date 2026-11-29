/**
 * Browsing-history collection for the optional "attach history" feature.
 * Only runs when the user explicitly clicks the clock button in the composer.
 * Requires the "history" permission declared in the manifest.
 */

export function rangeStartTime(range, now = Date.now()) {
  if (range === 'all') return 0;
  const days = Number(range) || 7;
  return now - days * 86400000;
}

/**
 * Collect recent browsing history, paginating backwards in time.
 * The extension does not upload anything at collection time; the result is
 * held in the conversation until the user sends a message.
 *
 * @param {{startTime?: number, maxItems?: number, now?: number}} options
 * @returns {Promise<{entries: Array, count: number, truncated: boolean, startTime: number, endTime: number, earliest: number, latest: number, topDomains: Array}>}
 */
export async function collectBrowsingHistory({
  startTime = 0,
  maxItems = 300,
  now = Date.now(),
} = {}) {
  if (!globalThis.chrome?.history?.search) {
    throw new Error('history-unavailable');
  }

  const max = Math.min(Math.max(Number(maxItems) || 300, 1), 2000);
  const seen = new Map();
  let endTime = now;
  let pages = 0;
  let truncated = false;

  while (seen.size < max && endTime > startTime && pages < 60) {
    const remaining = max - seen.size;
    const results = await chrome.history.search({
      text: '',
      startTime,
      endTime,
      maxResults: Math.min(1000, remaining + 50),
    });
    pages += 1;

    if (!Array.isArray(results) || results.length === 0) break;

    for (const item of results) {
      if (!item?.url) continue;
      const url = String(item.url).slice(0, 1000);
      const title = String(item.title || item.url).replace(/\s+/g, ' ').slice(0, 220);
      const lastVisitTime = Number(item.lastVisitTime) || 0;
      const visitCount = Math.max(1, Number(item.visitCount) || 1);
      const existing = seen.get(url);

      if (!existing) {
        seen.set(url, { url, title, lastVisitTime, visitCount });
      } else {
        existing.lastVisitTime = Math.max(existing.lastVisitTime, lastVisitTime);
        existing.visitCount = Math.max(existing.visitCount, visitCount);
        if (!existing.title && title) existing.title = title;
      }

      if (seen.size >= max) {
        truncated = true;
        break;
      }
    }

    const oldest = Number(results[results.length - 1]?.lastVisitTime) || 0;
    if (!oldest || oldest <= startTime) break;
    endTime = oldest - 1;
  }

  if (seen.size >= max) truncated = true;

  const entries = [...seen.values()]
    .sort((a, b) => b.lastVisitTime - a.lastVisitTime)
    .slice(0, max);

  const domains = new Map();
  for (const entry of entries) {
    let host = '';
    try {
      host = new URL(entry.url).hostname.replace(/^www\./, '');
    } catch {
      host = '';
    }
    if (!host) continue;
    const current = domains.get(host) || { domain: host, pages: 0, visits: 0 };
    current.pages += 1;
    current.visits += entry.visitCount || 1;
    domains.set(host, current);
  }

  const topDomains = [...domains.values()]
    .sort((a, b) => b.visits - a.visits || b.pages - a.pages)
    .slice(0, 10);

  return {
    entries,
    count: entries.length,
    truncated,
    startTime,
    endTime: now,
    earliest: entries[entries.length - 1]?.lastVisitTime || 0,
    latest: entries[0]?.lastVisitTime || 0,
    topDomains,
  };
}
