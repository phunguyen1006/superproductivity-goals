import type { GoalPriority, ProjectGoalConfig } from '../domain/types';
import { detectCapabilities } from '../api/capabilities';
import { getPluginApi, showMessage } from '../api/pluginApi';
import { NativeDataStore } from '../api/taskLoader';
import { parseImportBundle } from '../persistence/schema';
import { MilestoneService, ProjectGoalService, SettingsService } from '../services/services';
import { GoalsStore } from '../stores/goalsStore';
import { escapeHtml, titleCase } from './format';
import { renderRoute, type Route, type ViewContext } from './renderers';

type ModalState =
  | { type: 'project'; projectId?: string }
  | { type: 'milestone'; projectId: string; id?: string }
  | { type: 'task'; projectId: string; milestoneId?: string }
  | { type: 'move'; projectId: string; taskId: string }
  | { type: 'import' }
  | { type: 'more' };

const navItems: Array<{ route: Route; label: string; icon: string }> = [
  { route: 'overview', label: 'Overview', icon: '⌂' },
  { route: 'focus', label: 'Focus', icon: '◉' },
  { route: 'goals', label: 'Goals', icon: '▣' },
  { route: 'analytics', label: 'Statistics', icon: '▥' },
  { route: 'archive', label: 'Archive', icon: '▱' },
  { route: 'settings', label: 'Settings', icon: '⚙' },
];

const formString = (data: FormData, key: string): string => String(data.get(key) ?? '').trim();
const formNumber = (data: FormData, key: string, fallback = 0): number => { const value = Number(data.get(key)); return Number.isFinite(value) ? value : fallback; };
const nullDate = (value: string): string | null => value || null;

export class GoalsApp {
  private route: Route = 'overview';
  private selectedProjectId: string | null = null;
  private search = '';
  private modal: ModalState | null = null;
  private fatalError: Error | null = null;
  private draggedTaskId: string | null = null;
  private draggedProjectId: string | null = null;
  private services: { goals: ProjectGoalService; milestones: MilestoneService; settings: SettingsService };

  constructor(private root: HTMLElement, private store: GoalsStore, private nativeStore: NativeDataStore) {
    this.services = { goals: new ProjectGoalService(store), milestones: new MilestoneService(store), settings: new SettingsService(store) };
  }

  start(): void {
    this.store.subscribe(() => this.render());
    this.nativeStore.subscribe(() => this.render());
    this.root.addEventListener('click', (event) => void this.onClick(event));
    this.root.addEventListener('submit', (event) => void this.onSubmit(event));
    this.root.addEventListener('change', (event) => this.onChange(event));
    this.root.addEventListener('dragstart', (event) => this.onDragStart(event));
    this.root.addEventListener('dragover', (event) => this.onDragOver(event));
    this.root.addEventListener('dragleave', (event) => this.onDragLeave(event));
    this.root.addEventListener('drop', (event) => this.onDrop(event));
    this.render();
  }

  showFatal(error: Error): void { this.fatalError = error; this.render(); }

  private context(): ViewContext {
    return {
      core: this.store.core,
      derived: this.store.deriveAll(this.nativeStore.data, this.nativeStore.indexes),
      indexes: this.nativeStore.indexes,
      capabilities: detectCapabilities(),
      selectedProjectId: this.selectedProjectId,
      search: this.search,
    };
  }

