import { useCallback, useEffect, useState } from 'react';
import { BrainCircuit, Search, NotebookPen, Lightbulb, Users, FolderKanban, Loader2 } from 'lucide-react';
import { PageHeader, EmptyState } from '@/components/dashboard/common';
import { Card, CardContent, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { lifeApi } from '@/services/life';
import { timeAgo } from '@/lib/utils';
import type { Note, Idea, Person, Project } from '@/types/v3';

interface MemoryHit {
  kind: 'note' | 'idea' | 'person' | 'project';
  id: string;
  title: string;
  detail: string;
  tags: string[];
  at: string;
}

const KIND_META = {
  note: { icon: NotebookPen, label: 'Note' },
  idea: { icon: Lightbulb, label: 'Idea' },
  person: { icon: Users, label: 'Person' },
  project: { icon: FolderKanban, label: 'Project' },
} as const;

/** Memory Recall (FR-09) — one search across your second brain. */
export function Memory() {
  const [query, setQuery] = useState('');
  const [hits, setHits] = useState<MemoryHit[] | null>(null);
  const [searching, setSearching] = useState(false);
  const [counts, setCounts] = useState<{ notes: number; ideas: number; people: number; projects: number } | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([lifeApi.notes.list(), lifeApi.ideas.list(), lifeApi.people.list(), lifeApi.projects.list()])
      .then(([n, i, p, pr]) => {
        if (active) setCounts({ notes: n.length, ideas: i.length, people: p.length, projects: pr.length });
      })
      .catch(() => {
        if (active) setCounts({ notes: 0, ideas: 0, people: 0, projects: 0 });
      });
    return () => {
      active = false;
    };
  }, []);

  const recall = useCallback(async (q: string) => {
    const term = q.trim().toLowerCase();
    if (!term) {
      setHits(null);
      return;
    }
    setSearching(true);
    try {
      const [notes, ideas, people, projects]: [Note[], Idea[], Person[], Project[]] = await Promise.all([
        lifeApi.notes.list(),
        lifeApi.ideas.list(),
        lifeApi.people.list(),
        lifeApi.projects.list(),
      ]);
      const matches = (text: string | null | undefined) => (text ?? '').toLowerCase().includes(term);
      const tagMatch = (tags: string[] | null) => (tags ?? []).some((t) => t.includes(term));
      const found: MemoryHit[] = [
        ...notes
          .filter((n) => matches(n.title) || matches(n.content) || tagMatch(n.tags))
          .map((n) => ({ kind: 'note' as const, id: n.id, title: n.title, detail: (n.content ?? '').slice(0, 160), tags: n.tags ?? [], at: n.createdAt })),
        ...ideas
          .filter((i) => matches(i.title) || matches(i.content) || tagMatch(i.tags))
          .map((i) => ({ kind: 'idea' as const, id: i.id, title: i.title, detail: (i.content ?? '').slice(0, 160), tags: i.tags ?? [], at: i.createdAt })),
        ...people
          .filter((p) => matches(p.name) || matches(p.company) || matches(p.role) || matches(p.notes))
          .map((p) => ({ kind: 'person' as const, id: p.id, title: p.name, detail: [p.role, p.company, p.email].filter(Boolean).join(' · '), tags: p.tags ?? [], at: p.createdAt })),
        ...projects
          .filter((pr) => matches(pr.name) || matches(pr.description))
          .map((pr) => ({ kind: 'project' as const, id: pr.id, title: pr.name, detail: (pr.description ?? '').slice(0, 160), tags: [], at: pr.createdAt })),
      ];
      setHits(found);
    } catch {
      setHits([]);
    } finally {
      setSearching(false);
    }
  }, []);

  return (
    <>
      <PageHeader title="Memory" description="Search everything you've ever captured — one recall, all sources." />

      <Card>
        <CardContent className="pt-5">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void recall(query);
            }}
            className="relative"
          >
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="What was that AI project idea I wrote a few months ago?"
              aria-label="Search your memory"
              className="pl-9 pr-24"
            />
            <button
              type="submit"
              disabled={searching}
              className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-50"
            >
              Recall
            </button>
          </form>
          {counts && (
            <p className="mt-2 text-xs text-muted-foreground">
              Indexing {counts.notes} notes · {counts.ideas} ideas · {counts.people} people · {counts.projects} projects
            </p>
          )}
        </CardContent>
      </Card>

      <div className="mt-6">
        {searching ? (
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" /> Searching your second brain…
          </p>
        ) : hits === null ? (
          <Card>
            <CardContent>
              <EmptyState
                icon={<BrainCircuit className="h-6 w-6" />}
                title="Ask your memory anything"
                description="LifeOS searches notes, ideas, people and projects — then links you to the original record."
              />
            </CardContent>
          </Card>
        ) : hits.length === 0 ? (
          <p className="text-sm text-muted-foreground">No memories match “{query}”.</p>
        ) : (
          <>
            <p className="mb-3 text-sm text-muted-foreground">
              I found <span className="font-semibold text-foreground">{hits.length}</span> related record{hits.length === 1 ? '' : 's'}.
            </p>
            <div className="grid gap-3">
              {hits.map((h) => {
                const meta = KIND_META[h.kind];
                return (
                  <Card key={`${h.kind}-${h.id}`}>
                    <CardContent className="flex items-start gap-3 py-4">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                        <meta.icon className="h-4 w-4" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <CardTitle className="text-sm">{h.title}</CardTitle>
                          <Badge className="bg-transparent text-[10px] text-muted-foreground">{meta.label}</Badge>
                        </div>
                        {h.detail && <CardDescription className="mt-0.5 line-clamp-2">{h.detail}</CardDescription>}
                        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                          {h.tags.map((t) => (
                            <Badge key={t} className="bg-transparent text-[10px] text-muted-foreground">#{t}</Badge>
                          ))}
                          <span className="text-[10px] text-muted-foreground">{timeAgo(h.at)}</span>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </>
        )}
      </div>
    </>
  );
}