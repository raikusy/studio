import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { CogIcon } from '@/components/icons';
import { Settings } from 'lucide-react';

export function Header() {
  return (
    <header className="sticky top-0 z-50 w-full border-b bg-card/80 backdrop-blur-sm mx-auto">
      <div className="container flex h-16 items-center justify-between">
        <Link href="/" className="flex items-center gap-2">
          <CogIcon className="h-7 w-7 text-primary" />
          <span className="text-xl font-bold tracking-tight text-foreground">
            CogConsensus
          </span>
        </Link>
        <nav>
          <Button variant="ghost" size="icon" asChild>
            <Link href="/settings" aria-label="Settings">
              <Settings className="h-5 w-5" />
            </Link>
          </Button>
        </nav>
      </div>
    </header>
  );
}
