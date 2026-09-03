import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { Send, Loader2, Zap, Info } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { aiApi, replyText } from '@/services/ai';
import { errText } from '@/components/dashboard/v3shared';
import type { CopilotReply, CopilotAction } from '@/types/v3';

interface ChatMsg {
  role: 'user' | 'ai';
  text: string;
  actions?: CopilotAction[];
  intent?: string;
  done?: boolean;
}

const SUGGESTIONS = ['What should I do next?', 'Plan my tomorrow', "What's blocking me?", 'Review my goals'];

/** Copilot chat panel (FR-01/FR-15) — Suggest → Confirm → Apply for actions. */
export function Copilot() {
  const [msgs, setMsgs] = useState<ChatMsg[]>([
    {
      role: 'ai',
      text: "Hi — I'm your LifeOS Brain. Ask me things like \"what should I do next?\", \"plan my tomorrow\", or \"what's blocking me?\"",
    },
  ]);
  const [input, setInput] = useState('');
  const [thinking, setThinking] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'end' });
  }, [msgs, thinking]);

  const send = async (raw?: string) => {
    const message = (raw ?? input).trim();
    if (!message || thinking) return;
    setInput('');
    setMsgs((m) => [...m, { role: 'user', text: message }]);
    setThinking(true);
    try {
      const reply: CopilotReply = await aiApi.chat(message);
      setMsgs((m) => [
        ...m,
        { role: 'ai', text: replyText(reply) || '…', actions: reply.actions, intent: reply.intent },
      ]);
    } catch (e) {
      toast.error(errText(e));
      setMsgs((m) => [...m, { role: 'ai', text: "I couldn't reach the server just now — try again in a moment." }]);
    } finally {
      setThinking(false);
    }
  };

  const run = async (a: CopilotAction, msgIdx: number, actionIdx: number) => {
    if (!window.confirm(`${a.label ?? a.type}\n\nRun this action?`)) return;
    try {
      const out = await aiApi.executeAction(a);
      toast.success(out.result || 'Done');
      setMsgs((m) =>
        m.map((msg, i) =>
          i === msgIdx && msg.actions
            ? { ...msg, done: true, actions: msg.actions.filter((_, j) => j !== actionIdx) }
            : msg,
        ),
      );
    } catch (e) {
      toast.error(errText(e));
    }
  };

  return (
    <Card className="flex h-[560px] flex-col">
      <CardHeader className="flex-row items-center gap-2 space-y-0">
        <Zap className="h-4 w-4 text-primary" />
        <div>
          <CardTitle>Copilot</CardTitle>
          <CardDescription>Natural-language command center</CardDescription>
        </div>
      </CardHeader>
      <CardContent className="flex min-h-0 flex-1 flex-col gap-3">
        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto pr-1">
          {msgs.map((m, i) => (
            <div key={i} className={m.role === 'user' ? 'flex justify-end' : 'flex justify-start'}>
              <div
                className={
                  m.role === 'user'
                    ? 'max-w-[85%] rounded-2xl rounded-br-sm bg-primary px-3.5 py-2.5 text-sm text-primary-foreground'
                    : 'max-w-[90%] space-y-2 rounded-2xl rounded-bl-sm bg-secondary px-3.5 py-2.5 text-sm text-foreground'
                }
              >
                <p className="whitespace-pre-wrap leading-relaxed">{m.text}</p>
                {m.intent && (
                  <span className="inline-flex items-center rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-medium text-primary">
                    ✦ {m.intent}
                  </span>
                )}
                {m.actions && m.actions.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {m.actions.map((a, j) => (
                      <Button key={j} size="sm" variant="outline" onClick={() => run(a, i, j)}>
                        {a.label ?? a.type}
                      </Button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}
          {thinking && (
            <div className="flex justify-start">
              <div className="max-w-[90%] rounded-2xl rounded-bl-sm bg-secondary px-3.5 py-2.5 text-sm text-muted-foreground">
                <p className="flex items-center gap-2">
                  <span className="ai-dots" aria-hidden>
                    <span />
                    <span />
                    <span />
                  </span>
                  Analyzing your goals, tasks and calendar…
                </p>
              </div>
            </div>
          )}
          <div ref={endRef} />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {SUGGESTIONS.map((s) => (
            <button
              key={s}
              onClick={() => void send(s)}
              className="rounded-full border border-border px-2.5 py-1 text-xs text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
            >
              {s}
            </button>
          ))}
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void send();
          }}
          className="flex gap-2"
        >
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask your Brain anything…"
            aria-label="Message the LifeOS Brain"
          />
          <Button type="submit" size="icon" disabled={thinking} aria-label="Send">
            {thinking ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          </Button>
        </form>
        <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
          <Info className="h-3 w-3" /> Actions always ask before applying. Your data stays yours.
        </p>
      </CardContent>
    </Card>
  );
}