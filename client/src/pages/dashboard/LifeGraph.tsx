import { useEffect, useMemo, useState } from 'react';
import { Network, ZoomIn, ZoomOut, Link2 } from 'lucide-react';
import { PageHeader } from '@/components/dashboard/common';
import { Card, CardContent, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { lifeApi } from '@/services/life';
import type { Goal, Project, Note, Person } from '@/types/v3';

type Kind = 'you' | 'goal' | 'project' | 'note' | 'person';

interface GNode {
  id: string;
  kind: Kind;
  label: string;
  x: number;
  y: number;
}
interface GEdge {
  from: string;
  to: string;
  reason: string;
}

const KIND_COLOR: Record<Kind, string> = {
  you: 'hsl(var(--foreground))',
  goal: 'hsl(var(--ai-1))',
  project: 'hsl(var(--ai-3))',
  note: 'hsl(var(--ai-2))',
  person: 'hsl(var(--ai-4))',
};
const KIND_LABEL: Record<Kind, string> = {
  you: 'You',
  goal: 'Goal',
  project: 'Project',
  note: 'Note',
  person: 'Person',
};
const CX = 300;
const CY = 250;

function polar(r: number, deg: number): { x: number; y: number } {
  const rad = (deg * Math.PI) / 180;
  return { x: CX + r * Math.cos(rad), y: CY + r * Math.sin(rad) };
}

/** Life Graph (FR-03 / §17-19) — real connections: you → goals → projects → notes, people orbiting. */
export function LifeGraph() {
  const [goals, setGoals] = useState<Goal[] | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  const [people, setPeople] = useState<Person[]>([]);
  const [hover, setHover] = useState<string | null>(null);
  const [selected, setSelected] = useState<GNode | null>(null);
  const [zoom, setZoom] = useState(1);

  useEffect(() => {
    let active = true;
    Promise.all([lifeApi.goals.list(), lifeApi.projects.list(), lifeApi.notes.list(), lifeApi.people.list()])
      .then(([g, p, n, pe]) => {
        if (!active) return;
        setGoals(g);
        setProjects(p);
        setNotes(n);
        setPeople(pe);
      })
      .catch(() => {
        if (active) setGoals([]);
      });
    return () => {
      active = false;
    };
  }, []);

  const { nodes, edges } = useMemo(() => {
    const ns: GNode[] = [{ id: 'you', kind: 'you', label: 'You', x: CX, y: CY }];
    const es: GEdge[] = [];
    if (!goals) return { nodes: ns, edges: es };

    const gStep = 360 / Math.max(goals.length, 1);
    const goalAngle = new Map<string, number>();
    goals.forEach((g, i) => {
      const a = -90 + i * gStep;
      goalAngle.set(g.id, a);
      const p = polar(110, a);
      ns.push({ id: `goal-${g.id}`, kind: 'goal', label: g.title, x: p.x, y: p.y });
      es.push({ from: 'you', to: `goal-${g.id}`, reason: 'This is one of your goals.' });
    });

    const unassigned = projects.filter((p) => !p.goalId || !goalAngle.has(p.goalId));
    let uaIdx = 0;
    projects.forEach((p) => {
      const ga = goalAngle.get(p.goalId ?? '');
      const a = ga !== undefined ? ga + (Math.random() * 0 + 18) : -90 + uaIdx++ * (360 / Math.max(unassigned.length, 1));
      const pos = polar(210, a);
      ns.push({ id: `proj-${p.id}`, kind: 'project', label: p.name, x: pos.x, y: pos.y });
      if (ga !== undefined) {
        const g = goals.find((x) => x.id === p.goalId);
        es.push({ from: `goal-${p.goalId}`, to: `proj-${p.id}`, reason: 'This project advances the goal.' });
        void g;
      }
    });

    notes.forEach((n) => {
      if (!n.projectId) return;
      const proj = ns.find((x) => x.id === `proj-${n.projectId}`);
      if (!proj) return;
      const a = (Math.atan2(proj.y - CY, proj.x - CX) * 180) / Math.PI + 8;
      const pos = polar(300, a);
      ns.push({ id: `note-${n.id}`, kind: 'note', label: n.title, x: pos.x, y: pos.y });
      es.push({ from: `proj-${n.projectId}`, to: `note-${n.id}`, reason: 'This note is linked to the project.' });
    });

    people.forEach((pe, i) => {
      const a = -90 + (i * 360) / Math.max(people.length, 1);
      const pos = polar(370, a);
      ns.push({ id: `person-${pe.id}`, kind: 'person', label: pe.name, x: pos.x, y: pos.y });
    });

    return { nodes: ns, edges: es };
  }, [goals, projects, notes, people]);

  const neighbors = useMemo(() => {
    const focusId = hover ?? selected?.id ?? null;
    if (!focusId) return null;
    const set = new Set<string>([focusId]);
    edges.forEach((e) => {
      if (e.from === focusId) set.add(e.to);
      if (e.to === focusId) set.add(e.from);
    });
    return set;
  }, [hover, selected, edges]);

  const selectedEdges = useMemo(
    () => (selected ? edges.filter((e) => e.from === selected.id || e.to === selected.id) : []),
    [selected, edges],
  );

  const loading = goals === null;

  return (
    <>
      <PageHeader
        title="Life Graph"
        description="Your life, intelligently connected — goals, projects, notes and people in one constellation."
        actions={
          <div className="flex gap-1">
            <Button size="icon" variant="outline" aria-label="Zoom out" onClick={() => setZoom((z) => Math.max(0.7, +(z - 0.15).toFixed(2)))}>
              <ZoomOut className="h-4 w-4" />
            </Button>
            <Button size="icon" variant="outline" aria-label="Zoom in" onClick={() => setZoom((z) => Math.min(1.9, +(z + 0.15).toFixed(2)))}>
              <ZoomIn className="h-4 w-4" />
            </Button>
          </div>
        }
      />

      <div className="grid gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        {/* Constellation */}
        <Card className="overflow-hidden">
          <CardContent className="relative p-0">
            {loading ? (
              <div className="flex h-[520px] flex-col items-center justify-center gap-2 text-sm text-muted-foreground">
                <Network className="h-6 w-6 animate-pulse text-primary" />
                <p>Connecting your goals…</p>
                <p className="text-xs">Connecting projects… Connecting notes…</p>
              </div>
            ) : (
              <svg viewBox="0 0 600 520" className="h-auto w-full select-none" role="img" aria-label="Life graph constellation">
                <g transform={`translate(${CX} ${CY}) scale(${zoom}) translate(${-CX} ${-CY})`}>
                  {edges.map((e, i) => {
                    const a = nodes.find((n) => n.id === e.from);
                    const b = nodes.find((n) => n.id === e.to);
                    if (!a || !b) return null;
                    const active = !neighbors || (neighbors.has(e.from) && neighbors.has(e.to));
                    return (
                      <line
                        key={i}
                        x1={a.x}
                        y1={a.y}
                        x2={b.x}
                        y2={b.y}
                        stroke={hover || selected ? 'hsl(var(--ai-1))' : 'hsl(var(--muted-foreground))'}
                        strokeWidth={active ? 1.2 : 0.5}
                        opacity={active ? 0.55 : 0.12}
                        style={{ transition: 'opacity var(--ui) ease' }}
                      />
                    );
                  })}
                  {nodes.map((n, i) => {
                    const dim = neighbors ? !neighbors.has(n.id) : false;
                    const isSel = selected?.id === n.id;
                    const r = n.kind === 'you' ? 26 : n.kind === 'goal' ? 16 : n.kind === 'project' ? 13 : 10;
                    return (
                      <g
                        key={n.id}
                        transform={`translate(${n.x} ${n.y})`}
                        opacity={dim ? 0.15 : 1}
                        style={{ transition: 'opacity var(--ui) ease', cursor: 'pointer' }}
                        onMouseEnter={() => setHover(n.id)}
                        onMouseLeave={() => setHover(null)}
                        onClick={() => setSelected(isSel ? null : n)}
                      >
                        {isSel && <circle r={r + 8} fill="none" stroke={KIND_COLOR[n.kind]} strokeOpacity={0.5} strokeWidth={1.5} />}
                        <circle r={r} fill="hsl(var(--card))" stroke={KIND_COLOR[n.kind]} strokeWidth={2} />
                        <circle r={r - 4} fill={KIND_COLOR[n.kind]} fillOpacity={n.kind === 'you' ? 0.9 : 0.35} />
                        <text y={r + 14} textAnchor="middle" fontSize={10} fill="hsl(var(--foreground))" opacity={0.85} style={{ pointerEvents: 'none' }}>
                          {n.label.length > 18 ? `${n.label.slice(0, 17)}…` : n.label}
                        </text>
                        <title>{`${KIND_LABEL[n.kind]} — ${n.label}`}</title>
                        <animate attributeName="opacity" from="0" to={dim ? 0.15 : 1} dur="0.5s" begin={`${i * 0.03}s`} fill="freeze" />
                      </g>
                    );
                  })}
                </g>
              </svg>
            )}
            {!loading && (
              <div className="absolute bottom-3 left-3 flex flex-wrap gap-2 rounded-lg border border-border bg-card/80 px-2.5 py-1.5 text-[10px] backdrop-blur">
                {(Object.keys(KIND_LABEL) as Kind[]).map((k) => (
                  <span key={k} className="flex items-center gap-1 text-muted-foreground">
                    <span className="h-2 w-2 rounded-full" style={{ background: KIND_COLOR[k] }} aria-hidden />
                    {KIND_LABEL[k]}
                  </span>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Detail / Why connected (§19) */}
        <Card className="self-start">
          <CardContent className="pt-5">
            {selected ? (
              <div className="space-y-4">
                <div>
                  <Badge className="mb-2">{KIND_LABEL[selected.kind]}</Badge>
                  <CardTitle className="text-lg leading-snug">{selected.label}</CardTitle>
                </div>
                <div>
                  <p className="eyebrow-ai">
                    <Link2 className="h-3.5 w-3.5" /> Why connected?
                  </p>
                  {selectedEdges.length === 0 ? (
                    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                      No explicit links yet — set a goal or project on this record and it will appear here.
                    </p>
                  ) : (
                    <ul className="mt-2 space-y-2.5">
                      {selectedEdges.map((e, i) => {
                        const otherId = e.from === selected.id ? e.to : e.from;
                        const other = nodes.find((n) => n.id === otherId);
                        return (
                          <li key={i} className="rounded-xl border border-border/70 p-3">
                            <p className="text-sm font-medium text-foreground">
                              {selected.label} <span className="text-primary">↓</span> {other?.label ?? otherId}
                            </p>
                            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">Reason: {e.reason}</p>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
                <Button size="sm" variant="ghost" onClick={() => setSelected(null)}>
                  Close
                </Button>
              </div>
            ) : (
              <div className="space-y-2 text-sm leading-relaxed text-muted-foreground">
                <p className="eyebrow-ai">
                  <Network className="h-3.5 w-3.5" /> Explore
                </p>
                <p>
                  Hover to trace a connection. Click any node to see exactly why it's linked — every line is a real
                  relationship in your data.
                </p>
                <p className="text-xs">Edges glow violet on focus; unrelated nodes dim so what matters stands out.</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </>
  );
}