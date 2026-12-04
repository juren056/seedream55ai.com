import { useCallback, useEffect, useRef, useState } from 'react';
import { Check, Gift, LoaderCircle, ShieldCheck } from 'lucide-react';

import { signIn, useSession } from '@/core/auth/client';
import { Link } from '@/core/i18n/navigation';
import {
  HOMEPAGE_PREVIEW_EXAMPLES,
  homepageExampleSelection,
  homepageImage,
} from '@/config/homepage-examples';
import { welcomeReward } from '@/config/product-facts';
import { trackFunnelEvent } from '@/lib/analytics-events';
import { rememberAuthIntent } from '@/lib/auth-analytics';
import { saveAuthDraftBeforeRedirect } from '@/lib/auth-draft-handoff';
import {
  buildAuthSwitchQuery,
  toAbsoluteAuthCallbackURL,
} from '@/lib/auth-navigation';
import { CREATION_NUDGE_STORAGE_KEY } from '@/lib/creation-nudge-policy';
import {
  CREATOR_REWARDS_AUTO_EVENT,
  CREATOR_REWARDS_OPEN_EVENT,
  prepareRewardScenario,
  rewardRequestEstimate,
} from '@/lib/creator-rewards';
import { SIGNUP_REQUEST_EVENT } from '@/lib/nov10-ui';
import { toast } from '@/lib/toast';
import { m } from '@/paraglide/messages.js';
import { localizeHref } from '@/paraglide/runtime.js';
import { usePublicConfig } from '@/hooks/use-public-config';
import { useRewardVisibility } from '@/hooks/use-reward-visibility';
import { AccountDailyReward } from '@/blocks/banana-account-menu';
import { GoogleIcon } from '@/components/google-icon';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog';

import '@/styles/creator-rewards.css';

const rewardScenes = HOMEPAGE_PREVIEW_EXAMPLES.filter((example) =>
  [
    'preview-photo-figurine-20261026',
    'preview-pet-explorer-20261026',
    'preview-photo-restoration-20261026',
  ].includes(example.id)
);