  private render(): void {
    if (this.store.status.loading) { this.root.innerHTML = '<div class="loading"><div class="spinner"></div><strong>Loading project goals…</strong></div>'; return; }
    const ctx = this.context();
    const activeRoute = this.route === 'detail' ? 'goals' : this.route;
    const sidebarCollapsed = ctx.core.settings.sidebarCollapsed;
    this.root.innerHTML = `<div class="app-shell"><aside class="sidebar ${sidebarCollapsed ? 'collapsed' : ''}"><div class="brand"><span>◎</span></div><button class="sidebar-toggle" data-action="toggle-sidebar" aria-label="${sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}" title="${sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}"><svg aria-hidden="true" viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="2"></rect><path d="M9 4v16"></path><path d="${sidebarCollapsed ? 'm13 9 3 3-3 3' : 'm16 9-3 3 3 3'}"></path></svg></button><nav>${navItems.map((item) => `<button data-route="${item.route}" class="${activeRoute === item.route ? 'active' : ''}" title="${item.label}"><span class="nav-icon">${item.icon}</span><span class="nav-label">${item.label}</span></button>`).join('')}</nav><div class="sidebar-status">${this.store.status.saving ? 'Saving…' : 'Synced storage'}</div></aside>
    <div class="content"><header class="topbar"><button class="mobile-brand" data-route="overview">◎ Goals</button><div class="topbar-status"><span>${ctx.capabilities.hostRuntime ? 'Super Productivity connected' : 'Browser preview · local storage'}</span><button data-action="refresh" aria-label="Refresh native projects and tasks">↻</button></div></header>
    ${this.store.status.error ? `<div class="error-banner"><span>${escapeHtml(this.store.status.error)}</span><button data-action="dismiss-error">×</button></div>` : ''}${this.store.status.recoveryWarnings.length ? `<div class="warning-banner">${escapeHtml(this.store.status.recoveryWarnings.join(' '))}</div>` : ''}
    <main>${this.fatalError ? this.renderFatal() : renderRoute(this.route, ctx)}</main>
    <nav class="mobile-nav">${navItems.slice(0, 4).map((item) => `<button data-route="${item.route}" class="${activeRoute === item.route ? 'active' : ''}"><span>${item.icon}</span><small>${item.label}</small></button>`).join('')}<button data-action="mobile-more" class="${['archive', 'settings'].includes(activeRoute) ? 'active' : ''}"><span>•••</span><small>More</small></button></nav></div>${this.renderModal(ctx)}</div>`;
  }

