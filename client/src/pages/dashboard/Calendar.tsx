import { useCallback, useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { CalendarDays, Plus, Trash2, Pencil, MapPin } from 'lucide-react';
import { PageHeader, EmptyState } from '@/components/dashboard/common';
import { Card, CardContent, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input, Textarea } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { lifeApi } from '@/services/life';
import { errText, useCrudList, ListSkeleton, LoadError, Field, FormDialog } from '@/components/dashboard/v3shared';
import { formatDate } from '@/lib/utils';
import type { CalendarEvent } from '@/types/v3';

const KINDS = ['personal', 'work', 'meeting', 'deadline', 'reminder'];

/** Calendar (agenda view) — upcoming first, then past. */
export function Calendar() {
  const loader = useCallback(() => lifeApi.events.list(), []);
  const { items: events, setItems, loading, failed, reload } = useCrudList(loader);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<CalendarEvent | null>(null);
  const [title, setTitle] = useState('');
  const [kind, setKind] = useState('personal');
  const [startsAt, setStartsAt] = useState('');
  const [endsAt, setEndsAt] = useState('');
  const [location, setLocation] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const openCreate = () => {
    setEditing(null);
    setTitle('');
    setKind('personal');
    setStartsAt('');
    setEndsAt('');
    setLocation('');
    setNotes('');
    setError(null);
    setOpen(true);
  };

  const openEdit = (ev: CalendarEvent) => {
    setEditing(ev);
    setTitle(ev.title);
    setKind(ev.kind ?? 'personal');
    setStartsAt(ev.startsAt ? ev.startsAt.slice(0, 16) : '');
    setEndsAt(ev.endsAt ? ev.endsAt.slice(0, 16) : '');
    setLocation(ev.location ?? '');
    setNotes(ev.notes ?? '');
    setError(null);
    setOpen(true);
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !startsAt) {
      setError('Title and start time are required.');
      return;
    }
    setSaving(true);
    setError(null);
    const body = {
      title: title.trim(),
      kind,
      startsAt: new Date(startsAt).toISOString(),
      endsAt: endsAt ? new Date(endsAt).toISOString() : null,
      location: location || null,
      notes: notes || null,
      allDay: false,
    };
    try {
      if (editing) {
        const ev = await lifeApi.events.update(editing.id, body);
        setItems((prev) => prev.map((x) => (x.id === ev.id ? ev : x)));
      } else {
        const created = await lifeApi.events.create(body);
        setItems((prev) => [...prev, created]);
      }
      setOpen(false);
    } catch (err) {
      setError(errText(err));
    } finally {
      setSaving(false);
    }
  };

  const remove = async (ev: CalendarEvent) => {
    if (!window.confirm(`Delete "${ev.title}"?`)) return;
    try {
      await lifeApi.events.remove(ev.id);
      setItems((prev) => prev.filter((x) => x.id !== ev.id));
      toast.success('Event deleted');
    } catch (err) {
      toast.error(errText(err));
    }
  };

  const now = Date.now();
  const upcoming = events
    .filter((ev) => ev.startsAt && new Date(ev.startsAt).getTime() >= now - 3_600_000)
    .sort((a, b) => new Date(a.startsAt ?? 0).getTime() - new Date(b.startsAt ?? 0).getTime());
  const past = events
    .filter((ev) => !ev.startsAt || new Date(ev.startsAt).getTime() < now - 3_600_000)
    .sort((a, b) => new Date(b.startsAt ?? 0).getTime() - new Date(a.startsAt ?? 0).getTime())
    .slice(0, 10);

  return (
    <>
      <PageHeader
        title="Calendar"
        description="Your time, connected to everything else."
        actions={
          <Button size="sm" icon={<Plus className="h-4 w-4" />} onClick={openCreate}>
            New event
          </Button>
        }
      />
      {loading ? (
        <ListSkeleton rows={4} className="h-20" />
      ) : failed ? (
        <LoadError onRetry={reload} />
      ) : events.length === 0 ? (
        <Card>
          <CardContent>
            <EmptyState
              icon={<CalendarDays className="h-6 w-6" />}
              title="Nothing scheduled"
              description="Add events, deadlines and reminders — the Brain weaves them into plans."
              action={
                <Button size="sm" onClick={openCreate}>
                  Schedule something
                </Button>
              }
            />
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          <EventGroup title="Upcoming" events={upcoming} onEdit={openEdit} onDelete={remove} emptyHint="No upcoming events." />
          {past.length > 0 && <EventGroup title="Past" events={past} onEdit={openEdit} onDelete={remove} />}
        </div>
      )}

      <FormDialog
        open={open}
        onClose={() => setOpen(false)}
        title={editing ? 'Edit event' : 'New event'}
        submitLabel={editing ? 'Save changes' : 'Create event'}
        saving={saving}
        error={error}
        onSubmit={submit}
      >
        <Field label="Title *" htmlFor="evTitle">
          <Input id="evTitle" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Portfolio review" required />
        </Field>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Starts *" htmlFor="evStart">
            <Input id="evStart" type="datetime-local" value={startsAt} onChange={(e) => setStartsAt(e.target.value)} required />
          </Field>
          <Field label="Ends" htmlFor="evEnd">
            <Input id="evEnd" type="datetime-local" value={endsAt} onChange={(e) => setEndsAt(e.target.value)} />
          </Field>
          <Field label="Kind" htmlFor="evKind">
            <Select id="evKind" value={kind} onChange={(e) => setKind(e.target.value)}>
              {KINDS.map((k) => (
                <option key={k} value={k}>{k}</option>
              ))}
            </Select>
          </Field>
        </div>
        <Field label="Location" htmlFor="evLoc">
          <Input id="evLoc" value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Optional" />
        </Field>
        <Field label="Notes" htmlFor="evNotes">
          <Textarea id="evNotes" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} />
        </Field>
      </FormDialog>
    </>
  );
}

