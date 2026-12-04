import { useEffect, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Gift, MessageCircleHeart } from 'lucide-react';

import { useSession } from '@/core/auth/client';
import { apiGet, apiPost } from '@/lib/api-client';
import { feedbackQuality } from '@/lib/feedback-quality';
import { toast } from '@/lib/toast';
import { cn } from '@/lib/utils';
import { m } from '@/paraglide/messages.js';
import { getLocale } from '@/paraglide/runtime.js';
import { useRewardVisibility } from '@/hooks/use-reward-visibility';
import { MiniPackPurchase } from '@/blocks/mini-pack-purchase';
import {
  claimSeedreamImagePack,
  useSeedreamImagePack,
  useSeedreamPackOffer,
} from '@/blocks/seedream-image-pack';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';

type Props = {
  taskId?: string | null;
  status?: string | null;
  modelId?: string | null;
};

type Eligibility = {
  eligible: boolean;
  firstSuccessfulImage: boolean;
  rewardCredits: number;
  delayMs: number;
};

type Impression = { show: boolean; reason?: string };
type SubmitResult = {
  rewardCredits: number;
  balanceAfter?: number;
  alreadyRewarded: boolean;
};

const OPTIONS = [
  'great',
  'usable_with_edits',
  'prompt_mismatch',
  'detail_error',
  'too_slow',
  'credits_too_high',
  'moderation_issue',
  'other',
] as const;

const SCENES = [
  'product_photo',
  'poster',
  'teaching_material',
  'social_media',
  'personal_creative',
  'other',
] as const;

const feedbackCopy = () => ({
  title: m['feedback_prompt.title'](),
  description: m['feedback_prompt.description'](),
  scene: m['feedback_prompt.scene'](),
  feedback: m['feedback_prompt.feedback'](),
  later: m['feedback_prompt.later'](),
  submitting: m['feedback_prompt.submitting'](),
  success: (credits: number) => m['feedback_prompt.success']({ credits }),
  scenes: {
    product_photo: m['feedback_prompt.scenes.product_photo'](),
    poster: m['feedback_prompt.scenes.poster'](),
    teaching_material: m['feedback_prompt.scenes.teaching_material'](),
    social_media: m['feedback_prompt.scenes.social_media'](),
    personal_creative: m['feedback_prompt.scenes.personal_creative'](),
    other: m['feedback_prompt.scenes.other'](),
  },
  options: {
    great: m['feedback_prompt.options.great'](),
    usable_with_edits: m['feedback_prompt.options.usable_with_edits'](),
    prompt_mismatch: m['feedback_prompt.options.prompt_mismatch'](),
    detail_error: m['feedback_prompt.options.detail_error'](),
    too_slow: m['feedback_prompt.options.too_slow'](),
    credits_too_high: m['feedback_prompt.options.credits_too_high'](),
    moderation_issue: m['feedback_prompt.options.moderation_issue'](),
    other: m['feedback_prompt.options.other'](),
  },
});

