import { CORE_STORAGE_KEY, PLUGIN_VERSION } from '../domain/defaults';
import type { GoalsCoreData, GoalsDataBundle } from '../domain/types';
import { getPluginApi } from '../api/pluginApi';
import { sendHostMessage } from '../api/pluginMessage';
import { parseCoreData } from './schema';

const LOCAL_PREFIX = 'super-productivity-goals:';

export interface LoadResult { core: GoalsCoreData; recovered: boolean; warnings: string[]; }

export class GoalsPersistence {
  private writeChain: Promise<void> = Promise.resolve();

  async load(): Promise<LoadResult> {
    const parsed = parseCoreData(await this.loadKey(CORE_STORAGE_KEY));
    return { core: parsed.data, recovered: parsed.recovered, warnings: parsed.warnings };
  }

  saveCore(core: GoalsCoreData): Promise<void> { return this.saveKey(CORE_STORAGE_KEY, JSON.stringify(core)); }

  async exportBundle(core: GoalsCoreData): Promise<void> {
    const bundle: GoalsDataBundle = { exportVersion: 2, exportedAt: Date.now(), pluginVersion: PLUGIN_VERSION, core };
    const text = JSON.stringify(bundle, null, 2);
    const filename = `super-productivity-goals-${new Date().toISOString().slice(0, 10)}.json`;
    const api = getPluginApi();
    if (api && typeof api.downloadFile === 'function') { await api.downloadFile(filename, text); return; }
    if (api) {
      const response = await sendHostMessage({ type: 'download', filename, data: text });
      if (!response.ok) throw new Error(response.error ?? 'The host could not export Goals data.');
      return;
    }
    const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
    const anchor = document.createElement('a'); anchor.href = url; anchor.download = filename; anchor.click(); URL.revokeObjectURL(url);
  }

  private async loadKey(key: string): Promise<string | null> {
    const api = getPluginApi();
    return api && typeof api.loadSyncedData === 'function' ? api.loadSyncedData(key) : window.localStorage.getItem(`${LOCAL_PREFIX}${key}`);
  }

  private saveKey(key: string, value: string): Promise<void> {
    if (new Blob([value]).size > 256 * 1024) return Promise.reject(new Error(`Synced document ${key} exceeds the host's 256 KiB limit.`));
    this.writeChain = this.writeChain.catch(() => undefined).then(async () => {
      const api = getPluginApi();
      if (api && typeof api.persistDataSynced === 'function') await api.persistDataSynced(value, key);
      else window.localStorage.setItem(`${LOCAL_PREFIX}${key}`, value);
    });
    return this.writeChain;
  }
}
