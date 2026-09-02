import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Logo } from '@/components/ui/logo';

export function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4 text-center">
      <Logo />
      <p className="mt-12 text-6xl font-bold tracking-tight text-gradient sm:text-8xl">404</p>
      <h1 className="mt-4 text-2xl font-bold text-foreground">This page took a wrong turn</h1>
      <p className="mt-2 max-w-md text-sm text-muted-foreground sm:text-base">
        The page you're looking for doesn't exist or may have been moved.
      </p>
      <div className="mt-8 flex gap-3">
        <Link to="/">
          <Button>Back to home</Button>
        </Link>
        <Link to="/dashboard">
          <Button variant="outline">Go to dashboard</Button>
        </Link>
      </div>
    </div>
  );
}