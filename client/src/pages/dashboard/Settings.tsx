import { useEffect, useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import { PageHeader } from '@/components/dashboard/common';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';
import { Select } from '@/components/ui/select';
import { useAuth } from '@/hooks/useAuth';
import { ApiError } from '@/services/api';
import type { Settings as SettingsType, ThemePref } from '@/types';

export function Settings() {
  const { user, updateSettings } = useAuth();
  const [settings, setSettings] = useState<SettingsType>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (user?.settings) setSettings(user.settings);
  }, [user?.settings]);

  const save = async (patch: Partial<SettingsType>) => {
    const next = { ...settings, ...patch };
    setSettings(next);
    setSaving(true);
    try {
      await updateSettings(patch);
      toast.success('Settings saved');
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Failed to save settings');
      if (user?.settings) setSettings(user.settings);
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <PageHeader
        title="Settings"
        description="Personalize how LifeOS looks and communicates with you."
        actions={
          <Button variant="outline" size="sm" disabled={!saving} loading={saving}>
            {!saving ? 'Autosaved' : 'Saving…'}
          </Button>
        }
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Appearance</CardTitle>
            <CardDescription>Choose how LifeOS looks in this browser.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <Label>Theme</Label>
              <Select
                value={settings.theme ?? 'system'}
                onChange={(e) => save({ theme: e.target.value as ThemePref })}
                className="w-44"
              >
                <option value="system">System</option>
                <option value="light">Light</option>
                <option value="dark">Dark</option>
              </Select>
            </div>
            <p className="text-xs text-muted-foreground">
              Theme selections are stored on your account and synced across devices.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Notifications</CardTitle>
            <CardDescription>Control which notifications you receive.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <Row
              label="Email notifications"
              description="Product updates and important account emails."
              checked={settings.emailNotifications ?? true}
              onChange={(v) => save({ emailNotifications: v })}
            />
            <Row
              label="Push notifications"
              description="Real-time alerts in your browser."
              checked={settings.pushNotifications ?? true}
              onChange={(v) => save({ pushNotifications: v })}
            />
            <Row
              label="Weekly report"
              description="A summary of your workspace activity every Monday."
              checked={settings.weeklyReport ?? false}
              onChange={(v) => save({ weeklyReport: v })}
            />
          </CardContent>
        </Card>
      </div>
    </>
  );
}

function Row({
  label,
  description,
  checked,
  onChange,
}: {
  label: string;
  description: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div>
        <Label>{label}</Label>
        <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>
      </div>
      <Switch checked={checked} onCheckedChange={onChange} label={label} />
    </div>
  );
}

function Label({ children }: { children: ReactNode }) {
  return <span className="text-sm font-medium text-foreground">{children}</span>;
}