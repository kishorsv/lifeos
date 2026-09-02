import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { ShieldCheck, Loader2, XCircle } from 'lucide-react';
import { AuthLayout } from '@/components/layout/AuthLayout';
import { Button } from '@/components/ui/button';
import { authApi } from '@/services/auth';
import { ApiError } from '@/services/api';

export function VerifyEmail() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') ?? '';
  const navigate = useNavigate();

  const [state, setState] = useState<'loading' | 'success' | 'error'>('loading');
  const [message, setMessage] = useState('Verifying your email…');

  useEffect(() => {
    if (!token) {
      setState('error');
      setMessage('Missing verification token. Please use the link from your email.');
      return;
    }
    authApi
      .verifyEmail(token)
      .then(() => setState('success'))
      .catch((err: unknown) => {
        setState('error');
        setMessage(err instanceof ApiError ? err.message : 'Verification failed. Please try again.');
      });
  }, [token]);

  return (
    <AuthLayout>
      <div className="rounded-xl border border-border bg-card p-8 text-center">
        {state === 'loading' && (
          <>
            <Loader2 className="mx-auto h-10 w-10 animate-spin text-primary" aria-hidden />
            <p className="mt-4 text-sm font-medium text-foreground">{message}</p>
          </>
        )}
        {state === 'success' && (
          <>
            <ShieldCheck className="mx-auto h-12 w-12 text-success" aria-hidden />
            <h1 className="mt-4 text-xl font-bold text-foreground">Email verified</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Your email is confirmed. You're ready to make the most of LifeOS.
            </p>
            <Button className="mt-6" onClick={() => navigate('/dashboard')}>
              Go to my dashboard
            </Button>
          </>
        )}
        {state === 'error' && (
          <>
            <XCircle className="mx-auto h-12 w-12 text-destructive" aria-hidden />
            <h1 className="mt-4 text-xl font-bold text-foreground">Verification failed</h1>
            <p className="mt-2 text-sm text-muted-foreground">{message}</p>
            <Link to="/dashboard">
              <Button variant="outline" className="mt-6">
                Back to dashboard
              </Button>
            </Link>
          </>
        )}
      </div>
    </AuthLayout>
  );
}