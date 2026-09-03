import { useCallback, useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { Lightbulb, Plus, Trash2, Pencil, ArrowRight, Sparkles } from 'lucide-react';
import { PageHeader, EmptyState } from '@/components/dashboard/common';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input, Textarea } from '@/components/ui/input';
import { lifeApi } from '@/services/life';
import { aiApi } from '@/services/ai';
import { errText, useCrudList, ListSkeleton, LoadError, Field, FormDialog } from '@/components/dashboard/v3shared';
import { timeAgo } from '@/lib/utils';
import type { Idea, Blueprint } from '@/types/v3';

const STAGES = ['seed', 'exploring', 'validating', 'building', 'shipped'];

/** Idea → Reality engine (FR-08): stage pipeline + AI reality plan. */
export function Ideas() {
  const loader = useCallback(() => lifeApi.ideas.list(), []);
  const { items: ideas, setItems, loading, failed, reload } = useCrudList(loader);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Idea | null>(null);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [tags, setTags] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const openCreate = () => {
    setEditing(null);
    setTitle('');
    setContent('');
    setTags('');
    setError(null);
    setOpen(true);
  };

  const openEdit = (idea: Idea) => {
    setEditing(idea);
    setTitle(idea.title);
    setContent(idea.content ?? '');
    setTags((idea.tags ?? []).join(', '));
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
      content: content || null,
      tags: tags.split(',').map((t) => t.trim().toLowerCase()).filter(Boolean),
      stage: editing?.stage ?? 'seed',
    };
    try {
      if (editing) {
        const idea = await lifeApi.ideas.update(editing.id, body);
        setItems((prev) => prev.map((x) => (x.id === idea.id ? idea : x)));
      } else {
        const created = await lifeApi.ideas.create(body);
        setItems((prev) => [...prev, created]);
      }
      setOpen(false);
    } catch (err) {
      setError(errText(err));
    } finally {
      setSaving(false);
    }
  };

  const advance = async (idea: Idea) => {
    const idx = STAGES.indexOf(idea.stage ?? 'seed');
    const next = STAGES[Math.min(idx + 1, STAGES.length - 1)];
    if (next === idea.stage) return;
    try {
      const updated = await lifeApi.ideas.update(idea.id, { stage: next });
      setItems((prev) => prev.map((x) => (x.id === idea.id ? updated : x)));
      toast.success(`Moved to “${next}”`);
    } catch (err) {
      toast.error(errText(err));
    }
  };

  const remove = async (idea: Idea) => {
    if (!window.confirm(`Delete idea "${idea.title}"?`)) return;
    try {
      await lifeApi.ideas.remove(idea.id);
      setItems((prev) => prev.filter((x) => x.id !== idea.id));
      toast.success('Idea deleted');
    } catch (err) {
      toast.error(errText(err));
    }
  };

  return (
    <>
      <PageHeader
        title="Ideas"
        description="From spark to shipped — one honest stage at a time."
        actions={
          <Button size="sm" icon={<Plus className="h-4 w-4" />} onClick={openCreate}>
            New idea
          </Button>
        }
      />
      {loading ? (
        <ListSkeleton rows={3} className="h-36" />
      ) : failed ? (
        <LoadError onRetry={reload} />
      ) : ideas.length === 0 ? (
        <Card>
          <CardContent>
            <EmptyState
              icon={<Lightbulb className="h-6 w-6" />}
              title="No ideas captured"
              description="Write the spark down now — Reality Engine turns it into a plan when you're ready."
              action={
                <Button size="sm" onClick={openCreate}>
                  Capture an idea
                </Button>
              }
            />
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {ideas.map((idea) => (
            <IdeaCard key={idea.id} idea={idea} onEdit={openEdit} onAdvance={advance} onDelete={remove} />
          ))}
        </div>
      )}

      <FormDialog
        open={open}
        onClose={() => setOpen(false)}
        title={editing ? 'Edit idea' : 'New idea'}
        submitLabel={editing ? 'Save changes' : 'Capture idea'}
        saving={saving}
        error={error}
        onSubmit={submit}
      >
        <Field label="Title *" htmlFor="ideaTitle">
          <Input id="ideaTitle" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="AI code reviewer for juniors" required />
        </Field>
        <Field label="The idea" htmlFor="ideaContent">
          <Textarea id="ideaContent" rows={4} value={content} onChange={(e) => setContent(e.target.value)} placeholder="Problem, angle, why now…" />
        </Field>
        <Field label="Tags" htmlFor="ideaTags">
          <Input id="ideaTags" value={tags} onChange={(e) => setTags(e.target.value)} placeholder="ai, saas (comma separated)" />
        </Field>
      </FormDialog>
    </>
  );
}

