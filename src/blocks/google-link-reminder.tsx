import { useEffect, useState } from 'react';
import { useLocation } from '@tanstack/react-router';
import { ArrowRight, Gift, Loader2, ShieldCheck } from 'lucide-react';

import { authClient, useSession } from '@/core/auth/client';
import { saveAuthDraftBeforeRedirect } from '@/lib/auth-draft-handoff';
import { toAbsoluteAuthCallbackURL } from '@/lib/auth-navigation';
import {
  clearGoogleLinkLogin,
  GOOGLE_LINK_LOGIN_EVENT,
  hasGoogleLinkLogin,
} from '@/lib/google-link-reminder';
import { m } from '@/paraglide/messages.js';
import { localizeHref } from '@/paraglide/runtime.js';
import { useGoogleLinkReminder } from '@/hooks/use-google-link-reminder';
import { GoogleIcon } from '@/components/google-icon';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

import '@/styles/google-link-reminder.css';

function GoogleLinkAction() {
  const { data: session } = useSession();
  const reminder = useGoogleLinkReminder();
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);
  async function connect() {
    if (pending || !session?.user || !reminder.pendingLink) return;
    setPending(true);
    setFailed(false);
    try {
      await saveAuthDraftBeforeRedirect();
      const callback =
        '/settings/profile?' +
        new URLSearchParams({
          connect: 'google',
          returnTo: '/settings/notifications',
        });
      const result = await authClient.linkSocial({
        provider: 'google',
        callbackURL: toAbsoluteAuthCallbackURL(
          localizeHref(callback),
          window.location.origin
        ),
        errorCallbackURL: toAbsoluteAuthCallbackURL(
          localizeHref(callback + '&authError=oauth'),
          window.location.origin
        ),
      });
      if (result.error) throw new Error('Unable to link');
      if (!result.data?.url) {
        await reminder.refetch();
        setPending(false);
      }
    } catch {
      setFailed(true);
      setPending(false);
    }
  }
  return (
    <div className="space-y-3">
      <Button
        className="google-link-action min-h-11 w-full"
        disabled={pending || !reminder.pendingLink}
        onClick={() => void connect()}
        data-google-link-action
      >
        {pending ? (
          <Loader2 className="size-4 animate-spin motion-reduce:animate-none" />
        ) : (
          <GoogleIcon />
        )}
        {pending
          ? m['settings.profile.google_pending']()
          : m['settings.profile.google_connect']()}
        {!pending && <ArrowRight className="size-4" aria-hidden="true" />}
      </Button>
      {failed && (
        <p role="alert" className="text-destructive text-sm">
          {m['settings.profile.google_link_failed']()}
        </p>
      )}
    </div>
  );
}
function GoogleLinkDescription() {
  const { data: session } = useSession();
  const reminder = useGoogleLinkReminder();
  const reward = reminder.data?.welcomeReward;
  return (
    <div className="google-link-description">
      {reward?.status === 'available' && (
        <div className="google-link-reward" data-google-welcome-reward>
          <Gift size={24} aria-hidden="true" />
          <div>
            <strong>
              {m['google_link_notice.reward_title']({
                credits: reward.credits,
              })}
            </strong>
            <p>
              {m['google_link_notice.reward_terms']({
                signup: reward.signupCredits ?? 0,
                google: reward.credits,
              })}
            </p>
            {reward.validDays && (
              <p>
                {m['google_link_notice.reward_validity']({
                  days: reward.validDays,
                })}
              </p>
            )}
          </div>
        </div>
      )}
      {reward?.status === 'claimed' && (
        <p className="google-link-reward-claimed" data-google-welcome-claimed>
          {m['google_link_notice.reward_claimed']()}
        </p>
      )}
      <p>{m['google_link_notice.body']()}</p>
      <p className="google-link-email">
        {m['google_link_notice.same_email']({
          email: session?.user.email || '',
        })}
      </p>
      <p className="text-muted-foreground text-xs">
        {m['google_link_notice.persistent']()}
      </p>
    </div>
  );
}
export function GoogleLinkReminderCard() {
  const reminder = useGoogleLinkReminder();
  if (!reminder.pendingLink) return null;
  return (
    <article className="google-link-card" data-google-link-reminder>
      <div className="google-link-card-heading">
        <span className="google-link-brand">
          <GoogleIcon />
        </span>
        <div className="min-w-0">
          <h2 className="text-lg font-semibold">
            {m['google_link_notice.title']()}
          </h2>
          <p className="google-link-status">
            <ShieldCheck size={13} aria-hidden="true" />
            {m['google_link_notice.pending']()}
          </p>
        </div>
      </div>
      <div className="google-link-card-body">
        <GoogleLinkDescription />
      </div>
      <div className="google-link-card-action">
        <GoogleLinkAction />
      </div>
    </article>
  );
}
export function GoogleLinkLoginPrompt() {
  const { data: session } = useSession();
  const userId = session?.user.id;
  const pathname = useLocation({ select: (location) => location.pathname });
  const reminder = useGoogleLinkReminder();
  const [openFor, setOpenFor] = useState<string | null>(null);
  useEffect(() => {
    if (
      !userId ||
      !reminder.isSuccess ||
      /\/(sign-in|sign-up|verify-email)(\/|$)/.test(pathname)
    )
      return;
    if (!reminder.pendingLink) {
      clearGoogleLinkLogin(userId);
      return;
    }
    let timer: ReturnType<typeof setTimeout> | undefined;
    const attempt = () => {
      clearTimeout(timer);
      if (!hasGoogleLinkLogin(userId)) return;
      if (
        document.hidden ||
        document.querySelector('[role="dialog"]:not([data-closed])')
      ) {
        timer = setTimeout(attempt, 800);
        return;
      }
      clearGoogleLinkLogin(userId);
      setOpenFor(userId);
    };
    attempt();
    window.addEventListener(GOOGLE_LINK_LOGIN_EVENT, attempt);
    document.addEventListener('visibilitychange', attempt);
    return () => {
      clearTimeout(timer);
      window.removeEventListener(GOOGLE_LINK_LOGIN_EVENT, attempt);
      document.removeEventListener('visibilitychange', attempt);
    };
  }, [userId, pathname, reminder.isSuccess, reminder.pendingLink]);
  return (
    <Dialog
      open={!!userId && openFor === userId && reminder.pendingLink}
      onOpenChange={(value) => {
        if (!value) setOpenFor(null);
      }}
    >
      <DialogContent
        className="google-link-dialog max-h-[90dvh] overflow-y-auto sm:max-w-md"
        data-google-link-prompt
      >
        <DialogHeader>
          <span className="google-link-brand mb-2">
            <GoogleIcon />
          </span>
          <DialogTitle className="text-xl">
            {m['google_link_notice.title']()}
          </DialogTitle>
          <DialogDescription>
            {m['google_link_notice.intro']()}
          </DialogDescription>
        </DialogHeader>
        <GoogleLinkDescription />
        <div className="mt-2 flex flex-col gap-2">
          <GoogleLinkAction />
          <Button
            variant="ghost"
            className="min-h-11"
            onClick={() => setOpenFor(null)}
          >
            {m['google_link_notice.skip']()}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
