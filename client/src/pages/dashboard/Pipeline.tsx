import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { Plus, Trash2, Edit3, Search, Users2, DollarSign } from 'lucide-react';
import { PageHeader, EmptyState } from '@/components/dashboard/common';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ContactFormDialog } from '@/components/dashboard/ContactFormDialog';
import { contactsApi } from '@/services/contacts';
import { ApiError } from '@/services/api';
import { formatCurrency, formatDate } from '@/lib/utils';
import type { Contact, ContactStatus } from '@/types';

const STAGES: ContactStatus[] = ['lead', 'qualified', 'proposal', 'won', 'lost'];
const STAGE_META: Record<ContactStatus, { label: string; dot: string }> = {
  lead: { label: 'Lead', dot: 'bg-sky-500' },
  qualified: { label: 'Qualified', dot: 'bg-violet-500' },
  proposal: { label: 'Proposal', dot: 'bg-amber-500' },
  won: { label: 'Won', dot: 'bg-emerald-500' },
  lost: { label: 'Lost', dot: 'bg-rose-500' },
};

export function Pipeline() {
  const [searchParams] = useSearchParams();
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(searchParams.get('open') === 'contact');
  const [editing, setEditing] = useState<Contact | null>(null);
  const [search, setSearch] = useState(searchParams.get('search') ?? '');
  const [searchInput, setSearchInput] = useState(search);

  const load = useCallback(async (term = search) => {
    setLoading(true);
    try {
      const res = await contactsApi.list({ search: term || undefined });
      setContacts(res.contacts);
    } catch {
      toast.error('Failed to load contacts');
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  const deleteContact = async (c: Contact) => {
    if (!window.confirm(`Delete ${c.firstName} ${c.lastName}? This cannot be undone.`)) return;
    try {
      await contactsApi.remove(c.id);
      setContacts((prev) => prev.filter((x) => x.id !== c.id));
      toast.success('Contact deleted');
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Failed to delete contact');
    }
  };

  const openNew = () => {
    setEditing(null);
    setDialogOpen(true);
  };
  const openEdit = (c: Contact) => {
    setEditing(c);
    setDialogOpen(true);
  };

  const move = async (c: Contact, status: ContactStatus) => {
    const res = await contactsApi.update(c.id, { status });
    setContacts((prev) => prev.map((x) => (x.id === c.id ? res.contact : x)));
  };

  const grouped = (status: ContactStatus) => contacts.filter((c) => c.status === status);
  const columnValue = (status: ContactStatus) => grouped(status).reduce((sum, c) => sum + c.dealValue, 0);

  return (
    <>
      <PageHeader
        title="Pipeline"
        description="Your deals, from first touch to signed."
        actions={
          <Button size="sm" icon={<Plus className="h-4 w-4" />} onClick={openNew}>
            Add contact
          </Button>
        }
      />

      <form
        className="relative mb-6 max-w-sm"
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          setSearch(searchInput.trim());
        }}
      >
        <input
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          placeholder="Search by name, email or company…"
          aria-label="Search contacts"
          className="h-10 w-full rounded-lg border border-input bg-background pl-9 pr-10 text-sm transition-colors focus:outline-none focus:ring-2 focus:ring-ring"
        />
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        {searchInput && (
          <button
            type="button"
            onClick={() => {
              setSearchInput('');
              setSearch('');
            }}
            aria-label="Clear search"
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs font-medium text-muted-foreground hover:text-foreground"
          >
            Clear
          </button>
        )}
      </form>

      {loading && contacts.length === 0 ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {STAGES.map((s) => (
            <div key={s} className="space-y-3">
              <div className="skeleton h-6 w-24" />
              <div className="skeleton h-28 w-full" />
              <div className="skeleton h-28 w-full" />
            </div>
          ))}
        </div>
      ) : contacts.length === 0 ? (
        <EmptyState
          icon={<Users2 className="h-6 w-6" />}
          title="No contacts yet"
          description={search ? 'No contacts match your search.' : 'Add your first lead to start building your pipeline.'}
          action={
            !search && (
              <Button onClick={openNew}>
                <Plus className="h-4 w-4" /> Add your first contact
              </Button>
            )
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 overflow-x-auto pb-4 md:grid-cols-2 xl:grid-cols-5">
          {STAGES.map((stage) => (
            <div key={stage} className="min-w-[240px]">
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className={`h-2 w-2 rounded-full ${STAGE_META[stage].dot}`} />
                  <span className="text-sm font-semibold text-foreground">{STAGE_META[stage].label}</span>
                  <span className="rounded-full bg-secondary px-2 py-0.5 text-xs font-medium text-muted-foreground">
                    {grouped(stage).length}
                  </span>
                </div>
                <span className="text-xs font-medium text-muted-foreground">{formatCurrency(columnValue(stage))}</span>
              </div>

              <div className="space-y-3">
                {grouped(stage).map((c) => (
                  <ContactCard
                    key={c.id}
                    contact={c}
                    onEdit={() => openEdit(c)}
                    onDelete={() => deleteContact(c)}
                    onMove={move}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      <ContactFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        contact={editing}
        onSaved={(saved) => {
          setContacts((prev) => {
            const exists = prev.some((x) => x.id === saved.id);
            return exists ? prev.map((x) => (x.id === saved.id ? saved : x)) : [saved, ...prev];
          });
        }}
      />
    </>
  );
}

function ContactCard({
  contact,
  onEdit,
  onDelete,
  onMove,
}: {
  contact: Contact;
  onEdit: () => void;
  onDelete: () => void;
  onMove: (c: Contact, s: ContactStatus) => void;
}) {
  return (
    <div className="group rounded-xl border border-border bg-card p-4 transition-all duration-200 hover:border-primary/30 hover:shadow-md">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-foreground">
            {contact.firstName} {contact.lastName}
          </p>
          {contact.company && <p className="truncate text-xs text-muted-foreground">{contact.company}</p>}
        </div>
        {contact.dealValue > 0 && (
          <span className="inline-flex items-center gap-1 text-sm font-bold text-foreground">
            <DollarSign className="h-3.5 w-3.5 text-emerald-500" />
            {formatCurrency(contact.dealValue)}
          </span>
        )}
      </div>

      {contact.tags.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {contact.tags.slice(0, 3).map((t) => (
            <Badge key={t} className="bg-secondary/80 text-muted-foreground">
              {t}
            </Badge>
          ))}
        </div>
      )}

      <div className="mt-3 flex items-center justify-between">
        <select
          aria-label="Move stage"
          value={contact.status}
          onChange={(e) => onMove(contact, e.target.value as ContactStatus)}
          className="rounded-md border border-border bg-background px-1.5 py-1 text-xs font-medium text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
        >
          {STAGES.map((s) => (
            <option key={s} value={s}>
              {STAGE_META[s].label}
            </option>
          ))}
        </select>
        <div className="flex items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100">
          <button onClick={onEdit} aria-label="Edit" className="rounded-md p-1.5 text-muted-foreground hover:bg-secondary hover:text-foreground">
            <Edit3 className="h-3.5 w-3.5" />
          </button>
          <button onClick={onDelete} aria-label="Delete" className="rounded-md p-1.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive">
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
      <p className="mt-2 text-[11px] text-muted-foreground">Added {formatDate(contact.createdAt)}</p>
    </div>
  );
}