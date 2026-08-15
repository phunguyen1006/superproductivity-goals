// Host-side companion for capabilities that the iframe bridge does not expose directly.
// The current Super Productivity bridge forwards PLUGIN_MESSAGE requests from this
// plugin's iframe to this handler.
PluginAPI.onMessage(async (message) => {
  if (!message || typeof message !== 'object') return { ok: false, error: 'Invalid message' };
  if (message.type === 'download') {
    await PluginAPI.downloadFile(String(message.filename), String(message.data));
    return { ok: true };
  }
  return { ok: false, error: 'Unsupported message type' };
});
