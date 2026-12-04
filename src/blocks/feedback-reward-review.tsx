import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { apiGet, apiPost } from '@/lib/api-client';
import { feedbackQuality } from '@/lib/feedback-quality';
import { toast } from '@/lib/toast';
import { m } from '@/paraglide/messages.js';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';

export function FeedbackRewardReview({
  ticketId,
  admin = false,
}: {
  ticketId: string;
  admin?: boolean;
}) {
  const [text, setText] = useState('');
  const client = useQueryClient();
  const query = useQuery({
    queryKey: ['feedback-review', ticketId],
    queryFn: () =>
      apiGet<{
        status: string;
        rewardCredits: number;
        customText: string;
        note?: string;
      } | null>(
        `/api/generation-feedback-review?ticketId=${encodeURIComponent(ticketId)}`
      ),
  });
  const mutation = useMutation({
    mutationFn: (action: string) =>
      apiPost('/api/generation-feedback-review', {
        ticketId,
        action,
        text,
        expectedText: query.data?.customText,
      }),
    onSuccess: () => {
      setText('');
      client.invalidateQueries({ queryKey: ['feedback-review', ticketId] });
      client.invalidateQueries({ queryKey: ['admin-tickets'] });
      client.invalidateQueries({ queryKey: ['tickets'] });
      toast.success(m['feedback_review.saved']());
    },
    onError: (e: Error) =>
      toast.error(
        e.message.startsWith('feedback_quality_')
          ? m['feedback_review.quality']()
          : e.message
      ),
  });
  if (query.isError)
    return <p role="alert">{m['feedback_review.load_error']()}</p>;
  const data = query.data;
  if (!data) return null;
  const labels: Record<string, string> = {
    pending: m['feedback_review.pending'](),
    needs_changes: m['feedback_review.needs_changes'](),
    rewarded: m['feedback_review.rewarded'](),
    rejected: m['feedback_review.rejected'](),
  };
  const color =
    data.status === 'rewarded'
      ? 'text-emerald-700 dark:text-emerald-300'
      : data.status === 'rejected'
        ? 'text-red-700 dark:text-red-300'
        : 'text-amber-800 dark:text-amber-300';
  const editable = admin
    ? data.status === 'pending'
    : data.status === 'needs_changes';
  return (
    <section
      className="space-y-3 rounded-xl border p-4"
      aria-label={m['feedback_review.title']()}
    >
      <h3 className="font-semibold">{m['feedback_review.title']()}</h3>
      <blockquote className="border-l-2 pl-3 text-sm break-words whitespace-pre-wrap">
        {data.customText}
      </blockquote>
      <p className={color}>
        {labels[data.status] || data.status} · {data.rewardCredits}{' '}
        {m['feedback_review.credits']()}
      </p>
      <p className="text-muted-foreground text-sm">
        {m['feedback_review.policy']()}
      </p>
      {data.note && <p className="text-sm whitespace-pre-wrap">{data.note}</p>}
      {editable && (
        <>
          <label className="block space-y-2 text-sm">
            {admin
              ? m['feedback_review.reason']()
              : m['feedback_review.supplement']()}
            <Textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              maxLength={2000}
              rows={3}
            />
          </label>
          <p className="text-muted-foreground text-xs">
            {admin
              ? m['feedback_review.human_hint']()
              : m['feedback_review.quality']()}
          </p>
          <div className="flex flex-wrap gap-2">
            {admin ? (
              <>
                <Button
                  disabled={mutation.isPending || text.trim().length < 4}
                  onClick={() => mutation.mutate('approve')}
                >
                  {m['feedback_review.approve']()}
                </Button>
                <Button
                  variant="outline"
                  disabled={mutation.isPending || text.trim().length < 4}
                  onClick={() => mutation.mutate('needs_changes')}
                >
                  {m['feedback_review.request_more']()}
                </Button>
                <Button
                  variant="outline"
                  disabled={mutation.isPending || text.trim().length < 4}
                  onClick={() => mutation.mutate('reject')}
                >
                  {m['feedback_review.reject']()}
                </Button>
              </>
            ) : (
              <Button
                disabled={mutation.isPending || !!feedbackQuality(text)}
                onClick={() => mutation.mutate('supplement')}
              >
                {m['feedback_review.resubmit']()}
              </Button>
            )}
          </div>
        </>
      )}
    </section>
  );
}