export function FirstGenerationFeedback({ taskId, status, modelId }: Props) {
  const { data: session } = useSession();
  const queryClient = useQueryClient();
  const showRewards = useRewardVisibility();
  const [open, setOpen] = useState(false);
  const { openOffer, opened: displayPack } = useSeedreamPackOffer();
  const claimedTask = useRef<string | null>(null);
  const [scene, setScene] = useState<(typeof SCENES)[number] | ''>('');
  const [option, setOption] = useState<(typeof OPTIONS)[number] | ''>('');
  const [customText, setCustomText] = useState('');
  const attemptedTaskRef = useRef<string | null>(null);
  const submittedRef = useRef(false);
  const locale = getLocale();
  const c = feedbackCopy();
  const userId = session?.user.id;
  const activeTask = useRef({ userId, taskId });
  activeTask.current = { userId, taskId };

  const eligibility = useQuery({
    queryKey: ['generation-feedback-eligibility', session?.user?.id, taskId],
    queryFn: () =>
      apiGet<Eligibility>(
        `/api/generation-feedback?taskId=${encodeURIComponent(taskId || '')}`
      ),
    enabled:
      Boolean(session?.user && taskId) &&
      status === 'success' &&
      attemptedTaskRef.current !== taskId,
    retry: false,
    staleTime: Infinity,
  });
  const firstImage = Boolean(
    status === 'success' && eligibility.data?.firstSuccessfulImage
  );
  const pack = useSeedreamImagePack(
    userId,
    taskId,
    Boolean(taskId && status === 'success')
  );
  const packClaim = useMutation({
    mutationFn: ({ taskId }: { taskId: string; userId: string }) =>
      claimSeedreamImagePack(taskId),
    onSuccess: (offer, claimed) => {
      if (
        !offer.shown ||
        claimed.userId !== activeTask.current.userId ||
        claimed.taskId !== activeTask.current.taskId
      )
        return;
      void queryClient.invalidateQueries({
        queryKey: ['seedream-image-pack', userId, null],
      });
      openOffer({
        source:
          offer.autoOffer === 'low_balance'
            ? 'low_balance'
            : 'first_image_offer',
        automatic: true,
      });
    },
  });

  useEffect(() => {
    if (
      !userId ||
      !taskId ||
      status !== 'success' ||
      !pack.data?.autoOffer ||
      !pack.data.available ||
      !pack.data.remainingPurchases
    )
      return;
    if (displayPack) {
      claimedTask.current = taskId;
      return;
    }
    const show = () => {
      if (
        claimedTask.current === taskId ||
        document.visibilityState !== 'visible' ||
        document.querySelector('[role="dialog"][data-open]')
      )
        return;
      claimedTask.current = taskId;
      packClaim.mutate({ taskId, userId });
    };
    show();
    document.addEventListener('visibilitychange', show);
    return () => document.removeEventListener('visibilitychange', show);
  }, [userId, taskId, status, pack.data, displayPack]);

  const claim = useMutation({
    mutationFn: () =>
      apiPost<Impression>('/api/generation-feedback', {
        action: 'impression',
        taskId,
        modelId,
        pagePath: window.location.pathname,
        locale,
      }),
    onSuccess: (result) => {
      if (result.show) setOpen(true);
    },
  });

  const dismiss = useMutation({
    mutationFn: () =>
      apiPost('/api/generation-feedback', { action: 'dismiss', taskId }),
  });

  const submit = useMutation({
    mutationFn: () =>
      apiPost<SubmitResult>('/api/generation-feedback', {
        action: 'submit',
        taskId,
        usageScene: scene,
        feedbackOption: option,
        customText,
      }),
    onSuccess: (result) => {
      submittedRef.current = true;
      setOpen(false);
      toast.success(
        result.alreadyRewarded
          ? c.success(result.rewardCredits)
          : m['feedback_review.submitted']()
      );
      queryClient.invalidateQueries({ queryKey: ['user-credits'] });
      queryClient.invalidateQueries({ queryKey: ['credits'] });
    },
    onError: (error: Error) =>
      toast.error(
        error.message.startsWith('feedback_quality_')
          ? m['feedback_review.quality']()
          : error.message
      ),
  });

  useEffect(() => {
    if (
      !showRewards ||
      !taskId ||
      !eligibility.data?.eligible ||
      displayPack ||
      packClaim.isPending ||
      (firstImage && pack.isFetching)
    )
      return;
    if (attemptedTaskRef.current === taskId) return;
    let remaining = eligibility.data.delayMs;
    let startedAt = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const stop = () => {
      if (!timer) return;
      clearTimeout(timer);
      timer = undefined;
      remaining = Math.max(0, remaining - (Date.now() - startedAt));
    };
    const start = () => {
      if (document.visibilityState !== 'visible' || timer) return;
      startedAt = Date.now();
      timer = setTimeout(() => {
        timer = undefined;
        attemptedTaskRef.current = taskId;
        claim.mutate();
      }, remaining);
    };
    const onVisibility = () => {
      if (document.visibilityState === 'visible') start();
      else stop();
    };

    document.addEventListener('visibilitychange', onVisibility);
    start();
    return () => {
      stop();
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [
    showRewards,
    eligibility.data?.delayMs,
    eligibility.data?.eligible,
    taskId,
    displayPack,
    firstImage,
    pack.isFetching,
    packClaim.isPending,
  ]);

  useEffect(() => {
    submittedRef.current = false;
    setOpen(false);
    setScene('');
    setOption('');
    setCustomText('');
  }, [taskId]);

  const handleOpenChange = (nextOpen: boolean) => {
    setOpen(nextOpen);
    if (!nextOpen && !submittedRef.current && taskId && open) dismiss.mutate();
  };

  const rewardCredits = eligibility.data?.rewardCredits ?? 10;

  return (
    <>
      {session?.user &&
        status === 'success' &&
        eligibility.data?.firstSuccessfulImage && (
          <MiniPackPurchase placement="first_image" />
        )}
      <Dialog open={showRewards && open} onOpenChange={handleOpenChange}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <div className="mb-1 flex items-center gap-3">
              <span className="bg-primary/10 text-primary flex size-10 items-center justify-center rounded-2xl">
                <MessageCircleHeart className="size-5" />
              </span>
              <div className="flex-1">
                <DialogTitle className="text-lg">{c.title}</DialogTitle>
                <div className="mt-1 inline-flex items-center gap-1 rounded-full bg-amber-500/10 px-2 py-1 text-xs font-medium text-amber-700 dark:text-amber-300">
                  <Gift className="size-3.5" />
                  {rewardCredits} {m['feedback_review.after_review']()}
                </div>
              </div>
            </div>
            <DialogDescription>{c.description}</DialogDescription>
          </DialogHeader>

          <fieldset className="space-y-2">
            <legend className="mb-2 text-sm font-semibold">{c.scene}</legend>
            <div className="flex flex-wrap gap-2">
              {SCENES.map((value) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={scene === value}
                  onClick={() => setScene(value)}
                  className={cn(
                    'rounded-full border px-3 py-2 text-sm transition-colors',
                    scene === value
                      ? 'border-primary bg-primary text-primary-foreground'
                      : 'bg-background hover:bg-muted'
                  )}
                >
                  {c.scenes[value]}
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset className="space-y-2">
            <legend className="mb-2 text-sm font-semibold">{c.feedback}</legend>
            <div className="grid gap-2 sm:grid-cols-2">
              {OPTIONS.map((value) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={option === value}
                  onClick={() => setOption(value)}
                  className={cn(
                    'rounded-xl border px-3 py-2.5 text-left text-sm transition-colors',
                    option === value
                      ? 'border-primary bg-primary/10 text-primary'
                      : 'bg-background hover:bg-muted'
                  )}
                >
                  {c.options[value]}
                </button>
              ))}
            </div>
          </fieldset>

          <label className="space-y-2">
            <span className="text-sm font-semibold">
              {m['feedback_review.comment']()}
            </span>
            <Textarea
              value={customText}
              onChange={(event) => setCustomText(event.target.value)}
              placeholder={m['feedback_review.quality']()}
              maxLength={2000}
              rows={3}
            />
          </label>

          <DialogFooter>
            <Button
              type="button"
              variant="ghost"
              onClick={() => handleOpenChange(false)}
              disabled={submit.isPending}
            >
              {c.later}
            </Button>
            <Button
              type="button"
              disabled={
                !scene ||
                !option ||
                !!feedbackQuality(customText) ||
                submit.isPending
              }
              onClick={() => submit.mutate()}
            >
              {submit.isPending ? c.submitting : m['feedback_review.submit']()}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
