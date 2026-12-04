import { claimAnalyticsObservation } from '@/lib/analytics-observation';
import { classifyAnalyticsTraffic } from '@/lib/analytics-traffic';
import { apiPost } from '@/lib/api-client';

export type FunnelEvent =
  | 'free_tool_view'
  | 'free_tool_start'
  | 'free_tool_success'
  | 'free_tool_download'
  | 'free_tool_to_ai'
  | 'workflow_open'
  | 'workflow_exit'
  | 'workflow_error'
  | 'workflow_branch'
  | 'workflow_saved'
  | 'workflow_export'
  | 'workflow_export_failed'
  | 'cta_click'
  | 'prompt_copy'
  | 'prompt_apply'
  | 'model_status_ready'
  | 'quote_view'
  | 'landing_view'
  | 'generator_ready'
  | 'generation_failed'
  | 'generation_safety_blocked'
  | 'prompt_started'
  | 'generate_clicked'
  | 'generate_started'
  | 'generate_success'
  | 'generate_failed'
  | 'generate_canceled'
  | 'generation_outcome'
  | 'seasonal_template_selected'
  | 'anonymous_generation'
  | 'anonymous_generate_started'
  | 'anonymous_generate_success'
  | 'anonymous_generate_failed'
  | 'signup_modal_shown'
  | 'google_signup_clicked'
  | 'email_signup_clicked'
  | 'signup_success'
  | 'auth_completed'
  | 'login_success'
  | 'generator_auth_requested'
  | 'signup_after_generation'
  | 'second_generation'
  | 'image_edit_started'
  | 'image_edit_success'
  | 'credit_balance_low'
  | 'prompt_used'
  | 'recipe_prefilled'
  | 'recipe_prefill_failed'
  | 'evidence_opened'
  | 'showcase_item_viewed'
  | 'showcase_item_opened'
  | 'showcase_prompt_used'
  | 'carousel_edge_accelerated'
  | 'pricing_view'
  | 'pricing_viewed'
  | 'pricing_exposed'
  | 'retention_eligible'
  | 'retention_shown'
  | 'retention_action'
  | 'retention_dismissed'
  | 'mini_pack_exposed'
  | 'seedream_image_pack_exposed'
  | 'offer_group_selected'
  | 'offer_product_selected'
  | 'creation_nudge_shown'
  | 'creator_reward_opened'
  | 'creator_reward_auth_requested'
  | 'creator_reward_scene_selected'
  | 'creation_example_selected'
  | 'generator_focused'
  | 'generation_preflight_passed'
  | 'generation_paywall_shown'
  | 'recommended_product_selected'
  | 'generation_resumed'
  | 'checkout_started'
  | 'login_required'
  | 'checkout_page_view'
  | 'checkout_session_created'
  | 'checkout_session_failed'
  | 'stripe_form_loaded'
  | 'credit_pack_clicked'
  | 'subscription_clicked'
  | 'purchase_success'
  | 'image_download'
  | 'result_next_step'
  | 'lab_to_generator'
  | 'banner_click'
  | 'demo_interact'
  | 'example_load'
  | 'edit_this_result'
  | 'edit_round_n'
  | 'first_generation'
  | 'transparent_toggle'
  | 'transparent_download';

const PRIVATE_ANALYTICS_KEYS = new Set([
  'prompt',
  'imageurl',
  'image_url',
  'email',
  'ip',
  'ip_address',
  'authorization',
  'token',
  'transaction_id',
  'order_no',
  'task_id',
]);

export type Ga4PurchaseEvent = {
  event: 'purchase';
  params: {
    transaction_id: string;
    value: number;
    currency: string;
  };
};

export function buildGa4PurchaseEvent(input: {
  transactionId: string;
  amountMinor: number;
  currency: string;
}): Ga4PurchaseEvent | null {
  const transactionId = input.transactionId.trim();
  const currency = input.currency.trim().toUpperCase();
  if (!transactionId || !/^[A-Z]{3}$/.test(currency)) return null;
  if (!Number.isInteger(input.amountMinor) || input.amountMinor < 0)
    return null;
  return {
    event: 'purchase',
    params: {
      transaction_id: transactionId,
      value: input.amountMinor / 100,
      currency,
    },
  };
}

export function normalizeFunnelEvent(
  event: FunnelEvent,
  params: Record<string, string | number | boolean>
) {
  const normalizedEvent = event === 'pricing_viewed' ? 'pricing_view' : event;
  const safeParams = Object.fromEntries(
    Object.entries(params)
      .filter(([key]) => !PRIVATE_ANALYTICS_KEYS.has(key.toLowerCase()))
      .map(([key, value]) => [key === 'source' ? 'ui_source' : key, value])
  );
  return { event: normalizedEvent, params: safeParams };
}

/** Canonical task outcome. Legacy failure diagnostic events are not additive. */
export function trackGenerationOutcome(
  taskId: string,
  status: 'success' | 'failed' | 'canceled',
  params: Record<string, string | number | boolean> = {}
) {
  if (typeof window === 'undefined') return false;
  let storage: Storage | undefined;
  try {
    storage = window.localStorage;
  } catch {
    /* Optional storage. */
  }
  if (!claimAnalyticsObservation('generation', taskId, storage)) return false;
  trackFunnelEvent('generation_outcome', { ...params, status });
  trackFunnelEvent(
    status === 'success'
      ? 'generate_success'
      : status === 'canceled'
        ? 'generate_canceled'
        : 'generate_failed',
    { ...params, stage: 'task' }
  );
  return true;
}

export function trackFunnelEvent(
  event: FunnelEvent,
  params: Record<string, string | number | boolean> = {}
) {
  if (typeof window === 'undefined') return;
  if (
    (event === 'checkout_started' && !!params.source) ||
    event === 'credit_pack_clicked' ||
    event === 'subscription_clicked'
  ) {
    void apiPost('/api/conversion', {
      event: 'purchase_click',
      product: String(params.product_id || params.product || ''),
    }).catch(() => {});
  }
  const normalized = normalizeFunnelEvent(event, params);
  if (
    window.location.pathname.replace(/\/$/, '') ===
    '/ai-christmas-photo-generator'
  ) {
    normalized.params.page_key = 'christmas';
    try {
      const template = window.sessionStorage.getItem(
        'seedream:christmas-template'
      );
      if (template && /^[a-z-]{3,40}$/.test(template))
        normalized.params.template_id = template;
    } catch {
      /* Optional analytics context. */
    }
  }
  let traffic: 'internal' | undefined;
  try {
    traffic = classifyAnalyticsTraffic(
      window.location.pathname,
      window.location.search,
      window.sessionStorage
    );
  } catch {
    /* Optional analytics must not interrupt a product action. */
  }
  if (traffic) normalized.params.traffic_type = traffic;
  const analyticsWindow = window as typeof window & {
    gtag?: (...args: unknown[]) => void;
    plausible?: (...args: unknown[]) => void;
  };
  if (analyticsWindow.gtag) {
    analyticsWindow.gtag('event', normalized.event, normalized.params);
  } else {
    // Public analytics config is asynchronous. Preserve early interactions
    // until its validated loader initializes; cap memory and keep only safe data.
    const queuedWindow = analyticsWindow as typeof analyticsWindow & {
      pendingFunnelEvents?: ReturnType<typeof normalizeFunnelEvent>[];
    };
    queuedWindow.pendingFunnelEvents ??= [];
    if (queuedWindow.pendingFunnelEvents.length < 50)
      queuedWindow.pendingFunnelEvents.push(normalized);
  }
  analyticsWindow.plausible?.(normalized.event, {
    props: normalized.params,
  });
}
