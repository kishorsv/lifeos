import { Logo } from '@/components/ui/logo';
import { Button } from '@/components/ui/button';
import { Github, Twitter, Linkedin, Mail } from 'lucide-react';

const product = [
  { label: 'Deal pipeline', href: '#features' },
  { label: 'Tasks', href: '#features' },
  { label: 'Analytics', href: '#solutions' },
  { label: 'Pricing', href: '#pricing' },
];
const company = [
  { label: 'About', href: '#about' },
  { label: 'Careers', href: '#contact' },
  { label: 'Contact', href: '#contact' },
  { label: 'Blog', href: '#contact' },
];
const resources = [
  { label: 'Documentation', href: '#contact' },
  { label: 'API reference', href: '#contact' },
  { label: 'Help center', href: '#contact' },
  { label: 'Status', href: '#contact' },
];

export function Footer() {
  return (
    <footer id="contact" className="border-t border-border bg-background">
      <div className="container-site py-16">
        <div className="grid gap-12 md:grid-cols-2 lg:grid-cols-5">
          <div className="lg:col-span-2">
            <Logo />
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-muted-foreground">
              The premium productivity &amp; CRM workspace. Manage deals, tasks and analytics in one
              beautifully crafted, fast and secure place. Free to start.
            </p>
            <div className="mt-6 flex gap-3">
              {[Github, Twitter, Linkedin].map((Icon, i) => (
                <a
                  key={i}
                  href="#contact"
                  aria-label="Social link"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
                >
                  <Icon className="h-4 w-4" />
                </a>
              ))}
            </div>
          </div>

          {[
            { title: 'Product', items: product },
            { title: 'Company', items: company },
            { title: 'Resources', items: resources },
          ].map((col) => (
            <div key={col.title}>
              <h3 className="text-sm font-semibold text-foreground">{col.title}</h3>
              <ul className="mt-4 space-y-2.5">
                {col.items.map((item) => (
                  <li key={item.label}>
                    <a
                      href={item.href}
                      className="text-sm text-muted-foreground transition-colors hover:text-foreground"
                    >
                      {item.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-14 flex flex-col items-center justify-between gap-4 border-t border-border pt-8 sm:flex-row">
          <p className="text-sm text-muted-foreground">
            © {new Date().getFullYear()} LifeOS. All rights reserved.
          </p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => (window.location.href = 'mailto:hello@lifeos.app')}
          >
            <Mail className="h-4 w-4" /> hello@lifeos.app
          </Button>
        </div>
      </div>
    </footer>
  );
}