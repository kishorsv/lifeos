import { Link } from 'react-router-dom';
import { Logo } from '@/components/ui/logo';
import { ThemeToggle } from '@/components/ui/themeToggle';
import { AuroraBackground } from '@/components/ui/AuroraBackground';
import type { ReactNode } from 'react';

export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="relative flex min-h-screen flex-col">
      <AuroraBackground className="absolute inset-0" />
      <header className="relative flex h-16 items-center justify-between px-6">
        <Link to="/" aria-label="LifeOS home">
          <Logo />
        </Link>
        <ThemeToggle />
      </header>
      <main className="relative flex flex-1 items-center justify-center px-4 py-10">
        <div className="w-full max-w-md">{children}</div>
      </main>
    </div>
  );
}