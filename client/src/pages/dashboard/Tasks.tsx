import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { Plus, Trash2, CheckCircle2, RefreshCw, Circle } from 'lucide-react';
import { PageHeader, EmptyState } from '@/components/dashboard/common';
import { Button } from '@/components/ui/button';
import { Badge, statusStyles } from '@/components/ui/badge';
import { Dialog } from '@/components/ui/dialog';
import { Input, Textarea } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { tasksApi, type TaskInput } from '@/services/tasks';
import { contactsApi } from '@/services/contacts';
import { ApiError } from '@/services/api';
import { formatDate } from '@/lib/utils';
import type { Contact, Task, TaskPriority, TaskStatus } from '@/types';

const FILTERS: (TaskStatus | 'all')[] = ['all', 'todo', 'in_progress', 'done', 'archived'];
const PRIORITY_LABEL: Record<TaskPriority, string> = { low: 'Low', medium: 'Medium', high: 'High' };

export function Tasks() {
  const [searchParams] = useSearchParams();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<TaskStatus | 'all'>((searchParams.get('filter') as TaskStatus | 'all') || 'all');
  const [dialogOpen, setDialogOpen] = useState(searchParams.get('open') === 'task');
  const [editing, setEditing] = useState<Task | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [dueDate, setDueDate] = useState('');
  const [contactId, setContactId] = useState<string>('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [t, c] = await Promise.all([tasksApi.list(filter), contactsApi.list()]);
      setTasks(t.tasks);
      setContacts(c.contacts);
    } catch {
      toast.error('Failed to load tasks');
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    load();
  }, [load]);

  const openCreate = () => {
    setEditing(null);
    setTitle('');
    setDescription('');
    setPriority('medium');
    setDueDate('');
    setContactId('');
    setError(null);
    setDialogOpen(true);
  };

  const openEdit = (t: Task) => {
    setEditing(t);
    setTitle(t.title);
    setDescription(t.description);
    setPriority(t.priority);
    setDueDate(t.dueDate ? t.dueDate.slice(0, 10) : '');
    setContactId(t.contactId ?? '');
    setError(null);
    setDialogOpen(true);
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!title.trim()) {
      setError('Title is required.');
      return;
    }
    setSaving(true);
    try {
      const payload: TaskInput = {
        title: title.trim(),
        description,
        priority,
        dueDate: dueDate ? new Date(`${dueDate}T12:00:00`).toISOString() : null,
        contactId: contactId || null,
        status: editing?.status ?? 'todo',
      };
      const res = editing ? await tasksApi.update(editing.id, payload) : await tasksApi.create(payload);
      toast.success(editing ? 'Task updated' : 'Task created');
      setTasks((prev) => (editing ? prev.map((x) => (x.id === res.task.id ? res.task : x)) : [res.task, ...prev]));
      setDialogOpen(false);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to save task.');
    } finally {
      setSaving(false);
    }
  };

  const setStatus = async (t: Task, status: TaskStatus) => {
    const res = await tasksApi.update(t.id, { status });
    setTasks((prev) => prev.map((x) => (x.id === t.id ? res.task : x)));
  };

  const remove = async (t: Task) => {
    if (!window.confirm(`Delete "${t.title}"?`)) return;
    await tasksApi.remove(t.id);
    setTasks((prev) => prev.filter((x) => x.id !== t.id));
    toast.success('Task deleted');
  };

  return (
    <>
      <PageHeader
        title="Tasks"
        description="Everything that needs doing, organized."
        actions={
          <Button size="sm" icon={<Plus className="h-4 w-4" />} onClick={openCreate}>
            New task
          </Button>
        }
      />

      <div className="mb-6 flex flex-wrap gap-1.5">
        {FILTERS.map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
              filter === f ? 'bg-primary text-primary-foreground' : 'bg-secondary/70 text-muted-foreground hover:bg-secondary'
            }`}
          >
            {f === 'all' ? 'All' : f.replace('_', ' ')}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="skeleton h-16 w-full" />
          ))}
        </div>
      ) : tasks.length === 0 ? (
        <EmptyState
          icon={<CheckCircle2 className="h-6 w-6" />}
          title="No tasks yet"
          description="Create a task to start tracking your work."
          action={
            <Button onClick={openCreate}>
              <Plus className="h-4 w-4" /> New task
            </Button>
          }
        />
      ) : (
        <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
          {tasks.map((t) => (
            <li key={t.id} className="group flex flex-col gap-3 p-4 transition-colors hover:bg-secondary/30 sm:flex-row sm:items-center">
              <button
                onClick={() => setStatus(t, t.status === 'done' ? 'todo' : 'done')}
                aria-label={t.status === 'done' ? 'Mark as not done' : 'Mark as done'}
                className={`shrink-0 transition-colors ${
                  t.status === 'done' ? 'text-emerald-500' : 'text-muted-foreground hover:text-emerald-500'
                }`}
              >
                {t.status === 'done' ? <CheckCircle2 className="h-5 w-5" /> : <Circle className="h-5 w-5" />}
              </button>

              <div className="min-w-0 flex-1">
                <p className={`truncate text-sm font-medium ${t.status === 'done' ? 'text-muted-foreground line-through' : 'text-foreground'}`}>
                  {t.title}
                </p>
                {t.contactName && <p className="truncate text-xs text-muted-foreground">{t.contactName}</p>}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Badge className={statusStyles[t.priority]}>{PRIORITY_LABEL[t.priority]}</Badge>
                <span className="text-xs text-muted-foreground">{t.dueDate ? formatDate(t.dueDate) : 'No due'}</span>
                <select
                  aria-label="Change status"
                  value={t.status}
                  onChange={(e) => setStatus(t, e.target.value as TaskStatus)}
                  className="rounded-md border border-border bg-background px-1.5 py-1 text-xs font-medium text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                >
                  {FILTERS.filter((f) => f !== 'all').map((s) => (
                    <option key={s} value={s}>{s.replace('_', ' ')}</option>
                  ))}
                </select>
                <div className="flex items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                  <button onClick={() => openEdit(t)} aria-label="Edit" className="rounded-md p-1.5 text-muted-foreground hover:bg-secondary hover:text-foreground">
                    <RefreshCw className="h-3.5 w-3.5" />
                  </button>
                  <button onClick={() => remove(t)} aria-label="Delete" className="rounded-md p-1.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      <Dialog
        open={dialogOpen}
        onClose={() => !saving && setDialogOpen(false)}
        title={editing ? 'Edit task' : 'New task'}
        description={editing ? 'Update this task.' : 'Add something to your list.'}
      >
        {error && (
          <div role="alert" className="mb-4 rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
            {error}
          </div>
        )}
        <form onSubmit={submit} className="grid gap-4">
          <div className="space-y-1.5">
            <Label htmlFor="taskTitle">Title *</Label>
            <Input id="taskTitle" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Follow up with Northwind" required />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="taskDesc">Description</Label>
            <Textarea id="taskDesc" rows={2} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Optional details…" />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="taskPriority">Priority</Label>
              <Select id="taskPriority" value={priority} onChange={(e) => setPriority(e.target.value as TaskPriority)}>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="taskDue">Due date</Label>
              <Input id="taskDue" type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="taskContact">Linked contact</Label>
            <Select id="taskContact" value={contactId} onChange={(e) => setContactId(e.target.value)}>
              <option value="">None</option>
              {contacts.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.firstName} {c.lastName}
                  {c.company ? ` — ${c.company}` : ''}
                </option>
              ))}
            </Select>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setDialogOpen(false)} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              {editing ? 'Save changes' : 'Create task'}
            </Button>
          </div>
        </form>
      </Dialog>
    </>
  );
}