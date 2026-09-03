import { useCallback, useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { FolderKanban, Plus, Trash2, Pencil, AlertTriangle } from 'lucide-react';
import { PageHeader, EmptyState } from '@/components/dashboard/common';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge, statusStyles } from '@/components/ui/badge';
import { Input, Textarea } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { lifeApi } from '@/services/life';
import { errText, useCrudList, ListSkeleton, LoadError, Field, FormDialog } from '@/components/dashboard/v3shared';
import { formatDate } from '@/lib/utils';
import type { Project } from '@/types/v3';

const STATUSES = ['planned', 'active', 'paused', 'done'];

/** Project Health Radar (FR-17) — progress, deadline risk, status. */
export function Projects() {
  const loader = useCallback(() => lifeApi.projects.list(), []);
  const { items: projects, setItems, loading, failed, reload } = useCrudList(loader);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Project | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState('planned');
  const [progress, setProgress] = useState(0);
  const [dueDate, setDueDate] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const openCreate = () => {
    setEditing(null);
    setName('');
    setDescription('');
    setStatus('planned');
    setProgress(0);
    setDueDate('');
    setError(null);
    setOpen(true);
  };

  const openEdit = (p: Project) => {
    setEditing(p);
    setName(p.name);
    setDescription(p.description ?? '');
    setStatus(p.status ?? 'planned');
    setProgress(p.progress ?? 0);
    setDueDate(p.dueDate ? p.dueDate.slice(0, 10) : '');
    setError(null);
    setOpen(true);
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Name is required.');
      return;
    }
    setSaving(true);
    setError(null);
    const body = {
      name: name.trim(),
      description: description || null,
      status,
      progress: Number(progress) || 0,
      dueDate: dueDate || null,
    };
    try {
      if (editing) {
        const p = await lifeApi.projects.update(editing.id, body);
        setItems((prev) => prev.map((x) => (x.id === p.id ? p : x)));
      } else {
        const created = await lifeApi.projects.create(body);
        setItems((prev) => [...prev, created]);
      }
      setOpen(false);
    } catch (err) {
      setError(errText(err));
    } finally {
      setSaving(false);
    }
  };

  const remove = async (p: Project) => {
    if (!window.confirm(`Delete project "${p.name}"? This cannot be undone.`)) return;
    try {
      await lifeApi.projects.remove(p.id);
      setItems((prev) => prev.filter((x) => x.id !== p.id));
      toast.success('Project deleted');
    } catch (err) {
      toast.error(errText(err));
    }
  };

  return (
    <>
      <PageHeader
        title="Projects"
        description="Health radar for everything you're building."
        actions={
          <Button size="sm" icon={<Plus className="h-4 w-4" />} onClick={openCreate}>
            New project
          </Button>
        }
      />
      {loading ? (
        <ListSkeleton rows={3} className="h-32" />
      ) : failed ? (
        <LoadError onRetry={reload} />
      ) : projects.length === 0 ? (
        <Card>
          <CardContent>
            <EmptyState
              icon={<FolderKanban className="h-6 w-6" />}
              title="No projects yet"
              description="Projects group the work that moves a goal forward."
              action={
                <Button size="sm" onClick={openCreate}>
                  Create a project
                </Button>
              }
            />
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {projects.map((p) => (
            <ProjectCard key={p.id} project={p} onEdit={openEdit} onDelete={remove} />
          ))}
        </div>
      )}

      <FormDialog
        open={open}
        onClose={() => setOpen(false)}
        title={editing ? 'Edit project' : 'New project'}
        submitLabel={editing ? 'Save changes' : 'Create project'}
        saving={saving}
        error={error}
        onSubmit={submit}
      >
        <Field label="Name *" htmlFor="projName">
          <Input id="projName" value={name} onChange={(e) => setName(e.target.value)} placeholder="Portfolio website" required />
        </Field>
        <Field label="Description" htmlFor="projDesc">
          <Textarea id="projDesc" rows={2} value={description} onChange={(e) => setDescription(e.target.value)} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Status" htmlFor="projStatus">
            <Select id="projStatus" value={status} onChange={(e) => setStatus(e.target.value)}>
              {STATUSES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </Select>
          </Field>
          <Field label="Progress %" htmlFor="projProg">
            <Input id="projProg" type="number" min={0} max={100} value={progress} onChange={(e) => setProgress(Number(e.target.value))} />
          </Field>
          <Field label="Due date" htmlFor="projDue">
            <Input id="projDue" type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
          </Field>
        </div>
      </FormDialog>
    </>
  );
}

function ProjectCard({ project, onEdit, onDelete }: { project: Project; onEdit: (p: Project) => void; onDelete: (p: Project) => void }) {
  // Deadline risk: due within 7 days & not done → warn; overdue → high.
  const due = project.dueDate ? new Date(project.dueDate) : null;
  const daysLeft = due ? Math.ceil((due.getTime() - Date.now()) / 86_400_000) : null;
  const risk = project.status === 'done' ? 'ok' : daysLeft !== null && daysLeft < 0 ? 'overdue' : daysLeft !== null && daysLeft <= 7 ? 'soon' : 'ok';

  return (
    <Card>
      <CardHeader className="flex-row items-start justify-between space-y-0 pb-2">
        <div className="min-w-0">
          <CardTitle className="truncate">{project.name}</CardTitle>
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            {project.status && (
              <span className={statusStyles[project.status] ?? ''}>
                <Badge>{project.status.replace('_', ' ')}</Badge>
              </span>
            )}
            {risk === 'overdue' && (
              <span className="flex items-center gap-1 text-xs font-medium text-destructive">
                <AlertTriangle className="h-3 w-3" /> overdue
              </span>
            )}
            {risk === 'soon' && <Badge className="bg-transparent text-muted-foreground">due in {daysLeft}d</Badge>}
          </div>
        </div>
        <div className="flex shrink-0 gap-1">
          <button onClick={() => onEdit(project)} aria-label="Edit project" className="rounded-md p-1.5 text-muted-foreground hover:bg-secondary hover:text-foreground">
            <Pencil className="h-3.5 w-3.5" />
          </button>
          <button onClick={() => onDelete(project)} aria-label="Delete project" className="rounded-md p-1.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive">
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </CardHeader>
      <CardContent>
        {project.description && <CardDescription className="mb-3 line-clamp-2">{project.description}</CardDescription>}
        {/* Health radar bar */}
        <div className="flex items-center gap-3">
          <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
            <div
              className={`h-full rounded-full transition-[width] duration-700 ${
                (project.progress ?? 0) >= 70 ? 'bg-emerald-500' : (project.progress ?? 0) >= 30 ? 'bg-primary' : 'bg-amber-500'
              }`}
              style={{ width: `${project.progress ?? 0}%` }}
            />
          </div>
          <span className="shrink-0 text-xs font-semibold text-foreground">{project.progress ?? 0}%</span>
        </div>
        {project.dueDate && <p className="mt-2 text-xs text-muted-foreground">Due {formatDate(project.dueDate)}</p>}
      </CardContent>
    </Card>
  );
}