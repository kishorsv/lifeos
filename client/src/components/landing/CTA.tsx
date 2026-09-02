import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Reveal } from '@/components/ui/reveal';

export function CTA() {
  return (
    <section className="section-pad">
      <div className="container-site">
        <Reveal>
          <div className="relative overflow-hidden rounded-3xl border border-primary/20 bg-gradient-to-br from-primary/15 via-background to-accent/15 px-6 py-16 text-center sm:py-20">
            <div className="pointer-events-none absolute inset-0 subtle-grid opacity-40" aria-hidden />
            <h2 className="relative mx-auto max-w-2xl text-3xl font-bold tracking-tight text-foreground sm:text-5xl">
              Ready to work smarter?
            </h2>
            <p className="relative mx-auto mt-4 max-w-xl text-base text-muted-foreground sm:text-lg">
              Join thousands of teams already running their productivity and sales in one calm, beautiful workspace.
            </p>
            <div className="relative mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link to="/register">
                <Button size="lg" icon={<ArrowRight className="h-4 w-4" />}>
                  Start free today
                </Button>
              </Link>
              <Link to="/login">
                <Button size="lg" variant="ghost">
                  I already have an account
                </Button>
              </Link>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}