  private renderModal(ctx: ViewContext): string {
    if (!this.modal) return '';
    const close = '<button type="button" class="modal-close" data-action="close-modal" aria-label="Close">×</button>';
    if (this.modal.type === 'project') {
      const modal = this.modal;
      const item = modal.projectId ? ctx.derived.find((entry) => entry.project.id === modal.projectId) : null;
      const config = item?.config;
      return `<dialog open class="modal"><form method="dialog" data-form="project"><div class="modal-header"><div><h2>${item ? 'Goal details' : 'New project goal'}</h2><p>${item ? 'The title belongs to the native project.' : 'Creates a native Super Productivity project.'}</p></div>${close}</div><input type="hidden" name="projectId" value="${item?.project.id ?? ''}"/><label>Project title *<input name="title" required maxlength="160" autofocus value="${escapeHtml(item?.project.title ?? '')}"/></label><div class="form-grid"><label>Priority<select name="priority">${['low', 'medium', 'high', 'critical'].map((value) => `<option value="${value}" ${(config?.priority ?? 'medium') === value ? 'selected' : ''}>${titleCase(value)}</option>`).join('')}</select></label><label class="check"><input name="isPinned" type="checkbox" ${config?.isPinned ? 'checked' : ''}/> Pin on overview</label><label>Start date<input name="startDate" type="date" value="${config?.startDate ?? ''}"/></label><label>Target date<input name="targetDate" type="date" value="${config?.targetDate ?? ''}"/></label></div><label>Description<textarea name="description" rows="3">${escapeHtml(config?.description ?? '')}</textarea></label><label>Notes<textarea name="notes" rows="5">${escapeHtml(config?.notes ?? '')}</textarea></label><div class="modal-actions"><button type="button" data-action="close-modal">Cancel</button><button class="btn-primary">${item ? 'Save details' : 'Create project'}</button></div></form></dialog>`;
    }
    if (this.modal.type === 'milestone') {
      const item = this.modal.id ? this.store.core.milestones[this.modal.id] : null;
      return `<dialog open class="modal small"><form method="dialog" data-form="milestone"><div class="modal-header"><h2>${item ? 'Edit milestone' : 'New milestone'}</h2>${close}</div><input type="hidden" name="id" value="${item?.id ?? ''}"/><input type="hidden" name="projectId" value="${this.modal.projectId}"/><label>Title *<input name="title" required autofocus value="${escapeHtml(item?.title ?? '')}"/></label><label>Due date<input name="dueDate" type="date" value="${item?.dueDate ?? ''}"/></label><label>Description<textarea name="description" rows="3">${escapeHtml(item?.description ?? '')}</textarea></label><div class="modal-actions">${item ? `<button type="button" class="danger-link" data-action="delete-milestone" data-id="${item.id}">Delete</button><span></span>` : ''}<button type="button" data-action="close-modal">Cancel</button><button class="btn-primary">Save milestone</button></div></form></dialog>`;
    }
    if (this.modal.type === 'task') {
      const modal = this.modal;
      const milestones = Object.values(this.store.core.milestones).filter((item) => item.projectId === modal.projectId).sort((a, b) => a.order - b.order);
      return `<dialog open class="modal small"><form method="dialog" data-form="task"><div class="modal-header"><h2>Create project task</h2>${close}</div><input type="hidden" name="projectId" value="${this.modal.projectId}"/><label>Task title *<input name="title" required autofocus/></label><label>Milestone<select name="milestoneId"><option value="">Unassigned</option>${milestones.map((item) => `<option value="${item.id}" ${this.modal?.type === 'task' && this.modal.milestoneId === item.id ? 'selected' : ''}>${escapeHtml(item.title)}</option>`).join('')}</select></label><label>Due date<input name="dueDay" type="date"/></label><div class="modal-actions"><button type="button" data-action="close-modal">Cancel</button><button class="btn-primary">Create task</button></div></form></dialog>`;
    }
    if (this.modal.type === 'move') {
      const modal = this.modal;
      const milestones = Object.values(this.store.core.milestones).filter((item) => item.projectId === modal.projectId).sort((a, b) => a.order - b.order);
      const current = milestones.find((item) => item.taskIds.includes(modal.taskId));
      return `<dialog open class="modal small"><form method="dialog" data-form="move"><div class="modal-header"><h2>Move task</h2>${close}</div><input type="hidden" name="projectId" value="${this.modal.projectId}"/><input type="hidden" name="taskId" value="${this.modal.taskId}"/><label>Destination<select name="milestoneId"><option value="">Unassigned</option>${milestones.map((item) => `<option value="${item.id}" ${current?.id === item.id ? 'selected' : ''}>${escapeHtml(item.title)}</option>`).join('')}</select></label><div class="modal-actions"><button type="button" data-action="close-modal">Cancel</button><button class="btn-primary">Move task</button></div></form></dialog>`;
    }
    if (this.modal.type === 'import') return `<dialog open class="modal small"><form method="dialog" data-form="import"><div class="modal-header"><h2>Import Goals data</h2>${close}</div><label>JSON export<input name="file" type="file" accept="application/json,.json" required/></label><label>Mode<select name="mode"><option value="merge">Merge with current data</option><option value="replace">Replace after automatic backup</option></select></label><div class="modal-actions"><button type="button" data-action="close-modal">Cancel</button><button class="btn-primary">Preview import</button></div></form></dialog>`;
    return `<dialog open class="modal small mobile-more-modal"><div class="modal-header"><h2>More</h2>${close}</div><div class="button-stack">${navItems.slice(4).map((item) => `<button data-route="${item.route}">${item.icon} ${item.label}</button>`).join('')}</div></dialog>`;
  }

