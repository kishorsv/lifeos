import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { Repeat, Plus, Trash2, Flame } from 'lucide-react';
import { PageHeader, EmptyState } from '@/components/dashboard/common';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input, Textarea } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { lifeApi } from '@/services/life';
import { errText, useCrudList, ListSkeleton, LoadError, Field, FormDialog } from '@/components/dashboard/v3shared';
import { cn } from '@/lib/utils';
import type { Habit, HabitLog } from '@/types/v3';

const FREQUENCIES = ['daily', 'weekly', 'weekdays'];
const DAY_MS = 86_400_000;

/** Habits (FR-08 adjacent) — weekly strip + one-tap check-ins. */
export function Habits() {
  const loader = useCallback(() => lifeApi.habits.list(), []);
  const { items: habits, setItems, loading, failed, reload } = useCrudList(loader);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Habit | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [frequency, setFrequency] = useState('daily');
  const [targetPerWeek, setTargetPerWeek] = useState(7);
  const [color, setColor] = useState('#6366f1');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const openCreate = () => {
    setEditing(null);
    setName('');
    setDescription('');
    setFrequency('daily');
    setTargetPerWeek(7);
    setColor('#6366f1');
    setError(null);
    setOpen(true);
  };

  const openEdit = (h: Habit) => {
    setEditing(h);
    setName(h.name);
    setDescription(h.description ?? '');
    setFrequency(h.frequency ?? 'daily');
    setTargetPerWeek(h.targetPerWeek ?? 7);
    setColor(h.color ?? '#6366f1');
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
      frequency,
      targetPerWeek: Number(targetPerWeek) || 7,
      color,
      archived: editing?.archived ?? false,
    };
    try {
      if (editing) {
        const h = await lifeApi.habits.update(editing.id, body);
        setItems((prev) => prev.map((x) => (x.id === h.id ? h : x)));
      } else {
        const created = await lifeApi.habits.create(body);
        setItems((prev) => [...prev, created]);
      }
      setOpen(false);
    } catch (err) {
      setError(errText(err));
    } finally {
      setSaving(false);
    }
  };

  const remove = async (h: Habit) => {
    if (!window.confirm(`Delete habit "${h.name}"? History will be removed.`)) return;
    try {
      await lifeApi.habits.remove(h.id);
      setItems((prev) => prev.filter((x) => x.id !== h.id));
      toast.success('Habit deleted');
    } catch (err) {
      toast.error(errText(err));
    }
  };

  return (
    <>
      <PageHeader
        title="Habits"
        description="Small repeats, compounded."
        actions={
          <Button size="sm" icon={<Plus className="h-4 w-4" />} onClick={openCreate}>
            New habit
          </Button>
        }
      />
      {loading ? (
        <ListSkeleton rows={3} className="h-28" />
      ) : failed ? (
        <LoadError onRetry={reload} />
      ) : habits.length === 0 ? (
        <Card>
          <CardContent>
            <EmptyState
              icon={<Repeat className="h-6 w-6" />}
              title="No habits yet"
              description="Pick one small thing to repeat. LifeOS tracks the streaks."
              action={
                <Button size="sm" onClick={openCreate}>
                  Start a habit
                </Button>
              }
            />
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {habits.map((h) => (
            <HabitRow key={h.id} habit={h} onEdit={openEdit} onDelete={remove} />
          ))}
        </div>
      )}

      <FormDialog
        open={open}
        onClose={() => setOpen(false)}
        title={editing ? 'Edit habit' : 'New habit'}
        submitLabel={editing ? 'Save changes' : 'Create habit'}
        saving={saving}
        error={error}
        onSubmit={submit}
      >
        <Field label="Name *" htmlFor="habitName">
          <Input id="habitName" value={name} onChange={(e) => setName(e.target.value)} placeholder="Morning planning" required />
        </Field>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Frequency" htmlFor="habitFreq">
            <Select id="habitFreq" value={frequency} onChange={(e) => setFrequency(e.target.value)}>
              {FREQUENCIES.map((f) => (
                <option key={f} value={f}>{f}</option>
              ))}
            </Select>
          </Field>
          <Field label="Target / week" htmlFor="habitTarget">
            <Input id="habitTarget" type="number" min={1} max={7} value={targetPerWeek} onChange={(e) => setTargetPerWeek(Number(e.target.value))} />
          </Field>
          <Field label="Color" htmlFor="habitColor">
            <Input id="habitColor" type="color" value={color} onChange={(e) => setColor(e.target.value)} className="h-9 w-full p-1" />
          </Field>
        </div>
        <Field label="Description" htmlFor="habitDesc">
          <Textarea id="habitDesc" rows={2} value={description} onChange={(e) => setDescription(e.target.value)} />
        </Field>
      </FormDialog>
    </>
  );
}

