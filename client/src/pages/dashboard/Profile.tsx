import { useEffect, useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { Save } from 'lucide-react';
import { PageHeader } from '@/components/dashboard/common';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input, Textarea } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Avatar } from '@/components/ui/avatar';
import { useAuth } from '@/hooks/useAuth';
import { ApiError } from '@/services/api';
import { authApi } from '@/services/auth';
import type { Profile } from '@/types';

export function Profile() {
  const { user, updateProfile } = useAuth();
  const [form, setForm] = useState<Profile>({});
  const [saving, setSaving] = useState(false);
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [pwdSaving, setPwdSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (user?.profile) setForm(user.profile);
  }, [user?.profile]);

  const save = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateProfile({
        displayName: form.displayName,
        title: form.title,
        company: form.company,
        location: form.location,
        phone: form.phone,
        bio: form.bio,
        timezone: form.timezone,
        avatarColor: form.avatarColor,
      });
      toast.success('Profile updated');
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  const changePassword = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (next.length < 8) {
      setError('New password must be at least 8 characters.');
      return;
    }
    setPwdSaving(true);
    try {
      await authApi.changePassword({ currentPassword: current, newPassword: next });
      setCurrent('');
      setNext('');
      toast.success('Password changed — you can sign in again with the new one.');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to change password.');
    } finally {
      setPwdSaving(false);
    }
  };

  const setField = <K extends keyof Profile>(key: K, value: Profile[K]) => setForm((f) => ({ ...f, [key]: value }));

  return (
    <>
      <PageHeader title="Profile" description="Manage the information shown across your workspace." />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>Personal details</CardTitle>
              <CardDescription>This information appears on your account and activity.</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={save} className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="displayName">Display name</Label>
                  <Input id="displayName" value={form.displayName ?? ''} onChange={(e) => setField('displayName', e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="title">Title</Label>
                  <Input id="title" value={form.title ?? ''} onChange={(e) => setField('title', e.target.value)} placeholder="Head of Sales" />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="company">Company</Label>
                  <Input id="company" value={form.company ?? ''} onChange={(e) => setField('company', e.target.value)} placeholder="Company Inc." />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="location">Location</Label>
                  <Input id="location" value={form.location ?? ''} onChange={(e) => setField('location', e.target.value)} placeholder="New York, USA" />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="phone">Phone</Label>
                  <Input id="phone" value={form.phone ?? ''} onChange={(e) => setField('phone', e.target.value)} placeholder="+1 555 000 0000" />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="timezone">Timezone</Label>
                  <Input id="timezone" value={form.timezone ?? 'UTC'} onChange={(e) => setField('timezone', e.target.value)} placeholder="UTC" />
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="bio">Bio</Label>
                  <Textarea id="bio" rows={3} value={form.bio ?? ''} onChange={(e) => setField('bio', e.target.value)} placeholder="A short blurb about you…" />
                </div>
                <div className="flex justify-end sm:col-span-2">
                  <Button type="submit" loading={saving} icon={!saving ? <Save className="h-4 w-4" /> : undefined}>
                    Save changes
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>You</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col items-center gap-3 text-center">
              <Avatar name={user?.name} src={user?.avatarUrl} size="lg" />
              <div>
                <p className="font-semibold text-foreground">{user?.name}</p>
                <p className="text-sm text-muted-foreground">{user?.email}</p>
                <span className="mt-1 inline-flex rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary">
                  {user?.role}
                </span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Password</CardTitle>
              <CardDescription>Update your password regularly.</CardDescription>
            </CardHeader>
            <CardContent>
              {error && (
                <div role="alert" className="mb-4 rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
                  {error}
                </div>
              )}
              <form onSubmit={changePassword} className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="current">Current password</Label>
                  <Input id="current" type="password" autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="next">New password</Label>
                  <Input id="next" type="password" autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} placeholder="At least 8 characters" />
                </div>
                <Button type="submit" variant="outline" className="w-full" loading={pwdSaving}>
                  Change password
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}