import { useEffect, useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { Dialog } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input, Textarea } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { contactsApi, type ContactInput } from '@/services/contacts';
import { ApiError } from '@/services/api';
import type { Contact, ContactStatus } from '@/types';

const statuses: ContactStatus[] = ['lead', 'qualified', 'proposal', 'won', 'lost'];

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  contact?: Contact | null;
  onSaved: (contact: Contact) => void;
}

const empty: ContactInput = { firstName: '', lastName: '', email: '', company: '', role: '', phone: '', status: 'lead', dealValue: 0, tags: [], notes: '' };

export function ContactFormDialog({ open, onOpenChange, contact, onSaved }: Props) {
  const [form, setForm] = useState<ContactInput>(empty);
  const [tagsText, setTagsText] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (contact) {
      setForm({
        firstName: contact.firstName,
        lastName: contact.lastName,
        email: contact.email,
        company: contact.company,
        role: contact.role,
        phone: contact.phone,
        status: contact.status,
        dealValue: contact.dealValue,
        tags: contact.tags,
        notes: contact.notes,
      });
      setTagsText(contact.tags.join(', '));
    } else {
      setForm(empty);
      setTagsText('');
    }
  }, [open, contact]);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!form.firstName.trim()) {
      setError('First name is required.');
      return;
    }
    setLoading(true);
    try {
      const payload: ContactInput = { ...form, tags: tagsText.split(',').map((t) => t.trim()).filter(Boolean).slice(0, 10) };
      const res = contact ? await contactsApi.update(contact.id, payload) : await contactsApi.create(payload);
      toast.success(contact ? 'Contact updated' : 'Contact created');
      onSaved(res.contact);
      onOpenChange(false);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Something went wrong saving this contact.');
    } finally {
      setLoading(false);
    }
  };

  const update = <K extends keyof ContactInput>(key: K, value: ContactInput[K]) => setForm((f) => ({ ...f, [key]: value }));

  return (
    <Dialog
      open={open}
      onClose={() => !loading && onOpenChange(false)}
      title={contact ? 'Edit contact' : 'New contact'}
      description={contact ? 'Update this contact or deal.' : 'Add a person or company to your pipeline.'}
    >
      {error && (
        <div role="alert" className="mb-4 rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {error}
        </div>
      )}
      <form onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="firstName">First name *</Label>
          <Input id="firstName" required value={form.firstName} onChange={(e) => update('firstName', e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="lastName">Last name</Label>
          <Input id="lastName" value={form.lastName} onChange={(e) => update('lastName', e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="email">Email</Label>
          <Input id="email" type="email" value={form.email} onChange={(e) => update('email', e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="company">Company</Label>
          <Input id="company" value={form.company} onChange={(e) => update('company', e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="role">Role</Label>
          <Input id="role" value={form.role} onChange={(e) => update('role', e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="phone">Phone</Label>
          <Input id="phone" value={form.phone} onChange={(e) => update('phone', e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="status">Stage</Label>
          <Select id="status" value={form.status} onChange={(e) => update('status', e.target.value as ContactStatus)}>
            {statuses.map((s) => (
              <option key={s} value={s}>{s[0].toUpperCase() + s.slice(1)}</option>
            ))}
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="dealValue">Deal value (USD)</Label>
          <Input id="dealValue" type="number" min={0} step="100" value={form.dealValue} onChange={(e) => update('dealValue', Number(e.target.value) || 0)} />
        </div>
        <div className="space-y-1.5 sm:col-span-2">
          <Label htmlFor="tags">Tags (comma-separated)</Label>
          <Input id="tags" value={tagsText} onChange={(e) => setTagsText(e.target.value)} placeholder="enterprise, warm, q3-rank" />
        </div>
        <div className="space-y-1.5 sm:col-span-2">
          <Label htmlFor="notes">Notes</Label>
          <Textarea id="notes" rows={3} value={form.notes} onChange={(e) => update('notes', e.target.value)} placeholder="Context, next steps, anything relevant…" />
        </div>
        <div className="flex justify-end gap-2 sm:col-span-2">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={loading}>
            Cancel
          </Button>
          <Button type="submit" loading={loading}>
            {contact ? 'Save changes' : 'Add contact'}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}