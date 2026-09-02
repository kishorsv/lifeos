import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { refreshAccessToken } from '@/services/api';
import { AuthLayout } from '@/components/layout/AuthLayout';
import { useAuth } from '@/hooks/useAuth';

/** Landing page for the Google OAuth redirect (server sets refresh cookie, we finish the session). */
export function OAuthCallback() {
  const navigate = useNavigate();
  const { reload } = useAuth();
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    (async () => {
      const ok = await refreshAccessToken();
      if (ok) {
        try {
          await reload();
        } catch {
          /* fall through to dashboard regardless */
        }
        navigate('/dashboard', { replace: true });
      } else {
        navigate('/login?error=google', { replace: true });
      }
    })();
  }, [navigate, reload]);

  return (
    <AuthLayout>
      <div className="flex flex-col items-center justify-center py-16 text-center">
        <Loader2 className="h-10 w-10 animate-spin text-primary" aria-hidden />
        <p className="mt-4 text-sm font-medium text-foreground">Finishing your sign-in…</p>
      </div>
    </AuthLayout>
  );
}