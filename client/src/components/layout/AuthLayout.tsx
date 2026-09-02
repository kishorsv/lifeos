import { Link } from 'react-router-dom';
import { Logo } from '@/components/ui/logo';
import { ThemeToggle } from '@/components/ui/themeToggle';
import type { ReactNode } from 'react';

export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="relative flex min-h-screen flex-col">
      <header className="flex h-16 items-center justify-between px-6">
        <Link to="/" aria-label="LifeOS home">
          <Logo />
        </Link>
        <ThemeToggle />
      </header>
      <main className="flex flex-1 items-center justify-center px-4 py-10">
        <div className="w-full max-w-md">{children}</div>
      </main>
    </div>
  );
}