  private async onClick(event: Event): Promise<void> {
    const target = (event.target as HTMLElement).closest<HTMLElement>('[data-route],[data-action]');
    if (!target) return;
    const route = target.dataset.route as Route | undefined;
    if (route) { this.route = route; this.modal = null; window.scrollTo(0, 0); this.render(); return; }
    const action = target.dataset.action;
    const id = target.dataset.id;
    try {
      switch (action) {
        case 'open-project': if (id) { this.selectedProjectId = id; this.route = 'detail'; window.scrollTo(0, 0); } break;
        case 'open-task': if (id) { const api = getPluginApi(); if (api && typeof api.selectTask === 'function') await api.selectTask(id); } break;
        case 'new-project': this.modal = { type: 'project' }; break;
        case 'edit-project': if (id) this.modal = { type: 'project', projectId: id }; break;
        case 'new-milestone': if (target.dataset.projectId) this.modal = { type: 'milestone', projectId: target.dataset.projectId }; break;
        case 'edit-milestone': { const item = id ? this.store.core.milestones[id] : null; if (item) this.modal = { type: 'milestone', projectId: item.projectId, id: item.id }; break; }
        case 'delete-milestone': if (id && confirm('Delete this milestone? Its tasks remain in the project and become Unassigned.')) { this.services.milestones.delete(id); this.modal = null; } break;
        case 'new-task': if (target.dataset.projectId) this.modal = { type: 'task', projectId: target.dataset.projectId }; break;
        case 'move-task': if (id && target.dataset.projectId) this.modal = { type: 'move', projectId: target.dataset.projectId, taskId: id }; break;
        case 'refresh': await this.nativeStore.refresh(); showMessage('Projects and tasks refreshed.', 'SUCCESS'); break;
        case 'export': await this.store.exportData(); break;
        case 'import': this.modal = { type: 'import' }; break;
        case 'mobile-more': this.modal = { type: 'more' }; break;
        case 'toggle-sidebar': this.services.settings.update({ sidebarCollapsed: !this.store.core.settings.sidebarCollapsed }); break;
        case 'close-modal': this.modal = null; break;
        case 'dismiss-error': this.store.resetError(); break;
      }
      this.render();
    } catch (error) { this.handleError(error); }
  }

  private async onSubmit(event: Event): Promise<void> {
    const form = event.target as HTMLFormElement;
    if (!form.matches('[data-form]')) return;
    event.preventDefault();
    const data = new FormData(form);
    try {
      switch (form.dataset.form) {
        case 'project': {
          const api = getPluginApi();
          let projectId = formString(data, 'projectId');
          const title = formString(data, 'title');
          if (!projectId) {
            if (!api || typeof api.addProject !== 'function') throw new Error('Project creation is unavailable in this host.');
            projectId = await api.addProject({ title });
            await this.nativeStore.refresh();
          } else if (api && typeof api.updateProject === 'function') await api.updateProject(projectId, { title });
          const config: Partial<ProjectGoalConfig> = { priority: formString(data, 'priority') as GoalPriority, startDate: nullDate(formString(data, 'startDate')), targetDate: nullDate(formString(data, 'targetDate')), description: formString(data, 'description'), notes: formString(data, 'notes'), isPinned: data.has('isPinned') };
          this.services.goals.update(projectId, config);
          this.selectedProjectId = projectId; this.route = 'detail'; this.modal = null; await this.nativeStore.refresh(); break;
        }
        case 'milestone': {
          const id = formString(data, 'id'); const projectId = formString(data, 'projectId');
          const input = { title: formString(data, 'title'), dueDate: nullDate(formString(data, 'dueDate')), description: formString(data, 'description') };
          if (id) this.services.milestones.update(id, input); else this.services.milestones.create(projectId, input.title, input);
          this.modal = null; break;
        }
        case 'task': {
          const api = getPluginApi(); if (!api || typeof api.addTask !== 'function') throw new Error('Task creation is unavailable in this host.');
          const projectId = formString(data, 'projectId'); const milestoneId = formString(data, 'milestoneId') || null;
          const taskId = await api.addTask({ title: formString(data, 'title'), projectId, dueDay: nullDate(formString(data, 'dueDay')) });
          if (milestoneId) this.services.milestones.moveTask(projectId, taskId, milestoneId);
          await this.nativeStore.refresh(); this.modal = null; break;
        }
        case 'move': this.services.milestones.moveTask(formString(data, 'projectId'), formString(data, 'taskId'), formString(data, 'milestoneId') || null); this.modal = null; break;
        case 'settings': this.services.settings.update({ healthThresholds: { ahead: formNumber(data, 'ahead'), onTrack: formNumber(data, 'onTrack'), atRisk: formNumber(data, 'atRisk') }, dueSoonDays: formNumber(data, 'dueSoonDays', 7) }); showMessage('Settings saved.', 'SUCCESS'); break;
        case 'import': {
          const file = data.get('file'); if (!(file instanceof File)) throw new Error('Choose a JSON export.');
          const bundle = parseImportBundle(await file.text());
          const summary = `Import preview\n\n${Object.keys(bundle.core.projectGoals).length} project configurations\n${Object.keys(bundle.core.milestones).length} milestones\n\nContinue?`;
          if (confirm(summary)) { await this.store.importData(bundle, formString(data, 'mode') as 'merge' | 'replace'); this.modal = null; showMessage('Goals data imported.', 'SUCCESS'); }
          break;
        }
      }
      this.render();
    } catch (error) { this.handleError(error); }
  }

