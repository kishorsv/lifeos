import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { Target, Sparkles, ChevronRight, Trash2, Plus, Check } from 'lucide-react';
import { PageHeader, EmptyState } from '@/components/dashboard/common';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge, statusStyles } from '@/components/ui/badge';
import { Input, Textarea } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { lifeApi } from '@/services/life';
import { aiApi } from '@/services/ai';
import { errText, useCrudList, ListSkeleton, LoadError, Field, FormDialog } from '@/components/dashboard/v3shared';
import { formatDate, cn } from '@/lib/utils';
import type { Goal, Milestone, Blueprint } from '@/types/v3';

const CATEGORIES = ['personal', 'career', 'health', 'finance', 'learning', 'relationships'];
const PRIORITIES = ['low', 'medium', 'high'];

/** Goals (FR-04/11) — Goal GPS tracker + milestones + AI blueprint. */
export function Goals() {
  const loader = useCallback(() => lifeApi.goals.list(), []);
  const { items: goals, setItems, loading, failed, reload } = useCrudList(loader);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Goal | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('personal');
  const [priority, setPriority] = useState('medium');
  const [targetDate, setTargetDate] = useState('');
  const [why, setWhy] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const openCreate = () => {
    setEditing(null);
    setTitle('');
    setDescription('');
    setCategory('personal');
    setPriority('medium');
    setTargetDate('');
    setWhy('');
    setError(null);
    setOpen(true);
  };

  const openEdit = (g: Goal) => {
    setEditing(g);
    setTitle(g.title);
    setDescription(g.description ?? '');
    setCategory(g.category ?? 'personal');
    setPriority(g.priority ?? 'medium');
    setTargetDate(g.targetDate ? g.targetDate.slice(0, 10) : '');
    setWhy(g.why ?? '');
    setError(null);
    setOpen(true);
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Title is required.');
      return;
    }
    setSaving(true);
    setError(null);
    const body = {
      title: title.trim(),
      description: description || null,
      category,
      priority,
      targetDate: targetDate || null,
      why: why || null,
      status: editing?.status ?? 'active',
    };
    try {
      if (editing) {
        const g = await lifeApi.goals.update(editing.id, body);
        setItems((prev) => prev.map((p) => (p.id === g.id ? g : p)));
      } else {
        const created = await lifeApi.goals.create(body);
        setItems((prev) => [...prev, created]);
      }
      setOpen(false);
    } catch (err) {
      setError(errText(err));
    } finally {
      setSaving(false);
    }
  };

  const remove = async (g: Goal) => {
    if (!window.confirm(`Delete goal "${g.title}"? This cannot be undone.`)) return;
    try {
      await lifeApi.goals.remove(g.id);
      setItems((prev) => prev.filter((p) => p.id !== g.id));
      toast.success('Goal deleted');
    } catch (err) {
      toast.error(errText(err));
    }
  };

  return (
    <>
      <PageHeader
        title="Goals"
        description="Your destinations — with the route and milestones in between."
        actions={
          <Button size="sm" icon={<Plus className="h-4 w-4" />} onClick={openCreate}>
            New goal
          </Button>
        }
      />
      {loading ? (
        <ListSkeleton rows={3} className="h-36" />
      ) : failed ? (
        <LoadError onRetry={reload} />
      ) : goals.length === 0 ? (
        <Card>
          <CardContent>
            <EmptyState
              icon={<Target className="h-6 w-6" />}
              title="No goals yet"
              description="Name what matters. LifeOS helps you break it into a route."
              action={
                <Button size="sm" onClick={openCreate}>
                  Create your first goal
                </Button>
              }
            />
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {goals.map((g) => (
            <GoalCard key={g.id} goal={g} onEdit={openEdit} onDelete={remove} />
          ))}
        </div>
      )}

      <FormDialog
        open={open}
        onClose={() => setOpen(false)}
        title={editing ? 'Edit goal' : 'New goal'}
        description="Tell LifeOS what you want and why — it plans the route."
        submitLabel={editing ? 'Save changes' : 'Create goal'}
        saving={saving}
        error={error}
        onSubmit={submit}
      >
        <Field label="Title *" htmlFor="goalTitle">
          <Input id="goalTitle" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Launch my portfolio site" required />
        </Field>
        <Field label="Why it matters" htmlFor="goalWhy">
          <Textarea id="goalWhy" rows={2} value={why} onChange={(e) => setWhy(e.target.value)} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Category" htmlFor="goalCat">
            <Select id="goalCat" value={category} onChange={(e) => setCategory(e.target.value)}>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </Select>
          </Field>
          <Field label="Priority" htmlFor="goalPri">
            <Select id="goalPri" value={priority} onChange={(e) => setPriority(e.target.value)}>
              {PRIORITIES.map((p) => (
                <option key={p} value={p}>{p}</option>
              ))}
            </Select>
          </Field>
          <Field label="Target date" htmlFor="goalDue">
            <Input id="goalDue" type="date" value={targetDate} onChange={(e) => setTargetDate(e.target.value)} />
          </Field>
        </div>
        <Field label="Description" htmlFor="goalDesc">
          <Textarea id="goalDesc" rows={2} value={description} onChange={(e) => setDescription(e.target.value)} />
        </Field>
      </FormDialog>
    </>
  );

}

