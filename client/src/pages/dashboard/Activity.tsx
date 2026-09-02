import { useEffect, useState, type ReactNode } from 'react';
import { Activity as ActivityIcon, History } from 'lucide-react';
import { PageHeader, EmptyState } from '@/components/dashboard/common';
import { activityApi } from '@/services/features';
import { timeAgo } from '@/lib/utils';
import type { ActivityEntry } from '@/types';

const ICONS: Record<string, ReactNode> = {
  'auth.register': <ActivityIcon className="h-4 w-4" />,
  'auth.login': <ActivityIcon className="h-4 w-4" />,
  'contact.created': <ActivityIcon className="h-4 w-4" />,
  'contact.updated': <ActivityIcon className="h-4 w-4" />,
  'contact.deleted': <ActivityIcon className="h-4 w-4" />,
  'task.created': <ActivityIcon className="h-4 w-4" />,
  'task.updated': <ActivityIcon className="h-4 w-4" />,
  'task.deleted': <ActivityIcon className="h-4 w-4" />,
};

function describe(e: ActivityEntry): string {
  const meta: Record<string, unknown> = e.metadata ?? {};
  switch (e.type) {
    case 'auth.register':
      return 'Signed up for LifeOS';
    case 'auth.login':
      return 'Signed in to your workspace';
    case 'auth.google_login':
      return 'Signed in with Google';
    case 'auth.email_verified':
      return 'Verified your email address';
    case 'auth.forgot_password':
      return 'Requested a password reset';
    case 'auth.password_reset':
      return 'Reset your password';
    case 'contact.created':
      return `Added contact${meta.email ? ` ${String(meta.email)}` : ''}`;
    case 'contact.updated':
      return 'Updated a contact';
    case 'contact.deleted':
      return 'Deleted a contact';
    case 'task.created':
      return `Created task${meta.title ? ` “${String(meta.title)}”` : ''}`;
    case 'task.updated':
      return 'Updated a task';
    case 'task.deleted':
      return 'Deleted a task';
    case 'settings.updated':
      return 'Updated settings';
    case 'profile.updated':
      return 'Updated your profile';
    default:
      return e.type.replace(/\./g, ' ');
  }
}

export function Activity() {
  const [items, setItems] = useState<ActivityEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    activityApi
      .list()
      .then((r) => setItems(r.activity))
      .catch(() => setItems([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <>
      <PageHeader title="Activity" description="A chronological record of everything happening in your workspace." />

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="skeleton h-14 w-full" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={<History className="h-6 w-6" />}
          title="No activity yet"
          description="Your actions across the workspace will appear here."
        />
      ) : (
        <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
          {items.map((e) => (
            <li key={e.id} className="flex items-center gap-4 px-5 py-4">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                {ICONS[e.type] ?? <ActivityIcon className="h-4 w-4" />}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-foreground">{describe(e)}</p>
                <p className="text-xs text-muted-foreground">{timeAgo(e.createdAt)}</p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}