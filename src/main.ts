import './styles.css';
import { getPluginApi } from './api/pluginApi';
import { NativeDataStore } from './api/taskLoader';
import { GoalsStore } from './stores/goalsStore';
import { GoalsApp } from './ui/app';

const root = document.querySelector<HTMLElement>('#app');
if (!root) throw new Error('App root not found.');

const store = new GoalsStore();
const nativeStore = new NativeDataStore();
const app = new GoalsApp(root, store, nativeStore);

const registerHostHooks = (): void => {
  const api = getPluginApi();
  if (!api || typeof api.registerHook !== 'function') return;
  const refreshNative = (): void => nativeStore.scheduleRefresh();
  const hooks = api.Hooks as unknown as Record<string, string>;
  const register = api.registerHook.bind(api) as unknown as (hook: string, handler: () => void | Promise<void>) => void;
  [hooks.TASK_CREATED, hooks.TASK_COMPLETE, hooks.TASK_UPDATE, hooks.TASK_DELETE, hooks.ANY_TASK_UPDATE, hooks.PROJECT_LIST_UPDATE]
    .filter(Boolean)
    .forEach((hook) => register(hook!, refreshNative));
  if (hooks.PERSISTED_DATA_CHANGED) register(hooks.PERSISTED_DATA_CHANGED, () => store.reloadFromSync());
};

window.addEventListener('error', (event) => app.showFatal(event.error instanceof Error ? event.error : new Error(event.message)));
window.addEventListener('unhandledrejection', (event) => app.showFatal(event.reason instanceof Error ? event.reason : new Error(String(event.reason))));

await Promise.all([store.initialize(), nativeStore.refresh()]);
registerHostHooks();
app.start();