function GoalCard({ goal, onEdit, onDelete }: { goal: Goal; onEdit: (g: Goal) => void; onDelete: (g: Goal) => void }) {
  const [expanded, setExpanded] = useState(false);
  return (
    <Card>
      <CardHeader className="flex-row items-start justify-between space-y-0">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <CardTitle className="truncate">{goal.title}</CardTitle>
            {goal.priority && (
              <span className={statusStyles[goal.priority] ?? ''}>
                <Badge>{goal.priority}</Badge>
              </span>
            )}
            {goal.category && <Badge className="bg-transparent text-muted-foreground">{goal.category}</Badge>}
          </div>
          {goal.description && <CardDescription className="mt-1 line-clamp-2">{goal.description}</CardDescription>}
        </div>
        <div className="flex shrink-0 gap-1">
          <button onClick={() => onEdit(goal)} aria-label="Edit goal" className="rounded-md p-1.5 text-muted-foreground hover:bg-secondary hover:text-foreground">
            <Sparkles className="h-3.5 w-3.5" />
          </button>
          <button onClick={() => onDelete(goal)} aria-label="Delete goal" className="rounded-md p-1.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive">
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </CardHeader>
      <CardContent>
        {/* Goal GPS progress */}
        <div className="flex items-center gap-3">
          <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-gradient-to-r from-primary to-accent transition-[width] duration-700"
              style={{ width: `${goal.progress ?? 0}%` }}
            />
          </div>
          <span className="shrink-0 text-xs font-semibold text-foreground">{goal.progress ?? 0}%</span>
        </div>
        {goal.targetDate && <p className="mt-2 text-xs text-muted-foreground">Target: {formatDate(goal.targetDate)}</p>}
        {goal.why && <p className="mt-1 text-xs italic text-muted-foreground">“{goal.why}”</p>}
        {expanded ? (
          <Milestones goalId={goal.id} goalTitle={goal.title} category={goal.category ?? undefined} />
        ) : (
          <Button size="sm" variant="ghost" className="mt-3" icon={<ChevronRight className="h-4 w-4" />} onClick={() => setExpanded(true)}>
            View route & milestones
          </Button>
        )}
      </CardContent>
    </Card>
  );
}

