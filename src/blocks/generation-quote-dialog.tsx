import { useEffect, useRef, useState } from 'react';

import {
  registerGenerationConfirmation,
  type GenerationQuote,
} from '@/lib/generation-confirmation';
import { m } from '@/paraglide/messages.js';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

export function GenerationQuoteDialog() {
  const [quote, setQuote] = useState<GenerationQuote | null>(null);
  const pending = useRef<((value: boolean) => void) | null>(null);
  const finish = (accepted: boolean) => {
    pending.current?.(accepted);
    pending.current = null;
    setQuote(null);
  };
  useEffect(() => {
    const unregister = registerGenerationConfirmation(
      (next) =>
        new Promise<boolean>((resolve) => {
          // Two concurrent workflows cannot replace an unconfirmed charge silently.
          pending.current?.(false);
          pending.current = resolve;
          setQuote(next);
        })
    );
    return () => {
      unregister();
      pending.current?.(false);
      pending.current = null;
    };
  }, []);
  return (
    <Dialog
      open={Boolean(quote)}
      onOpenChange={(open) => {
        if (!open) finish(false);
      }}
    >
      <DialogContent className="border-border border sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{m['pricing.quote.title']()}</DialogTitle>
          <DialogDescription>
            {m['pricing.quote.description']()}
          </DialogDescription>
        </DialogHeader>
        {quote && (
          <div className="space-y-4 py-2">
            <p className="font-semibold">{quote.model}</p>
            <p className="text-primary text-4xl font-semibold tabular-nums">
              {m['pricing.quote.total']({ credits: quote.credits })}
            </p>
            <p className="text-muted-foreground text-sm">
              {m['pricing.quote.counts']({
                outputs: quote.outputCount,
                inputs: quote.inputCount,
              })}
            </p>
            <p className="text-muted-foreground text-xs leading-relaxed">
              {m['pricing.quote.refund']()}
            </p>
          </div>
        )}
        <DialogFooter>
          <Button variant="outline" onClick={() => finish(false)}>
            {m['pricing.quote.cancel']()}
          </Button>
          <Button onClick={() => finish(true)}>
            {m['pricing.quote.confirm']()}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
