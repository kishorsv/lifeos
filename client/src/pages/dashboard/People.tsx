import { useCallback, useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { Users, Plus, Trash2, Pencil, MessageSquarePlus, CalendarClock } from 'lucide-react';
import { PageHeader, EmptyState } from '@/components/dashboard/common';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input, Textarea } from '@/components/ui/input';
import { lifeApi } from '@/services/life';
import { errText, useCrudList, ListSkeleton, LoadError, Field, FormDialog } from '@/components/dashboard/v3shared';
import { formatDate, timeAgo, cn } from '@/lib/utils';
import type { Person, Interaction } from '@/types/v3';

const INTERACTION_TYPES = ['call', 'meeting', 'message', 'email', 'follow-up'];

/** Relationship Intelligence (FR-13) — personal CRM with interaction timeline. */
export function People() {
  const loader = useCallback(() => lifeApi.people.list(), []);
  const { items: people, setItems, loading, failed, reload } = useCrudList(loader);
  const [selected, setSelected] = useState<Person | null>(null);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Person | null>(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [company, setCompany] = useState('');
  const [role, setRole] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const openCreate = () => {
    setEditing(null);
    setName('');
    setEmail('');
    setCompany('');
    setRole('');
    setNotes('');
    setError(null);
    setOpen(true);
  };

  const openEdit = (p: Person) => {
    setEditing(p);
    setName(p.name);
    setEmail(p.email ?? '');
    setCompany(p.company ?? '');
    setRole(p.role ?? '');
    setNotes(p.notes ?? '');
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
      email: email || null,
      company: company || null,
      role: role || null,
      notes: notes || null,
    };
    try {
      if (editing) {
        const p = await lifeApi.people.update(editing.id, body);
        setItems((prev) => prev.map((x) => (x.id === p.id ? p : x)));
        if (selected?.id === p.id) setSelected(p);
      } else {
        setItems((prev) => [...prev, await lifeApi.people.create(body)]);
      }
      setOpen(false);
    } catch (err) {
      setError(errText(err));
    } finally {
      setSaving(false);
    }
  };

  const remove = async (p: Person) => {
    if (!window.confirm(`Delete ${p.name} and unlink their interaction history?`)) return;
    try {
      await lifeApi.people.remove(p.id);
      setItems((prev) => prev.filter((x) => x.id !== p.id));
      if (selected?.id === p.id) setSelected(null);
      toast.success('Person deleted');
    } catch (err) {
      toast.error(errText(err));
    }
  };

  return (
    <>
      <PageHeader
        title="People"
        description="Relationships with memory — who, when, and what's next."
        actions={
          <Button size="sm" icon={<Plus className="h-4 w-4" />} onClick={openCreate}>
            Add person
          </Button>
        }
      />
      {loading ? (
        <ListSkeleton rows={3} className="h-20" />
      ) : failed ? (
        <LoadError onRetry={reload} />
      ) : people.length === 0 ? (
        <Card>
          <CardContent>
            <EmptyState
              icon={<Users className="h-6 w-6" />}
              title="No people yet"
              description="Add the people who matter — LifeOS remembers the conversations."
              action={
                <Button size="sm" onClick={openCreate}>
                  Add your first person
                </Button>
              }
            />
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
          {/* Person list */}
          <div className="grid gap-2 self-start">
            {people.map((p) => (
              <button
                key={p.id}
                onClick={() => setSelected(p === selected ? null : p)}
                className={cn(
                  'rounded-xl border p-3 text-left transition-colors',
                  selected?.id === p.id ? 'border-primary/50 bg-primary/5' : 'border-border hover:bg-secondary/50',
                )}
              >
                <div className="flex items-center gap-2">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                    {p.name.slice(0, 1).toUpperCase()}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-foreground">{p.name}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {[p.role, p.company].filter(Boolean).join(' · ') || p.email || '—'}
                    </p>
                  </div>
                  <span
                    role="button"
                    tabIndex={0}
                    onClick={(e) => {
                      e.stopPropagation();
                      openEdit(p);
                    }}
                    onKeyDown={(e) => e.key === 'Enter' && openEdit(p)}
                    aria-label={`Edit ${p.name}`}
                    className="rounded-md p-1.5 text-muted-foreground hover:bg-secondary hover:text-foreground"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </span>
                  <span
                    role="button"
                    tabIndex={0}
                    onClick={(e) => {
                      e.stopPropagation();
                      remove(p);
                    }}
                    onKeyDown={(e) => e.key === 'Enter' && remove(p)}
                    aria-label={`Delete ${p.name}`}
                    className="rounded-md p-1.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </span>
                </div>
              </button>
            ))}
          </div>

          {/* Detail / timeline */}
          {selected ? (
            <PersonTimeline person={selected} />
          ) : (
            <Card className="self-start">
              <CardContent>
                <EmptyState icon={<Users className="h-6 w-6" />} title="Select a person" description="Their interaction timeline appears here." />
              </CardContent>
            </Card>
          )}
        </div>
      )}

      <FormDialog
        open={open}
        onClose={() => setOpen(false)}
        title={editing ? 'Edit person' : 'New person'}
        submitLabel={editing ? 'Save changes' : 'Add person'}
        saving={saving}
        error={error}
        onSubmit={submit}
      >
        <Field label="Name *" htmlFor="pName">
          <Input id="pName" value={name} onChange={(e) => setName(e.target.value)} placeholder="Rahul Sharma" required />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Email" htmlFor="pEmail">
            <Input id="pEmail" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </Field>
          <Field label="Company" htmlFor="pCompany">
            <Input id="pCompany" value={company} onChange={(e) => setCompany(e.target.value)} />
          </Field>
        </div>
        <Field label="Role" htmlFor="pRole">
          <Input id="pRole" value={role} onChange={(e) => setRole(e.target.value)} placeholder="Design lead" />
        </Field>
        <Field label="Notes" htmlFor="pNotes">
          <Textarea id="pNotes" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Context you'll want later…" />
        </Field>
      </FormDialog>
    </>
  );
}

