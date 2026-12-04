import { useEffect, useMemo, useRef, useState } from 'react';
import { useForm } from '@tanstack/react-form';
import { createFileRoute } from '@tanstack/react-router';
import {
  ArrowLeft,
  ChevronDown,
  Github,
  KeyRound,
  Loader2,
  Mail,
} from 'lucide-react';
import { z } from 'zod';

import { authClient, signIn, useSession } from '@/core/auth/client';
import { Link, useRouter } from '@/core/i18n/navigation';
import { envConfigs } from '@/config';
import { trackFunnelEvent } from '@/lib/analytics-events';
import { rememberAuthIntent } from '@/lib/auth-analytics';
import { formatAuthError } from '@/lib/auth-error';
import {
  buildAuthSwitchQuery,
  googleLinkRecoveryDestination,
  googleRecoveryTarget,
  resolvePostAuthDestination,
  toAbsoluteAuthCallbackURL,
  validateAuthSearch,
} from '@/lib/auth-navigation';
import { localizeNotice } from '@/lib/localized-notice';
import { m } from '@/paraglide/messages.js';
import { getLocale, localizeHref } from '@/paraglide/runtime.js';
import { usePublicConfig } from '@/hooks/use-public-config';
import { AuthMarketingShell } from '@/blocks/auth-marketing-shell';
import { AuthConfigFeedback } from '@/components/auth-config-feedback';
import { AuthPasswordInput } from '@/components/auth-password-field';
import { TextField } from '@/components/form-field';
import { GoogleIcon } from '@/components/google-icon';
import { Button } from '@/components/ui/button';
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
  FieldSeparator,
} from '@/components/ui/field';
import { Input } from '@/components/ui/input';

const RESEND_COOLDOWN_SECONDS = 60;