function Milestones({ goalId, goalTitle, category }: { goalId: string; goalTitle: string; category?: string }) {
  const [items, setItems] = useState<Milestone[] | null>(null);
  const [bp, setBp] = useState<Blueprint | null>(null);
  const [bpLoading, setBpLoading] = useState(false);
  const [bpOpen, setBpOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDue, setNewDue] = useState('');
  const [adding, setAdding] = useState(false);

  const load = useCallback(() => {
    lifeApi.milestones
      .forGoal(goalId)
      .then(setItems)
      .catch(() => setItems([]));
  }, [goalId]);

  useEffect(() => {
    load();
  }, [load]);

  const toggle = async (m: Milestone) => {
    try {
      const updated = await lifeApi.milestones.update(m.id, { done: !m.done });
      setItems((prev) => prev?.map((p) => (p.id === m.id ? updated : p)) ?? null);
    } catch (e) {
      toast.error(errText(e));
    }
  };

  const add = async (e: FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    setAdding(true);
    try {
      const m = await lifeApi.milestones.create({ goalId, title: newTitle.trim(), dueDate: newDue || null, done: false });
      setItems((prev) => [...(prev ?? []), m]);
      setNewTitle('');
      setNewDue('');
    } catch (err) {
      toast.error(errText(err));
    } finally {
      setAdding(false);
    }
  };

  const removeM = async (m: Milestone) => {
    try {
      await lifeApi.milestones.remove(m.id);
      setItems((prev) => prev?.filter((p) => p.id !== m.id) ?? null);
    } catch (e) {
      toast.error(errText(e));
    }
  };

  const generateBp = async () => {
    setBpLoading(true);
    try {
      setBp(await aiApi.goalBlueprint(goalTitle, 30, category));
      setBpOpen(true);
    } catch (e) {
      toast.error(errText(e));
    } finally {
      setBpLoading(false);
    }
  };

  const applyBp = async () => {
    if (!bp?.milestones?.length) return;
    try {
      const created: Milestone[] = [];
      for (let i = 0; i < bp.milestones.length; i++) {
        const m = bp.milestones[i];
        created.push(await lifeApi.milestones.create({ goalId, title: m.title ?? `Step ${i + 1}`, dueDate: m.dueDate ?? null, done: false }));
      }
      setItems((prev) => [...(prev ?? []), ...created]);
      setBpOpen(false);
      toast.success(`${created.length} milestones added to the route`);
    } catch (e) {
      toast.error(errText(e));
    }
  };

  return (
    <div className="mt-4 rounded-xl border border-border/70 bg-secondary/30 p-3">
      <div className="mb-2 flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Route · milestones</span>
        <Button size="sm" variant="ghost" loading={bpLoading} onClick={generateBp} icon={<Sparkles className="h-3.5 w-3.5" />}>
          AI blueprint
        </Button>
      </div>
      {items === null ? (
        <p className="py-2 text-sm text-muted-foreground">Loading…</p>
      ) : (
        <ul className="space-y-1.5">
          {items.map((m) => (
            <li key={m.id} className="group flex items-center gap-2 text-sm">
              <button
                onClick={() => toggle(m)}
                aria-label={m.done ? 'Mark milestone incomplete' : 'Mark milestone done'}
                className={cn(
                  'flex h-4.5 w-4.5 h-[18px] w-[18px] shrink-0 items-center justify-center rounded border transition-colors',
                  m.done ? 'border-primary bg-primary text-primary-foreground' : 'border-input hover:border-primary',
                )}
              >
                {m.done && <Check className="h-3 w-3" />}
              </button>
              <span className={cn('flex-1', m.done ? 'text-muted-foreground line-through' : 'text-foreground')}>{m.title}</span>
              {m.dueDate && <span className="shrink-0 text-xs text-muted-foreground">{formatDate(m.dueDate)}</span>}
              <button onClick={() => removeM(m)} aria-label="Delete milestone" className="rounded p-1 text-muted-foreground opacity-0 transition-opacity hover:text-destructive group-hover:opacity-100">
                <Trash2 className="h-3 w-3" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <form onSubmit={add} className="mt-3 flex gap-2">
        <Input value={newTitle} onChange={(e) => setNewTitle(e.target.value)} placeholder="Add a milestone…" aria-label="New milestone" className="h-8 text-xs" />
        <Input type="date" value={newDue} onChange={(e) => setNewDue(e.target.value)} aria-label="Milestone due date" className="h-8 w-36 text-xs" />
        <Button type="submit" size="sm" variant="outline" loading={adding} disabled={!newTitle.trim()}>
          Add
        </Button>
      </form>

      {/* AI blueprint preview — Suggest → Confirm → Apply */}
      {bpOpen && bp && (
        <div className="mt-3 rounded-lg border border-primary/30 bg-primary/5 p-3">
          <p className="text-xs font-semibold text-foreground">AI-generated route (estimated)</p>
          {bp.summary && <p className="mt-1 text-xs text-muted-foreground">{bp.summary}</p>}
          <ul className="mt-2 list-inside list-disc space-y-0.5 text-xs text-foreground">
            {(bp.milestones ?? []).map((m, i) => (
              <li key={i}>{m.title ?? 'Step'}</li>
            ))}
          </ul>
          <div className="mt-2 flex gap-2">
            <Button size="sm" onClick={applyBp}>Create these milestones</Button>
            <Button size="sm" variant="ghost" onClick={() => setBpOpen(false)}>Discard</Button>
          </div>
        </div>
      )}
    </div>
  );
}