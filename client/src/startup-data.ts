import { isAxiosError, type AxiosRequestConfig, type AxiosResponse } from 'axios';
import { axiosForBackend } from '@lark-apaas/client-toolkit/utils/getAxiosForBackend';
import { startupConfig } from './startup-config';

type Phase = 'idle' | 'failed' | 'retrying';
type RequestAttempt<T> = () => Promise<T>;

const listeners = new Set<() => void>();
const recoveries = new Set<() => void>();
let phase: Phase = 'idle';
let hasInitialData = false;

function updatePhase(next: Phase) {
  if (next === phase) return;
  phase = next;
  for (const listener of listeners) listener();
}

export function readStartupPhase() {
  return phase;
}

export function subscribeStartup(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function retryStartup() {
  if (phase !== 'failed') return;
  updatePhase('retrying');
  for (const resume of recoveries) resume();
  recoveries.clear();
}

function allowRetry(signal?: AbortSignal) {
  if (signal?.aborted) return Promise.resolve(false);
  return new Promise<boolean>((resolve) => {
    function complete(retry: boolean) {
      recoveries.delete(resume);
      signal?.removeEventListener('abort', cancel);
      if (recoveries.size === 0 && !retry && phase === 'failed') updatePhase('idle');
      resolve(retry);
    }
    function resume() { complete(true); }
    function cancel() { complete(false); }
    recoveries.add(resume);
    signal?.addEventListener('abort', cancel, { once: true });
    updatePhase('failed');
  });
}

function endpoint(path: string, method: string, includeManaged = false) {
  const url = new URL(path, window.location.href);
  if (url.origin !== window.location.origin || hasInitialData) return;
  const stripped = url.pathname.replace(/\/$/, '');
  const route = stripped.replace(/^\/app\/[^/]+/, '');
  return startupConfig.endpoints.find(entry => (includeManaged || !entry.managed) && entry.method === method.toUpperCase()
    && route === entry.path);
}

function cookieFailure(payload: unknown) {
  const text = typeof payload === 'string' ? payload
    : payload instanceof ArrayBuffer ? new TextDecoder().decode(payload)
    : JSON.stringify(payload ?? '');
  return /csrf token not found in cookie/i.test(text);
}

function canRetry(status: number, payload: unknown, repeatable: boolean) {
  if (status === 403) return cookieFailure(payload);
  if (status === 401) return false;
  return repeatable && status >= 400 && status < 600;
}

function completeStartup(ready: boolean, status: number) {
  if (status >= 200 && status < 300) {
    if (ready) hasInitialData = true;
    if (recoveries.size === 0) updatePhase('idle');
  } else if (recoveries.size === 0) updatePhase('idle');
}

async function resumeResponse<T>(result: T, again: RequestAttempt<T>, retryable: (value: T) => boolean | Promise<boolean>, signal?: AbortSignal) {
  let value = result;
  while (!hasInitialData && await retryable(value) && await allowRetry(signal)) {
    value = await again();
  }
  return value;
}

// Let the original data loader finish its own handshake before offering a retry.
export async function recoverStartupLoad<T>(load: RequestAttempt<T>, signal?: AbortSignal): Promise<T> {
  if (hasInitialData) return load();
  const attempt = () => load().then(value => ({ value }), (error: unknown) => ({ error }));
  const result = await resumeResponse(await attempt(), attempt, value => 'error' in value, signal);
  completeStartup(true, 'value' in result ? 200 : 0);
  if ('value' in result) return result.value;
  throw result.error;
}

type StartupAxiosConfig = AxiosRequestConfig & { startupRecoveryAttempt?: boolean };
type AxiosResult = { response: AxiosResponse } | { error: unknown };

async function observeAxios(result: AxiosResult, config: StartupAxiosConfig) {
  if (config.startupRecoveryAttempt) return result;
  const match = endpoint(axiosForBackend.getUri(config), config.method ?? 'GET');
  if (!match) return result;
  const signal = config.signal instanceof AbortSignal ? config.signal : undefined;
  const retry = () => axiosForBackend.request({ ...config, startupRecoveryAttempt: true } as StartupAxiosConfig)
    .then(response => ({ response }), (error: unknown) => ({ error }));
  const recovered = await resumeResponse<AxiosResult>(result, retry, value => {
    const response = 'response' in value ? value.response
      : isAxiosError(value.error) ? value.error.response : undefined;
    if (response) return canRetry(response.status, response.data, match.repeatable);
    return match.repeatable && 'error' in value && isAxiosError(value.error)
      && /^(ERR_NETWORK|ETIMEDOUT|ECONNABORTED)$/.test(value.error.code ?? '');
  }, signal);
  completeStartup(match.ready, 'response' in recovered ? recovered.response.status : 0);
  return recovered;
}

axiosForBackend.interceptors.request.use(config => {
  if (phase === 'retrying' && !config.timeout
      && endpoint(axiosForBackend.getUri(config), config.method ?? 'GET', true)) {
    config.timeout = 15000;
  }
  return config;
});

axiosForBackend.interceptors.response.use(
  async response => {
    const result = await observeAxios({ response }, response.config);
    if ('response' in result) return result.response;
    throw result.error;
  },
  async (error: unknown) => {
    if (!isAxiosError(error) || !error.config) throw error;
    const result = await observeAxios({ error }, error.config);
    if ('response' in result) return result.response;
    throw result.error;
  },
);

const fetchData = window.fetch.bind(window);
type FetchResult = { response: Response } | { error: unknown };

window.fetch = async (input, init) => {
  const url = input instanceof Request ? input.url : String(input);
  const method = init?.method ?? (input instanceof Request ? input.method : 'GET');
  const match = endpoint(url, method);
  if (!match) return fetchData(input, init);
  const signal = init?.signal ?? (input instanceof Request ? input.signal : undefined);
  const attempt = async (): Promise<FetchResult> => {
    const request = input instanceof Request ? input.clone() : input;
    if (phase !== 'retrying') {
      return fetchData(request, init).then(response => ({ response }), (error: unknown) => ({ error }));
    }
    const controller = new AbortController();
    const abort = () => controller.abort();
    signal?.addEventListener('abort', abort, { once: true });
    if (signal?.aborted) abort();
    const deadline = window.setTimeout(abort, 15000);
    try {
      return { response: await fetchData(request, { ...init, signal: controller.signal }) };
    } catch (error) {
      return { error: controller.signal.aborted && !signal?.aborted ? new TypeError('Request timed out') : error };
    } finally {
      window.clearTimeout(deadline);
      signal?.removeEventListener('abort', abort);
    }
  };
  const result = await resumeResponse<FetchResult>(await attempt(), attempt, async value => {
    if ('error' in value) return match.repeatable && value.error instanceof TypeError && !signal?.aborted;
    const response = value.response;
    const payload = response.status === 403
      ? await response.clone().text().catch(() => '') : '';
    return canRetry(response.status, payload, match.repeatable);
  }, signal ?? undefined);
  completeStartup(match.ready, 'response' in result ? result.response.status : 0);
  if ('response' in result) return result.response;
  throw result.error;
};
