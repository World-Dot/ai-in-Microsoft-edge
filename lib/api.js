/**
 * Minimal DeepSeek (OpenAI-compatible) client with SSE streaming.
 * Runs in the side panel, which is an extension page and therefore can call
 * the API cross-origin thanks to host_permissions in the manifest.
 */

export class ApiError extends Error {
  constructor(message, { status = 0, code = '', type = '' } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.type = type;
  }
}

export function normalizeBaseUrl(raw) {
  let value = String(raw || '').trim();
  if (!value) value = 'https://api.deepseek.com';
  if (!/^https?:\/\//i.test(value)) value = `https://${value}`;
  value = value.replace(/\/+$/, '');
  value = value.replace(/\/chat\/completions$/i, '');
  return value;
}

export function resolveModel(settings) {
  if (settings?.model === '__custom') return String(settings.customModel || '').trim();
  return String(settings?.model || '').trim();
}

export function webTools() {
  return [{ type: 'deepseek_web_search' }, { type: 'deepseek_read_url' }];
}

async function parseErrorResponse(response) {
  let text = '';
  try {
    text = await response.text();
  } catch {
    // ignore
  }

  let message = '';
  let code = '';
  let type = '';
  try {
    const json = JSON.parse(text);
    message = json?.error?.message || json?.message || '';
    code = json?.error?.code || '';
    type = json?.error?.type || '';
  } catch {
    // not JSON
  }

  if (!message) message = text.slice(0, 500) || `HTTP ${response.status}`;
  return new ApiError(message, { status: response.status, code, type });
}

/**
 * Stream a chat completion.
 *
 * @param {object} options
 * @param {object} options.settings
 * @param {Array} options.messages
 * @param {boolean} options.webSearch
 * @param {AbortSignal} options.signal
 * @param {(text: string) => void} [options.onDelta]
 * @param {(text: string) => void} [options.onReasoning]
 * @param {(usage: object) => void} [options.onUsage]
 * @returns {Promise<{annotations: Array|null, serverToolCalls: Array|null, finishReason: string|null, usage: object|null}>}
 */
export async function streamChat({
  settings,
  messages,
  webSearch = false,
  signal,
  onDelta,
  onReasoning,
  onUsage,
}) {
  const model = resolveModel(settings);
  if (!settings?.apiKey) {
    throw new ApiError('请先在设置中填写 DeepSeek API Key。', { code: 'missing_api_key' });
  }
  if (!model) {
    throw new ApiError('请选择或填写模型名称。', { code: 'missing_model' });
  }

  const body = {
    model,
    messages,
    stream: true,
    thinking: { type: settings.thinking ? 'enabled' : 'disabled' },
  };
  if (settings.thinking) body.reasoning_effort = settings.reasoningEffort || 'high';
  if (webSearch) body.tools = webTools();

  let response;
  try {
    response = await fetch(`${normalizeBaseUrl(settings.baseUrl)}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${settings.apiKey}`,
      },
      body: JSON.stringify(body),
      signal,
    });
  } catch (error) {
    if (error?.name === 'AbortError') throw error;
    throw new ApiError(
      '无法连接 DeepSeek API。请检查网络、API 地址或代理设置。',
      { code: 'network_error' },
    );
  }

  if (!response.ok) throw await parseErrorResponse(response);
  if (!response.body) {
    throw new ApiError('当前环境不支持流式响应。', { code: 'no_stream' });
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder('utf-8');
  let buffer = '';
  let finished = false;
  let annotations = null;
  let serverToolCalls = null;
  let finishReason = null;
  let usage = null;

  const handleEvent = (rawEvent) => {
    const dataLines = [];
    for (const line of rawEvent.split('\n')) {
      if (line.startsWith('data:')) {
        dataLines.push(line.slice(5).replace(/^ /, ''));
      }
    }
    if (dataLines.length === 0) return;

    const payload = dataLines.join('\n');
    if (payload === '[DONE]') {
      finished = true;
      return;
    }

    let json;
    try {
      json = JSON.parse(payload);
    } catch {
      return;
    }

    if (json?.error) {
      const error = json.error;
      throw new ApiError(error.message || error.code || 'DeepSeek 返回了错误。', {
        status: Number(error.status) || 200,
        code: error.code || '',
        type: error.type || '',
      });
    }

    if (Array.isArray(json?.choices) && json.choices.length > 0) {
      const choice = json.choices[0];
      const delta = choice.delta || {};

      if (typeof delta.reasoning_content === 'string' && delta.reasoning_content) {
        onReasoning?.(delta.reasoning_content);
      }
      if (typeof delta.content === 'string' && delta.content) {
        onDelta?.(delta.content);
      }

      const chunkAnnotations = delta.annotations || choice.annotations;
      if (Array.isArray(chunkAnnotations)) annotations = chunkAnnotations;

      const chunkToolCalls = delta.server_tool_calls || choice.server_tool_calls;
      if (Array.isArray(chunkToolCalls)) serverToolCalls = chunkToolCalls;

      if (choice.finish_reason) finishReason = choice.finish_reason;
    }

    if (json?.usage) {
      usage = json.usage;
      onUsage?.(json.usage);
    }
  };

  try {
    while (!finished) {
      const { value, done } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      buffer = buffer.replace(/\r\n/g, '\n');

      let boundary = buffer.indexOf('\n\n');
      while (boundary !== -1) {
        const rawEvent = buffer.slice(0, boundary);
        buffer = buffer.slice(boundary + 2);
        handleEvent(rawEvent);
        if (finished) break;
        boundary = buffer.indexOf('\n\n');
      }
    }

    if (!finished) {
      buffer += decoder.decode();
      if (buffer.trim()) handleEvent(buffer);
    }
  } finally {
    try {
      await reader.cancel();
    } catch {
      // stream already closed
    }
  }

  return { annotations, serverToolCalls, finishReason, usage };
}

/**
 * Validate the API key with a tiny non-streaming request.
 */
export async function testConnection(settings) {
  const model = resolveModel(settings);
  if (!settings?.apiKey) {
    throw new ApiError('请先填写 API Key。', { code: 'missing_api_key' });
  }
  if (!model) {
    throw new ApiError('请选择或填写模型名称。', { code: 'missing_model' });
  }

  let response;
  try {
    response = await fetch(`${normalizeBaseUrl(settings.baseUrl)}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${settings.apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages: [{ role: 'user', content: '请只回复 OK' }],
        max_tokens: 8,
        stream: false,
        thinking: { type: 'disabled' },
      }),
      signal: AbortSignal.timeout(25000),
    });
  } catch (error) {
    if (error?.name === 'TimeoutError') {
      throw new ApiError('连接超时，请检查网络或 API 地址。', { code: 'timeout' });
    }
    throw new ApiError('无法连接 DeepSeek API。请检查网络、API 地址或代理设置。', {
      code: 'network_error',
    });
  }

  if (!response.ok) throw await parseErrorResponse(response);

  const data = await response.json();
  if (data?.error) {
    throw new ApiError(
      data.error.message || data.error.code || 'DeepSeek 返回了错误。',
      {
        status: Number(data.error.status) || 200,
        code: data.error.code || '',
        type: data.error.type || '',
      },
    );
  }
  return {
    model: data?.model || model,
    reply: data?.choices?.[0]?.message?.content || '',
    usage: data?.usage || null,
  };
}