export function CreatorRewards() {
  const { data: session, isPending: sessionPending } = useSession();
  const showRewards = useRewardVisibility();
  const config = usePublicConfig();
  const reward = welcomeReward(config.data);
  const [open, setOpen] = useState(false);
  const [dailyOpen, setDailyOpen] = useState(false);
  const [sceneId, setSceneId] = useState<string>();
  const [pending, setPending] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const signedIn = hydrated && !!session?.user;
  useEffect(() => setHydrated(true), []);
  const authLock = useRef(false);
  const rewardSource = useRef('header_reward');
  const callbackRef = useRef<string | undefined>(undefined);
  const selected = rewardScenes.find((scene) => scene.id === sceneId);
  const displayed = selected || rewardScenes[0];
  const sceneLabels = [
    m['creator_rewards.figurine'](),
    m['creator_rewards.pet'](),
    m['creator_rewards.restore'](),
  ];
  const google = config.data?.google_auth_enabled === 'true';

  const openRewards = useCallback(
    (source = 'header_reward', callback?: string) => {
      if (!showRewards) return;
      rewardSource.current = source;
      callbackRef.current = callback;
      setSceneId(undefined);
      window.dispatchEvent(new Event(CREATOR_REWARDS_OPEN_EVENT));
      try {
        localStorage.setItem(CREATION_NUDGE_STORAGE_KEY, String(Date.now()));
      } catch {
        /* Automatic prompts are suppressed when storage fails. */
      }
      trackFunnelEvent('creator_reward_opened', {
        source,
        signed_in: !!session?.user,
      });
      if (session?.user) setDailyOpen(true);
      else setOpen(true);
    },
    [session?.user, showRewards]
  );

  useEffect(() => {
    const automaticallyOpen = (event: Event) => {
      if (
        !showRewards ||
        event.defaultPrevented ||
        sessionPending ||
        session?.user ||
        !config.isSuccess ||
        document.hidden ||
        document.querySelector('[role="dialog"]:not([data-closed])')
      )
        return;
      event.preventDefault();
      openRewards('homepage_auto');
    };
    const request = (event: Event) => {
      if (
        !showRewards ||
        event.defaultPrevented ||
        sessionPending ||
        session?.user ||
        !config.isSuccess ||
        document.hidden ||
        document.querySelector('[role="dialog"]:not([data-closed])')
      )
        return;
      const callback = (event as CustomEvent<{ callback?: string }>).detail
        ?.callback;
      if (
        !callback ||
        !callback.startsWith('/') ||
        callback.startsWith('//') ||
        new URL(callback, location.origin).origin !== location.origin
      )
        return;
      event.preventDefault();
      openRewards(
        callback.includes('/checkout?')
          ? 'pricing_checkout'
          : 'homepage_generator',
        callback
      );
    };
    const onGenerate = (event: MouseEvent) => {
      if (
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      )
        return;
      const anchor =
        event.target instanceof Element
          ? event.target.closest<HTMLAnchorElement>(
              '#tool-generator a.banana-generator__submit'
            )
          : null;
      if (!anchor) return;
      const destination = new URL(anchor.href, location.origin);
      if (
        destination.origin !== location.origin ||
        !/\/(?:sign-in)$/.test(destination.pathname)
      )
        return;
      const callback = destination.searchParams.get('callbackUrl');
      const accepted = !window.dispatchEvent(
        new CustomEvent(SIGNUP_REQUEST_EVENT, {
          cancelable: true,
          detail: { callback },
        })
      );
      if (accepted) {
        event.preventDefault();
        event.stopPropagation();
      }
    };
    window.addEventListener(CREATOR_REWARDS_AUTO_EVENT, automaticallyOpen);
    window.addEventListener(SIGNUP_REQUEST_EVENT, request);
    document.addEventListener('click', onGenerate, true);
    return () => {
      window.removeEventListener(CREATOR_REWARDS_AUTO_EVENT, automaticallyOpen);
      window.removeEventListener(SIGNUP_REQUEST_EVENT, request);
      document.removeEventListener('click', onGenerate, true);
    };
  }, [
    showRewards,
    sessionPending,
    session?.user,
    config.isSuccess,
    openRewards,
  ]);

  async function authenticate(method: 'google' | 'email') {
    if (authLock.current || sessionPending || !config.isSuccess) return;
    authLock.current = true;
    setPending(true);
    try {
      await saveAuthDraftBeforeRedirect();
      if (selected) prepareRewardScenario(homepageExampleSelection(selected));
      const target = callbackRef.current || localizeHref('/#tool-generator');
      trackFunnelEvent('creator_reward_auth_requested', {
        source: rewardSource.current,
        method,
        example: selected?.id || 'existing_draft',
      });
      if (method === 'google') {
        rememberAuthIntent('google');
        trackFunnelEvent('google_signup_clicked', {
          source: rewardSource.current,
        });
        const result = await signIn.social({
          provider: 'google',
          callbackURL: toAbsoluteAuthCallbackURL(
            target,
            window.location.origin
          ),
          errorCallbackURL: new URL(
            localizeHref('/sign-in') +
              buildAuthSwitchQuery(target) +
              '&authError=oauth',
            window.location.origin
          ).href,
        });
        if (result?.error) throw new Error('OAuth failed');
        // Navigation belongs to the auth SDK. Allow retry if it returned without redirecting.
        authLock.current = false;
        setPending(false);
      } else {
        window.location.assign(
          localizeHref('/sign-in') + buildAuthSwitchQuery(target)
        );
      }
    } catch {
      authLock.current = false;
      setPending(false);
      toast.error(m['creator_rewards.retry']());
    }
  }

  if (!showRewards) return null;

  return (
    <>
      <button
        type="button"
        data-content-update="creator-rewards-entry"
        className="banana-chrome-icon creator-rewards-trigger"
        aria-label={
          signedIn ? m['creator_rewards.daily']() : m['creator_rewards.entry']()
        }
        title={
          signedIn ? m['creator_rewards.daily']() : m['creator_rewards.entry']()
        }
        disabled={!hydrated}
        onClick={() => openRewards()}
      >
        <Gift size={19} aria-hidden="true" />
        <span className="sr-only">
          {signedIn
            ? m['creator_rewards.daily']()
            : m['creator_rewards.entry']()}
        </span>
      </button>
      <AccountDailyReward open={dailyOpen} onOpenChange={setDailyOpen} />
      <Dialog
        open={open && !session?.user}
        onOpenChange={(value) => {
          if (!pending) setOpen(value);
        }}
      >
        <DialogContent
          data-creator-rewards-dialog
          className="creator-rewards-dialog"
        >
          <div className="creator-rewards-visual">
            <img
              src={homepageImage(displayed.imageId)}
              alt={sceneLabels[rewardScenes.indexOf(displayed)]}
              width={1280}
              height={720}
            />
            <div
              className="creator-rewards-scenes"
              role="group"
              aria-label={m['creator_rewards.choose']()}
            >
              {rewardScenes.map((scene, index) => (
                <button
                  key={scene.id}
                  type="button"
                  disabled={pending}
                  aria-pressed={sceneId === scene.id}
                  onClick={() => {
                    setSceneId(scene.id);
                    trackFunnelEvent('creator_reward_scene_selected', {
                      source: rewardSource.current,
                      example: scene.id,
                    });
                  }}
                >
                  {sceneLabels[index]}
                </button>
              ))}
            </div>
          </div>
          <div className="creator-rewards-body">
            <Gift
              className="creator-rewards-emblem"
              size={26}
              aria-hidden="true"
            />
            <DialogTitle className="creator-rewards-title">
              {reward
                ? m['creator_rewards.title']({ credits: reward.amount })
                : m['creator_rewards.title_generic']()}
            </DialogTitle>
            <DialogDescription className="creator-rewards-description">
              {reward
                ? m['creator_rewards.description']({
                    signup: reward.amount,
                  })
                : m['creator_rewards.description_generic']()}
            </DialogDescription>
            {reward && (
              <p className="creator-rewards-validity">
                {reward.days > 0
                  ? m['creator_rewards.validity']({ days: reward.days })
                  : m['creator_rewards.no_expiry']()}
              </p>
            )}
            <ul className="creator-rewards-benefits">
              <li>
                <Check size={17} aria-hidden="true" />
                {m['creator_rewards.benefit_start']()}
              </li>
              <li>
                <Check size={17} aria-hidden="true" />
                {m['creator_rewards.benefit_daily']()}
              </li>
              <li>
                <Check size={17} aria-hidden="true" />
                {m['creator_rewards.benefit_save']()}
              </li>
            </ul>
            <p className="creator-rewards-selection" role="status">
              {selected
                ? m['creator_rewards.selected']({
                    scene: sceneLabels[rewardScenes.indexOf(selected)],
                  })
                : m['creator_rewards.keep_draft']()}
            </p>
            <Button
              className="creator-rewards-primary"
              disabled={pending || sessionPending || !config.isSuccess}
              onClick={() => void authenticate(google ? 'google' : 'email')}
            >
              {pending ? (
                <LoaderCircle className="animate-spin" aria-hidden="true" />
              ) : google ? (
                <GoogleIcon />
              ) : (
                <Gift size={18} aria-hidden="true" />
              )}
              {google
                ? m['creator_rewards.google']()
                : m['creator_rewards.login']()}
            </Button>
            {google &&
              (config.data?.email_auth_enabled !== 'false' ||
                config.data?.email_otp_sign_in_enabled === 'true') && (
                <button
                  type="button"
                  className="creator-rewards-email"
                  disabled={pending}
                  onClick={() => void authenticate('email')}
                >
                  {m['creator_rewards.email']()}
                </button>
              )}
            {config.isError && (
              <button
                type="button"
                className="creator-rewards-email"
                onClick={() => void config.refetch()}
              >
                {m['common.error.retry']()}
              </button>
            )}
            <p className="creator-rewards-note">
              <ShieldCheck size={14} aria-hidden="true" />
              {m['creator_rewards.no_card']()}
            </p>
            <p className="creator-rewards-terms">
              <Link href="/terms-of-service">
                {m['landing.footer.terms']()}
              </Link>
              <span>·</span>
              <Link href="/privacy-policy">
                {m['landing.footer.privacy']()}
              </Link>
            </p>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

export function CreatorRewardEstimate({
  cost,
  ready,
  signedIn,
}: {
  cost?: number;
  ready: boolean;
  signedIn: boolean;
}) {
  const showRewards = useRewardVisibility();
  const config = usePublicConfig();
  const reward = welcomeReward(config.data);
  const requests =
    ready && reward ? rewardRequestEstimate(reward.amount, cost) : null;
  if (signedIn || !reward || requests === null) return null;
  return (
    <p
      className="creator-reward-estimate"
      data-content-update="creator-reward-estimate"
    >
      {m['creator_rewards.estimate']({ credits: reward.amount, requests })}{' '}
      <span>{m['creator_rewards.estimate_note']()}</span>
    </p>
  );
}

export function CreatorResultOffer({
  cost,
  ready,
}: {
  cost?: number;
  ready: boolean;
}) {
  if (!ready || !cost) return null;
  return (
    <div className="creator-result-offer">
      <p>{m['creator_rewards.next_cost']({ credits: cost })}</p>
      <Link
        href="/pricing"
        onClick={() =>
          trackFunnelEvent('result_next_step', {
            source: 'result_offer',
            action: 'pricing',
          })
        }
      >
        {m['creator_rewards.plans']()}
      </Link>
    </div>
  );
}