  private onChange(event: Event): void {
    const target = event.target as HTMLInputElement;
    if (target.dataset.filter === 'search') { this.search = target.value; this.render(); }
  }

  private onDragStart(event: DragEvent): void {
    const card = (event.target as HTMLElement).closest<HTMLElement>('[data-task-id][data-project-id]');
    if (!card) return;
    this.draggedTaskId = card.dataset.taskId ?? null;
    this.draggedProjectId = card.dataset.projectId ?? null;
    event.dataTransfer?.setData('text/plain', this.draggedTaskId ?? '');
    if (event.dataTransfer) event.dataTransfer.effectAllowed = 'move';
  }

  private onDragOver(event: DragEvent): void {
    const column = (event.target as HTMLElement).closest<HTMLElement>('[data-drop-project]');
    if (!column || column.dataset.dropProject !== this.draggedProjectId) return;
    event.preventDefault();
    column.classList.add('drag-over');
    if (event.dataTransfer) event.dataTransfer.dropEffect = 'move';
  }

  private onDragLeave(event: DragEvent): void {
    const column = (event.target as HTMLElement).closest<HTMLElement>('[data-drop-project]');
    if (column && !column.contains(event.relatedTarget as Node | null)) column.classList.remove('drag-over');
  }

  private onDrop(event: DragEvent): void {
    const column = (event.target as HTMLElement).closest<HTMLElement>('[data-drop-project]');
    if (!column || !this.draggedTaskId || column.dataset.dropProject !== this.draggedProjectId) return;
    event.preventDefault();
    column.classList.remove('drag-over');
    try {
      this.services.milestones.moveTask(column.dataset.dropProject!, this.draggedTaskId, column.dataset.dropMilestone || null);
    } catch (error) {
      this.handleError(error);
    } finally {
      this.draggedTaskId = null; this.draggedProjectId = null;
    }
  }

  private handleError(error: unknown): void {
    const message = error instanceof Error ? error.message : String(error);
    showMessage(message, 'ERROR');
    this.store.status.error = message;
    this.render();
  }

  private renderFatal(): string {
    return `<section class="page"><div class="empty-state"><h2>Goals encountered an error</h2><p>${escapeHtml(this.fatalError?.message ?? 'Unknown error')}</p><button data-action="export">Export Goals backup</button></div></section>`;
  }
}