function IdeaCard({
  idea,
  onEdit,
  onAdvance,
  onDelete,
}: {
  idea: Idea;
  onEdit: (i: Idea) => void;
  onAdvance: (i: Idea) => void;
  onDelete: (i: Idea) => void;
}) {
  const [plan, setPlan] = useState<Blueprint | null>(null);
  const [planLoading, setPlanLoading] = useState(false);
  const stageIdx = STAGES.indexOf(idea.stage ?? 'seed');
  const isFinal = stageIdx >= STAGES.length - 1;

  const realityPlan = async () => {
    setPlanLoading(true);
    try {
      setPlan(await aiApi.goalBlueprint(idea.title, 30));
    } catch (e) {
      toast.error(errText(e));
    } finally {
      setPlanLoading(false);
    }
  };

  return (
    <Card className="flex flex-col">
      <CardHeader className="flex-row items-start justify-between space-y-0 pb-2">
        <div className="min-w-0">
          <CardTitle className="leading-snug">{idea.title}</CardTitle>
          <div className="mt-1.5 flex flex-wrap gap-1">
            {(idea.tags ?? []).map((t) => (
              <Badge key={t} className="bg-transparent text-[10px] text-muted-foreground">#{t}</Badge>
            ))}
          </div>
        </div>
        <div className="flex shrink-0 gap-0.5">
          <button onClick={() => onEdit(idea)} aria-label="Edit idea" className="rounded-md p-1.5 text-muted-foreground hover:bg-secondary hover:text-foreground">
            <Pencil className="h-3.5 w-3.5" />
          </button>
          <button onClick={() => onDelete(idea)} aria-label="Delete idea" className="rounded-md p-1.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive">
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col">
        {idea.content && <CardDescription className="line-clamp-3">{idea.content}</CardDescription>}

        {/* Idea health meter (stage = current state, not quality) */}
        <div className="mt-4 flex gap-1" aria-label={`Stage: ${idea.stage ?? 'seed'}`}>
          {STAGES.map((s, i) => (
            <div
              key={s}
              title={s}
              className={`h-1.5 flex-1 rounded-full transition-colors ${i <= stageIdx ? 'bg-primary' : 'bg-muted'}`}
            />
          ))}
        </div>
        <p className="mt-1.5 flex items-center justify-between text-xs text-muted-foreground">
          <span className="font-medium capitalize text-foreground">{idea.stage ?? 'seed'}</span>
          <span>{timeAgo(idea.createdAt)}</span>
        </p>

        <div className="mt-3 flex gap-2">
          {!isFinal && (
            <Button size="sm" variant="outline" icon={<ArrowRight className="h-3.5 w-3.5" />} onClick={() => onAdvance(idea)}>
              Advance stage
            </Button>
          )}
          <Button size="sm" variant="ghost" icon={<Sparkles className="h-3.5 w-3.5" />} loading={planLoading} onClick={realityPlan}>
            Reality plan
          </Button>
        </div>

        {plan && (
          <div className="mt-3 rounded-lg border border-primary/30 bg-primary/5 p-3">
            <p className="text-xs font-semibold text-foreground">Estimated route (30 days)</p>
            <ul className="mt-1.5 list-inside list-disc space-y-0.5 text-xs text-muted-foreground">
              {(plan.tasks ?? plan.milestones ?? []).slice(0, 5).map((t, i) => (
                <li key={i}>{t.title}</li>
              ))}
            </ul>
          </div>
        )}
      </CardContent>
    </Card>
  );
}