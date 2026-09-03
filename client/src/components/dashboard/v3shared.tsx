import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { toast } from 'sonner';
import { AlertTriangle } from 'lucide-react';
import { Dialog } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/dashboard/common';
import { ApiError } from '@/services/api';
import { Label } from '@/components/ui/label';

/** Human-readable message for any thrown value. */
export function errText(e: unknown): string {
  if (e instanceof ApiError) return e.message;
  if (e instanceof Error) return e.message;
  return 'Something went wrong. Please try again.';
}

/**
 * Loads a collection from the API with skeleton/error handling.
 * Pass a stable loader (wrap in useCallback) — the list refetches when its
 * identity changes. Mutations elsewhere bust the shared GET cache, so
 * calling reload() after a mutation always sees fresh data.
 */
export function useCrudList<T>(loader: () => Promise<T[]>) {
  const [items, setItems] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  const reload = useCallback(async () => {
    setLoading(true);
    try {
      setItems(await loader());
      setFailed(false);
    } catch (e) {
      setFailed(true);
      toast.error(errText(e));
    } finally {
      setLoading(false);
    }
  }, [loader]);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { items, setItems, loading, failed, reload };
}

export function ListSkeleton({ rows = 3, className = 'h-24' }: { rows?: number; className?: string }) {
  return (
    <div className="grid gap-4">
      {Array.from({ length: rows }).map((_, i) => (
        <Skeleton key={i} className={className} />
      ))}
    </div>
  );
}

export function LoadError({ onRetry }: { onRetry: () => void }) {
  return (
    <EmptyState
      icon={<AlertTriangle className="h-6 w-6" />}
      title="Couldn't load this section"
      description="Check your connection and try again."
      action={
        <Button size="sm" variant="outline" onClick={onRetry}>
          Retry
        </Button>
      }
    />
  );
}

/** Label + control wrapper for dialog forms. */
export function Field({ label, htmlFor, children }: { label: string; htmlFor?: string; children: ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
    </div>
  );
}

interface FormDialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  submitLabel?: string;
  saving?: boolean;
  error?: string | null;
  onSubmit: (e: FormEvent) => void;
  children: ReactNode;
}

/** Dialog + form + error banner + Cancel/Save row (matches existing dialog styling). */
export function FormDialog({
  open, onClose, title, description, submitLabel = 'Save', saving = false, error = null, onSubmit, children,
}: FormDialogProps) {
  return (
    <Dialog open={open} onClose={() => !saving && onClose()} title={title} description={description}>
      {error && (
        <div role="alert" className="mb-4 rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {error}
        </div>
      )}
      <form onSubmit={onSubmit} className="grid gap-4">
        {children}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" loading={saving}>
            {submitLabel}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