function SignInPage() {
  const router = useRouter();
  const { data: session, isPending: sessionPending } = useSession();
  const navigatingRef = useRef(false);
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(true);
  const [otpStage, setOtpStage] = useState<'email' | 'code'>('email');
  const [otpEmail, setOtpEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [otpPending, setOtpPending] = useState(false);
  const [socialPending, setSocialPending] = useState<
    'google' | 'github' | null
  >(null);
  const [cooldown, setCooldown] = useState(0);

  const search = Route.useSearch();
  const afterLoginUrl = resolvePostAuthDestination(search);
  const recoveryTarget = googleRecoveryTarget(afterLoginUrl, search.error);
  const [linkFailed, setLinkFailed] = useState(false);
  const switchQuery = buildAuthSwitchQuery(afterLoginUrl);
  const signInSchema = z.object({
    email: z
      .string()
      .trim()
      .min(1, m['common.sign.validation_email_required']())
      .email(m['common.sign.validation_email_invalid']()),
    password: z
      .string()
      .min(1, m['common.sign.validation_password_required']()),
  });
  const emailSchema = z
    .string()
    .trim()
    .min(1, m['common.sign.validation_email_required']())
    .email(m['common.sign.validation_email_invalid']());

  useEffect(() => {
    if (sessionPending || navigatingRef.current) return;
    if (session?.user) {
      navigatingRef.current = true;
      if (recoveryTarget) {
        void connectGoogle();
      } else window.location.assign(localizeHref(afterLoginUrl));
    }
  }, [afterLoginUrl, sessionPending, session?.user]);

  useEffect(() => {
    if (search.authError === 'oauth') {
      setError(
        search.error === 'account_not_linked'
          ? m['common.sign.oauth_account_not_linked']()
          : m['common.sign.oauth_failed']()
      );
    }
  }, [search.authError, search.error]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setTimeout(
      () => setCooldown((value) => value - 1),
      1000
    );
    return () => window.clearTimeout(timer);
  }, [cooldown]);

  const configQuery = usePublicConfig();
  // The root also requests public config. Its cache can resolve before this
  // lazy route hydrates, so keep the first client render identical to SSR.
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => setHydrated(true), []);
  const configs = hydrated ? (configQuery.data ?? {}) : {};
  const configsLoaded = hydrated && configQuery.isSuccess;
  const emailEnabled = configs.email_auth_enabled !== 'false';
  const emailOtpEnabled = configs.email_otp_sign_in_enabled === 'true';
  const googleEnabled = configs.google_auth_enabled === 'true';
  const githubEnabled = configs.github_auth_enabled === 'true';
  const passwordResetEnabled = configs.password_reset_enabled === 'true';
  const hasSocial = googleEnabled || githubEnabled;
  const hasAnyMethod = emailEnabled || emailOtpEnabled || hasSocial;
  const starterCredits =
    configs.initial_credits_enabled === 'true'
      ? Math.max(
          0,
          Number.parseInt(configs.initial_credits_amount || '0', 10) || 0
        )
      : 0;

  useEffect(() => {
    if (configsLoaded && !emailOtpEnabled) setShowPassword(true);
  }, [configsLoaded, emailOtpEnabled]);

  const oauthErrorCallback = useMemo(() => {
    const params = new URLSearchParams({
      authError: 'oauth',
      callbackUrl: afterLoginUrl,
    });
    return `/sign-in?${params.toString()}`;
  }, [afterLoginUrl]);

  async function connectGoogle() {
    navigatingRef.current = true;
    setLinkFailed(false);
    setSocialPending('google');
    try {
      const result = await authClient.linkSocial({
        provider: 'google',
        callbackURL: toAbsoluteAuthCallbackURL(
          localizeHref(recoveryTarget || afterLoginUrl),
          window.location.origin
        ),
        errorCallbackURL: toAbsoluteAuthCallbackURL(
          localizeHref(
            googleLinkRecoveryDestination(recoveryTarget || afterLoginUrl)
          ),
          window.location.origin
        ),
      });
      if (result.error || !result.data?.url)
        throw new Error('Link did not redirect');
    } catch {
      setLinkFailed(true);
      setError(m['settings.profile.google_link_failed']());
      setSocialPending(null);
    }
  }

  function finishSignIn() {
    navigatingRef.current = true;
    if (recoveryTarget) {
      void connectGoogle();
    } else window.location.assign(localizeHref(afterLoginUrl));
  }

  async function sendSignInCode() {
    trackFunnelEvent('email_signup_clicked', { source: 'auth_page' });
    setError('');
    const parsed = emailSchema.safeParse(otpEmail);
    if (!parsed.success) {
      setError(
        parsed.error.issues[0]?.message ||
          m['common.sign.error_sign_in_failed']()
      );
      return;
    }

    const email = parsed.data.toLowerCase();
    setOtpPending(true);
    try {
      const result = await authClient.emailOtp.sendVerificationOtp({
        email,
        type: 'sign-in',
      });
      if (result.error) {
        setError(
          formatAuthError(
            result.error,
            m['common.sign.email_code_send_failed']()
          )
        );
        return;
      }
      setOtpEmail(email);
      setOtp('');
      setOtpStage('code');
      setCooldown(RESEND_COOLDOWN_SECONDS);
    } catch (err: unknown) {
      setError(formatAuthError(err, m['common.sign.email_code_send_failed']()));
    } finally {
      setOtpPending(false);
    }
  }

  async function verifySignInCode() {
    setError('');
    if (!/^\d{6}$/.test(otp)) {
      setError(m['common.sign.verify_email_code_invalid']());
      return;
    }

    setOtpPending(true);
    try {
      const defaultName = otpEmail.split('@')[0]?.slice(0, 64) || 'User';
      rememberAuthIntent('email_otp');
      const result = await authClient.signIn.emailOtp({
        email: otpEmail,
        otp,
        name: defaultName,
      });
      if (result.error) {
        setError(
          formatAuthError(result.error, m['common.sign.email_code_invalid']())
        );
        return;
      }
      finishSignIn();
    } catch (err: unknown) {
      setError(formatAuthError(err, m['common.sign.email_code_invalid']()));
    } finally {
      setOtpPending(false);
    }
  }

  const form = useForm({
    defaultValues: { email: '', password: '' },
    validators: { onSubmit: signInSchema },
    onSubmit: async ({ value }) => {
      setError('');
      try {
        rememberAuthIntent('email');
        const result: any = await signIn.email({
          email: value.email.trim().toLowerCase(),
          password: value.password,
        });
        if (result.error) {
          const status = result.error.status;
          const code = result.error.code;
          const msg = result.error.message || '';
          if (
            code === 'EMAIL_NOT_VERIFIED' ||
            (status === 403 && /not verified/i.test(msg))
          ) {
            let verificationSent = false;
            try {
              const sendResult = await authClient.emailOtp.sendVerificationOtp({
                email: value.email.trim().toLowerCase(),
                type: 'email-verification',
              });
              verificationSent = !sendResult.error;
            } catch {
              verificationSent = false;
            }

            const verifyParams = new URLSearchParams({
              email: value.email.trim().toLowerCase(),
              callbackUrl: afterLoginUrl,
              [verificationSent ? 'sent' : 'sendFailed']: '1',
            });
            router.push(`/verify-email?${verifyParams.toString()}`);
            return;
          }
          setError(
            formatAuthError(
              result.error,
              m['common.sign.error_sign_in_failed']()
            )
          );
        } else {
          finishSignIn();
        }
      } catch (err: unknown) {
        if (import.meta.env.DEV) {
          console.error(
            'Sign-in request failed',
            err instanceof Error ? err.message : 'Unknown error'
          );
        }
        setError(formatAuthError(err, m['common.sign.error_sign_in_failed']()));
      }
    },
  });

  async function handleSocial(provider: 'google' | 'github') {
    if (socialPending) return;
    setError('');
    setSocialPending(provider);
    rememberAuthIntent(provider);
    if (provider === 'google') {
      trackFunnelEvent('google_signup_clicked', { source: 'auth_page' });
    }
    try {
      // Better Auth 1.6 rejects relative callback URLs that contain a hash.
      // Use a validated same-origin absolute URL so destinations such as
      // /#generator survive the OAuth round trip.
      const callbackURL = toAbsoluteAuthCallbackURL(
        afterLoginUrl,
        window.location.origin
      );
      const result = await signIn.social({
        provider,
        callbackURL,
        // This relative URL contains no literal fragment; the nested callback
        // value is query-encoded, so Better Auth accepts it safely.
        errorCallbackURL: oauthErrorCallback,
      });
      if (result?.error) {
        setError(m['common.sign.oauth_failed']());
        setSocialPending(null);
      }
    } catch {
      setError(m['common.sign.oauth_failed']());
      setSocialPending(null);
    }
  }

  return (
    <AuthMarketingShell starterCredits={starterCredits} mode="sign-in">
      <section className="auth-login w-full" aria-labelledby="sign-in-title">
        <div className="auth-form-heading">
          <h1 id="sign-in-title">{m['common.sign.sign_in_title']()}</h1>
          <p>
            {recoveryTarget
              ? m['common.sign.google_password_recovery']()
              : m['common.sign.sign_in_description']()}
          </p>
          {linkFailed && (
            <Button type="button" onClick={() => void connectGoogle()}>
              {m['settings.profile.google_connect']()}
            </Button>
          )}
        </div>
        <div>
          {!configsLoaded ? (
            <AuthConfigFeedback
              failed={hydrated && configQuery.isError}
              pending={configQuery.isFetching}
              message={m['common.error.message']()}
              retryLabel={m['common.error.retry']()}
              loadingLabel={m['settings.profile.loading']()}
              onRetry={() => void configQuery.refetch()}
            />
          ) : !hasAnyMethod ? (
            <div className="rounded-lg border border-dashed p-6 text-center">
              <p className="text-sm font-medium">
                {m['common.sign.no_methods_title']()}
              </p>
              <p className="text-muted-foreground mt-1 text-sm">
                {m['common.sign.no_methods_description']()}
              </p>
            </div>
          ) : otpStage === 'code' ? (
            <div className="space-y-4">
              {error && (
                <div
                  role="alert"
                  className="bg-destructive/10 text-destructive rounded-lg p-3 text-sm"
                >
                  {localizeNotice(error, undefined, 'error')}
                  {search.authError === 'oauth' &&
                    search.error === 'account_not_linked' &&
                    googleEnabled && (
                      <Link
                        className="mt-3 block font-medium underline underline-offset-4"
                        href={`/sign-in${buildAuthSwitchQuery(googleLinkRecoveryDestination(afterLoginUrl))}`}
                      >
                        {m['common.sign.oauth_recover_google']()}
                      </Link>
                    )}
                </div>
              )}
              <div className="space-y-1 text-center">
                <p className="font-medium">
                  {m['common.sign.email_code_title']()}
                </p>
                <p className="text-muted-foreground text-sm">
                  {m['common.sign.email_code_description']({
                    email: otpEmail,
                  })}
                </p>
              </div>
              <Input
                value={otp}
                onChange={(event) =>
                  setOtp(event.target.value.replace(/\D/g, '').slice(0, 6))
                }
                onKeyDown={(event) => {
                  if (event.key === 'Enter' && otp.length === 6) {
                    void verifySignInCode();
                  }
                }}
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                autoFocus
                aria-label={m['common.sign.verify_email_code_label']()}
                placeholder="000000"
                className="h-14 text-center font-mono text-2xl tracking-[0.45em]"
              />
              <Button
                className="w-full"
                disabled={otpPending || otp.length !== 6}
                onClick={verifySignInCode}
              >
                {otpPending ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <>
                    <KeyRound className="size-4" />
                    {m['common.sign.sign_in_with_code']()}
                  </>
                )}
              </Button>
              <Button
                type="button"
                variant="outline"
                data-auth-variant="outline"
                className="w-full"
                disabled={otpPending || cooldown > 0}
                onClick={sendSignInCode}
              >
                {cooldown > 0
                  ? m['common.sign.resend_code_countdown']({
                      seconds: cooldown,
                    })
                  : m['common.sign.resend_code']()}
              </Button>
              <Button
                type="button"
                variant="ghost"
                data-auth-variant="ghost"
                className="w-full"
                onClick={() => {
                  setError('');
                  setOtp('');
                  setOtpStage('email');
                }}
              >
                <ArrowLeft className="size-4" />
                {m['common.sign.use_different_email']()}
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              {error && (
                <div
                  role="alert"
                  className="bg-destructive/10 text-destructive rounded-lg p-3 text-sm"
                >
                  {localizeNotice(error, undefined, 'error')}
                  {search.authError === 'oauth' &&
                    search.error === 'account_not_linked' &&
                    googleEnabled && (
                      <Link
                        className="mt-3 block font-medium underline underline-offset-4"
                        href={`/sign-in${buildAuthSwitchQuery(googleLinkRecoveryDestination(afterLoginUrl))}`}
                      >
                        {m['common.sign.oauth_recover_google']()}
                      </Link>
                    )}
                </div>
              )}

              {hasSocial && (
                <div className="space-y-2">
                  {googleEnabled && (
                    <Button
                      variant="outline"
                      data-auth-variant="outline"
                      type="button"
                      className="h-11 w-full bg-transparent"
                      disabled={socialPending !== null}
                      onClick={() => handleSocial('google')}
                    >
                      {socialPending === 'google' ? (
                        <Loader2 className="size-4 animate-spin" />
                      ) : (
                        <GoogleIcon />
                      )}
                      {m['common.sign.google_sign_in']()}
                    </Button>
                  )}
                  {githubEnabled && (
                    <Button
                      variant="outline"
                      data-auth-variant="outline"
                      type="button"
                      className="h-11 w-full bg-transparent"
                      disabled={socialPending !== null}
                      onClick={() => handleSocial('github')}
                    >
                      {socialPending === 'github' ? (
                        <Loader2 className="size-4 animate-spin" />
                      ) : (
                        <Github className="size-4" />
                      )}
                      {m['common.sign.github_sign_in']()}
                    </Button>
                  )}
                </div>
              )}

              {emailOtpEnabled && hasSocial && (
                <FieldSeparator className="auth-login-divider">
                  {m['common.sign.or']()}
                </FieldSeparator>
              )}

              {emailEnabled && emailOtpEnabled && (
                <div
                  className="auth-login-methods"
                  role="group"
                  aria-label={m['settings.profile.login_methods']()}
                >
                  <button
                    type="button"
                    aria-pressed={showPassword}
                    onClick={() => setShowPassword(true)}
                  >
                    {m['common.sign.password_tab']()}
                  </button>
                  <button
                    type="button"
                    aria-pressed={!showPassword}
                    onClick={() => setShowPassword(false)}
                  >
                    {m['common.sign.code_sign_in']()}
                  </button>
                </div>
              )}
              {emailOtpEnabled && !showPassword && (
                <div className="space-y-3">
                  <label htmlFor="auth-otp-email" className="auth-email-label">
                    {m['common.sign.email_title']()}
                  </label>
                  <Input
                    id="auth-otp-email"
                    type="email"
                    value={otpEmail}
                    onChange={(event) => setOtpEmail(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter') void sendSignInCode();
                    }}
                    autoComplete="email"
                    placeholder={m['common.sign.email_placeholder']()}
                    aria-label={m['common.sign.email_title']()}
                    className="h-11"
                  />
                  <Button
                    type="button"
                    className="bg-foreground text-background hover:bg-foreground/90 h-11 w-full"
                    disabled={otpPending}
                    onClick={sendSignInCode}
                  >
                    {otpPending ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : (
                      <>
                        <Mail className="size-4" />
                        {m['common.sign.continue_with_email']()}
                      </>
                    )}
                  </Button>
                  <p className="text-muted-foreground text-center text-xs">
                    {m['common.sign.email_code_tip']()}
                  </p>
                </div>
              )}

              {emailEnabled && showPassword && (
                <>
                  {!emailOtpEnabled && hasSocial && (
                    <FieldSeparator
                      className={getLocale() === 'ja' ? 'my-2' : undefined}
                    >
                      {m['common.sign.password_sign_in']()}
                    </FieldSeparator>
                  )}
                  <form
                    noValidate
                    onSubmit={(event) => {
                      event.preventDefault();
                      const validation = signInSchema.safeParse(
                        form.state.values
                      );
                      if (!validation.success) {
                        setError(
                          validation.error.issues[0]?.message ||
                            m['common.sign.error_sign_in_failed']()
                        );
                        return;
                      }
                      form.handleSubmit();
                    }}
                  >
                    <FieldGroup>
                      <form.Field name="email">
                        {(field) => (
                          <TextField
                            field={field}
                            label={m['common.sign.email_title']()}
                            type="email"
                            required
                            autoComplete="email"
                            placeholder={m['common.sign.email_placeholder']()}
                          />
                        )}
                      </form.Field>
                      <form.Field name="password">
                        {(field) => (
                          <Field>
                            <div className="flex items-center justify-between">
                              <FieldLabel htmlFor={field.name}>
                                {m['common.sign.password_title']()}
                              </FieldLabel>
                              {passwordResetEnabled && (
                                <Link
                                  href="/forgot-password"
                                  className="text-muted-foreground hover:text-foreground text-sm underline underline-offset-4"
                                >
                                  {m['common.sign.forgot_password']()}
                                </Link>
                              )}
                            </div>
                            <AuthPasswordInput
                              showLabel={m[
                                'common.sign.gallery_show_password'
                              ]()}
                              hideLabel={m[
                                'common.sign.gallery_hide_password'
                              ]()}
                              id={field.name}
                              name={field.name}
                              value={field.state.value}
                              onChange={(event) =>
                                field.handleChange(event.target.value)
                              }
                              onBlur={field.handleBlur}
                              required
                              autoComplete="current-password"
                              placeholder={m[
                                'common.sign.password_placeholder'
                              ]()}
                            />
                          </Field>
                        )}
                      </form.Field>
                      <form.Subscribe selector={(state) => state.isSubmitting}>
                        {(isSubmitting) => (
                          <Button
                            type="submit"
                            disabled={isSubmitting || socialPending !== null}
                          >
                            {isSubmitting ? (
                              <Loader2 className="size-4 animate-spin" />
                            ) : (
                              m['common.sign.sign_in_title']()
                            )}
                          </Button>
                        )}
                      </form.Subscribe>
                    </FieldGroup>
                  </form>
                </>
              )}

              {emailEnabled && (
                <FieldDescription className="text-center">
                  {m['common.sign.no_account']()}{' '}
                  <Link
                    href={`/sign-up${switchQuery}`}
                    className="underline underline-offset-4"
                  >
                    {m['common.sign.sign_up_title']()}
                  </Link>
                </FieldDescription>
              )}
            </div>
          )}
        </div>
      </section>
    </AuthMarketingShell>
  );
}

export const Route = createFileRoute('/(auth)/sign-in')({
  validateSearch: validateAuthSearch,
  component: SignInPage,
});
