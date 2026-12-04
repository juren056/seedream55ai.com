import { ArrowRight } from 'lucide-react';

import { Link } from '@/core/i18n/navigation';
import { m } from '@/paraglide/messages.js';

export function FreeToolsBanner() {
  return (
    <Link
      href="/free-tools"
      className="border-primary/30 bg-primary/5 mt-6 flex flex-wrap items-center justify-between gap-4 rounded-xl border p-5"
    >
      <span>
        <strong className="block text-lg">{m['free_tools.title']()}</strong>
        <span className="text-muted-foreground mt-1 block text-sm">
          {m['free_tools.description']()}
        </span>
      </span>
      <ArrowRight className="text-primary size-5 shrink-0" />
    </Link>
  );
}
