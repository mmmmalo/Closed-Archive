interface OfflineAxios {
  get: (...args: unknown[]) => Promise<never>;
  post: (...args: unknown[]) => Promise<never>;
  put: (...args: unknown[]) => Promise<never>;
  patch: (...args: unknown[]) => Promise<never>;
  delete: (...args: unknown[]) => Promise<never>;
}

function unavailable(): Promise<never> {
  return Promise.reject(new Error('离线版不提供网络接口'));
}

export const axiosForBackend: OfflineAxios = {
  get: unavailable,
  post: unavailable,
  put: unavailable,
  patch: unavailable,
  delete: unavailable,
};