function EventGroup({
  title,
  events,
  onEdit,
  onDelete,
  emptyHint = '',
}: {
  title: string;
  events: CalendarEvent[];
  onEdit: (ev: CalendarEvent) => void;
  onDelete: (ev: CalendarEvent) => void;
  emptyHint?: string;
}) {
  return (
    <section>
      <h2 className="mb-2 text-sm font-semibold uppercase tracking-wider text-muted-foreground">{title}</h2>
      {events.length === 0 ? (
        <p className="text-sm text-muted-foreground">{emptyHint}</p>
      ) : (
        <div className="grid gap-2">
          {events.map((ev) => (
            <Card key={ev.id} className="group">
              <CardContent className="flex items-center gap-3 py-3">
                <div className="w-14 shrink-0 text-center">
                  {ev.startsAt ? (
                    <>
                      <p className="text-lg font-bold leading-none text-foreground">{new Date(ev.startsAt).getDate()}</p>
                      <p className="text-[10px] uppercase text-muted-foreground">
                        {new Date(ev.startsAt).toLocaleString(undefined, { month: 'short' })}
                      </p>
                    </>
                  ) : (
                    <CalendarDays className="mx-auto h-4 w-4 text-muted-foreground" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <CardTitle className="truncate text-sm">{ev.title}</CardTitle>
                    {ev.kind && <Badge className="bg-transparent text-muted-foreground">{ev.kind}</Badge>}
                  </div>
                  <p className="mt-0.5 flex items-center gap-2 text-xs text-muted-foreground">
                    {ev.startsAt && <span>{formatDate(ev.startsAt)}</span>}
                    {ev.location && (
                      <span className="flex items-center gap-0.5">
                        <MapPin className="h-3 w-3" /> {ev.location}
                      </span>
                    )}
                  </p>
                </div>
                <div className="flex shrink-0 gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                  <button onClick={() => onEdit(ev)} aria-label="Edit event" className="rounded-md p-1.5 text-muted-foreground hover:bg-secondary hover:text-foreground">
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button onClick={() => onDelete(ev)} aria-label="Delete event" className="rounded-md p-1.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </section>
  );
}