function HabitRow({ habit, onEdit, onDelete }: { habit: Habit; onEdit: (h: Habit) => void; onDelete: (h: Habit) => void }) {
  const [logs, setLogs] = useState<HabitLog[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    lifeApi.habits
      .logs(habit.id)
      .then((l) => {
        if (active) {
          setLogs(l);
          setLoaded(true);
        }
      })
      .catch(() => {
        if (active) setLoaded(true);
      });
    return () => {
      active = false;
    };
  }, [habit.id]);

  const today = new Date();
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(today.getTime() - (6 - i) * DAY_MS);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    return { key, date: d, done: logs.some((l) => l.log_date?.slice(0, 10) === key && l.done) };
  });

  const doneThisWeek = days.filter((d) => d.done).length;
  const streak = (() => {
    let s = 0;
    for (let i = 0; i < 30; i++) {
      const d = new Date(today.getTime() - i * DAY_MS);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      if (logs.some((l) => l.log_date?.slice(0, 10) === key && l.done)) s++;
      else if (i > 0) break;
    }
    return s;
  })();

  const checkin = async (dayKey: string, done: boolean) => {
    setBusy(true);
    try {
      await lifeApi.habits.checkin(habit.id, { logDate: dayKey, done });
      setLogs((prev) => {
        const rest = prev.filter((l) => l.log_date?.slice(0, 10) !== dayKey);
        return done ? [...rest, { log_date: dayKey, done, note: '' }] : rest;
      });
    } catch (e) {
      toast.error(errText(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between space-y-0 pb-2">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: habit.color ?? 'var(--primary)' }} aria-hidden />
          <div className="min-w-0">
            <CardTitle className="truncate">{habit.name}</CardTitle>
            {habit.description && <CardDescription className="truncate">{habit.description}</CardDescription>}
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          {streak > 0 && (
            <Badge>
              <Flame className="mr-1 h-3 w-3" />
              {streak}d
            </Badge>
          )}
          <button onClick={() => onEdit(habit)} aria-label="Edit habit" className="rounded-md p-1.5 text-muted-foreground hover:bg-secondary hover:text-foreground">
            <Repeat className="h-3.5 w-3.5" />
          </button>
          <button onClick={() => onDelete(habit)} aria-label="Delete habit" className="rounded-md p-1.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive">
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </CardHeader>
      <CardContent>
        <div className="flex items-center justify-between gap-2">
          {days.map((d) => (
            <button
              key={d.key}
              disabled={!loaded || busy}
              onClick={() => checkin(d.key, !d.done)}
              aria-label={`${d.done ? 'Uncheck' : 'Check'} ${habit.name} for ${d.key}`}
              className={cn(
                'flex flex-1 flex-col items-center gap-1 rounded-lg py-1.5 text-[10px] font-medium transition-colors',
                d.done ? 'text-primary-foreground' : 'text-muted-foreground hover:bg-secondary',
              )}
              style={d.done ? { background: habit.color ?? 'var(--primary)' } : undefined}
            >
              <span>{['S', 'M', 'T', 'W', 'T', 'F', 'S'][d.date.getDay()]}</span>
              <span className={cn('h-1.5 w-1.5 rounded-full', d.done ? 'bg-white/80' : 'bg-muted-foreground/30')} aria-hidden />
            </button>
          ))}
          <span className="ml-2 shrink-0 text-xs font-semibold text-foreground">
            {doneThisWeek}/{habit.targetPerWeek ?? 7}
          </span>
        </div>
      </CardContent>
    </Card>
  );
}