function PersonTimeline({ person }: { person: Person }) {
  const [interactions, setInteractions] = useState<Interaction[] | null>(null);
  const [type, setType] = useState('meeting');
  const [notes, setNotes] = useState('');
  const [adding, setAdding] = useState(false);

  const load = useCallback(() => {
    lifeApi.interactions
      .list(person.id)
      .then(setInteractions)
      .catch(() => setInteractions([]));
  }, [person.id]);

  useEffect(() => {
    load();
  }, [load]);

  const add = async (e: FormEvent) => {
    e.preventDefault();
    setAdding(true);
    try {
      await lifeApi.interactions.create({ personId: person.id, type, notes: notes || undefined });
      setNotes('');
      load();
      toast.success('Interaction logged');
    } catch (err) {
      toast.error(errText(err));
    } finally {
      setAdding(false);
    }
  };

  return (
    <Card className="self-start">
      <CardHeader className="pb-2">
        <CardTitle className="text-lg">{person.name}</CardTitle>
        {person.notes && <CardDescription className="line-clamp-2">{person.notes}</CardDescription>}
        {person.nextFollowUp && (
          <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <CalendarClock className="h-3.5 w-3.5" /> Follow-up: {formatDate(person.nextFollowUp)}
          </p>
        )}
      </CardHeader>
      <CardContent>
        <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Interaction timeline</h3>
        {interactions === null ? (
          <p className="py-2 text-sm text-muted-foreground">Loading…</p>
        ) : interactions.length === 0 ? (
          <p className="py-2 text-sm text-muted-foreground">No interactions logged yet.</p>
        ) : (
          <ol className="relative space-y-3 border-l border-border pl-4">
            {interactions.map((it) => (
              <li key={it.id} className="relative">
                <span className="absolute -left-[21px] top-1.5 h-2 w-2 rounded-full bg-primary" aria-hidden />
                <p className="text-sm font-medium capitalize text-foreground">{it.type}</p>
                {it.notes && <p className="text-xs leading-relaxed text-muted-foreground">{it.notes}</p>}
                <p className="text-[10px] text-muted-foreground">{timeAgo(it.occurredAt)}</p>
              </li>
            ))}
          </ol>
        )}

        <form onSubmit={add} className="mt-4 space-y-2 border-t border-border pt-3">
          <div className="flex gap-2">
            <select
              value={type}
              onChange={(e) => setType(e.target.value)}
              aria-label="Interaction type"
              className="h-9 rounded-lg border border-input bg-background px-2.5 text-sm text-foreground"
            >
              {INTERACTION_TYPES.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
            <Button type="submit" size="sm" loading={adding} icon={<MessageSquarePlus className="h-4 w-4" />}>
              Log
            </Button>
          </div>
          <Textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="What did you discuss?" aria-label="Interaction notes" />
        </form>
      </CardContent>
    </Card>
  );
}