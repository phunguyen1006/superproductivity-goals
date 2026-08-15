import type { PluginAPI as HostPluginAPI } from '@super-productivity/plugin-api';

declare global {
  const PluginAPI: HostPluginAPI | undefined;
  interface Window {
    PluginAPI?: HostPluginAPI;
  }
}

export const getPluginApi = (): HostPluginAPI | null => {
  if (typeof PluginAPI !== 'undefined' && PluginAPI) return PluginAPI;
  if (typeof window !== 'undefined' && window.PluginAPI) return window.PluginAPI;
  return null;
};

export const isHostRuntime = (): boolean => getPluginApi() !== null;

export const safeHostCall = async <T>(
  call: ((api: HostPluginAPI) => Promise<T> | T) | undefined,
  fallback: T,
): Promise<T> => {
  const api = getPluginApi();
  if (!api || !call) return fallback;
  try {
    return await call(api);
  } catch (error) {
    console.warn('[Goals] Host API call failed', error);
    return fallback;
  }
};

export const showMessage = (message: string, type: 'SUCCESS' | 'ERROR' | 'WARNING' | 'INFO' = 'INFO'): void => {
  const api = getPluginApi();
  if (api && typeof api.showSnack === 'function') {
    api.showSnack({ msg: message, type });
  }
};
