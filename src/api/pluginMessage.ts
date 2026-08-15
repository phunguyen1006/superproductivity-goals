type HostMessageResponse = { ok: boolean; error?: string };

export const sendHostMessage = (message: Record<string, unknown>, timeoutMs = 10_000): Promise<HostMessageResponse> => {
  const messageId = `goals_${Date.now()}_${Math.random().toString(36).slice(2)}`;
  return new Promise((resolve, reject) => {
    const timeout = window.setTimeout(() => {
      window.removeEventListener('message', onMessage);
      reject(new Error('The host did not respond to the plugin request.'));
    }, timeoutMs);
    const onMessage = (event: MessageEvent): void => {
      if (event.source !== window.parent || event.data?.messageId !== messageId) return;
      if (!['PLUGIN_MESSAGE_RESPONSE', 'PLUGIN_MESSAGE_ERROR'].includes(event.data?.type)) return;
      window.clearTimeout(timeout);
      window.removeEventListener('message', onMessage);
      if (event.data.type === 'PLUGIN_MESSAGE_ERROR') reject(new Error(String(event.data.error ?? 'Host request failed.')));
      else resolve(event.data.result as HostMessageResponse);
    };
    window.addEventListener('message', onMessage);
    window.parent.postMessage({ type: 'PLUGIN_MESSAGE', messageId, message }, '*');
  });
};
