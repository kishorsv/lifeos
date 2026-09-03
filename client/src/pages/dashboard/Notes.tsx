import { useCallback, useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { NotebookPen, Plus, Trash2, Pencil, Pin, Search } from 'lucide-react';
import { PageHeader, EmptyState } from '@/components/dashboard/common';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input, Textarea } from '@/components/ui/input';
import { lifeApi } from '@/services/life';
import { errText, useCrudList, ListSkeleton, LoadError, Field, FormDialog } from '@/components/dashboard/v3shared';
import { timeAgo, cn } from '@/lib/utils';
import type { Note } from '@/types/v3';

/** Notes (FR-09 source) — pin, tag, search. */
export function Notes() {
  const loader = useCallback(() => lifeApi.notes.list(), []);
  const { items: notes, setItems, loading, failed, reload } = useCrudList(loader);
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Note | null>(null);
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

  const openEdit = (n: Note) => {
    setEditing(n);
    setTitle(n.title);
    setContent(n.content ?? '');
    setTags((n.tags ?? []).join(', '));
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
      tags: tags
        .split(',')
        .map((t) => t.trim().toLowerCase())
        .filter(Boolean),
      pinned: editing?.pinned ?? false,
    };
    try {
      if (editing) {
        const n = await lifeApi.notes.update(editing.id, body);
        setItems((prev) => prev.map((x) => (x.id === n.id ? n : x)));
      } else {
        const created = await lifeApi.notes.create(body);
        setItems((prev) => [...prev, created]);
      }
      setOpen(false);
    } catch (err) {
      setError(errText(err));
    } finally {
      setSaving(false);
    }
  };

  const togglePin = async (n: Note) => {
    try {
      const updated = await lifeApi.notes.update(n.id, { pinned: !n.pinned });
      setItems((prev) => prev.map((x) => (x.id === n.id ? updated : x)));
    } catch (e) {
      toast.error(errText(e));
    }
  };

  const remove = async (n: Note) => {
    if (!window.confirm(`Delete note "${n.title}"?`)) return;
    try {
      await lifeApi.notes.remove(n.id);
      setItems((prev) => prev.filter((x) => x.id !== n.id));
      toast.success('Note deleted');
    } catch (err) {
      toast.error(errText(err));
    }
  };

  const q = query.trim().toLowerCase();
  const visible = q
    ? notes.filter(
        (n) =>
          n.title.toLowerCase().includes(q) ||
          (n.content ?? '').toLowerCase().includes(q) ||
          (n.tags ?? []).some((t) => t.includes(q)),
      )
    : notes;
  const sorted = [...visible].sort((a, b) => Number(b.pinned ?? false) - Number(a.pinned ?? false));

  return (
    <>
      <PageHeader
        title="Notes"
        description="Your second brain, one capture at a time."
        actions={
          <Button size="sm" icon={<Plus className="h-4 w-4" />} onClick={openCreate}>
            New note
          </Button>
        }
      />
      {notes.length > 0 && (
        <div className="relative mb-4">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search notes and tags…" aria-label="Search notes" className="pl-9" />
        </div>
      )}
      {loading ? (
        <ListSkeleton rows={3} className="h-32" />
      ) : failed ? (
        <LoadError onRetry={reload} />
      ) : notes.length === 0 ? (
        <Card>
          <CardContent>
            <EmptyState
              icon={<NotebookPen className="h-6 w-6" />}
              title="No notes yet"
              description="Capture ideas, meetings, anything. Memory Recall searches them later."
              action={
                <Button size="sm" onClick={openCreate}>
                  Write your first note
                </Button>
              }
            />
          </CardContent>
        </Card>
      ) : sorted.length === 0 ? (
        <p className="text-sm text-muted-foreground">No notes match “{query}”.</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {sorted.map((n) => (
            <Card key={n.id} className={cn('group', n.pinned && 'border-primary/40')}>
              <CardHeader className="flex-row items-start justify-between space-y-0 pb-1">
                <CardTitle className="text-sm leading-snug">{n.title}</CardTitle>
                <div className="flex shrink-0 gap-0.5">
                  <button
                    onClick={() => togglePin(n)}
                    aria-label={n.pinned ? 'Unpin note' : 'Pin note'}
                    className={cn('rounded-md p-1.5 hover:bg-secondary', n.pinned ? 'text-primary' : 'text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100')}
                  >
                    <Pin className="h-3.5 w-3.5" />
                  </button>
                  <button onClick={() => openEdit(n)} aria-label="Edit note" className="rounded-md p-1.5 text-muted-foreground opacity-0 transition-opacity hover:bg-secondary hover:text-foreground group-hover:opacity-100">
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button onClick={() => remove(n)} aria-label="Delete note" className="rounded-md p-1.5 text-muted-foreground opacity-0 transition-opacity hover:bg-destructive/10 hover:text-destructive group-hover:opacity-100">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </CardHeader>
              <CardContent>
                {n.content && <CardDescription className="line-clamp-4 whitespace-pre-wrap">{n.content}</CardDescription>}
                <div className="mt-3 flex flex-wrap items-center gap-1.5">
                  {(n.tags ?? []).map((t) => (
                    <Badge key={t} className="bg-transparent text-[10px] text-muted-foreground">#{t}</Badge>
                  ))}
                  <span className="ml-auto text-[10px] text-muted-foreground">{timeAgo(n.createdAt)}</span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <FormDialog
        open={open}
        onClose={() => setOpen(false)}
        title={editing ? 'Edit note' : 'New note'}
        submitLabel={editing ? 'Save changes' : 'Create note'}
        saving={saving}
        error={error}
        onSubmit={submit}
      >
        <Field label="Title *" htmlFor="noteTitle">
          <Input id="noteTitle" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="AI project idea" required />
        </Field>
        <Field label="Content" htmlFor="noteContent">
          <Textarea id="noteContent" rows={6} value={content} onChange={(e) => setContent(e.target.value)} placeholder="Write freely…" />
        </Field>
        <Field label="Tags" htmlFor="noteTags">
          <Input id="noteTags" value={tags} onChange={(e) => setTags(e.target.value)} placeholder="ai, portfolio (comma separated)" />
        </Field>
      </FormDialog>
    </>
  );
}