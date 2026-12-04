export interface SupportDelivery {
  status: 'accepted' | 'failed' | 'unknown';
  providerId: string | null;
  errorCode: string | null;
}

/** Dedicated manual-mail path; existing automatic email behavior is untouched. */
export async function deliverSupportEmail(
  apiKey: string,
  message: {
    id: string;
    sender: string;
    recipient: string;
    subject: string;
    body: string;
  }
): Promise<SupportDelivery> {
  try {
    const senderAddress =
      message.sender.match(/<([^<>]+)>/)?.[1] || message.sender;
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'Idempotency-Key': `support-email-${message.id}`,
      },
      signal: AbortSignal.timeout(20000),
      body: JSON.stringify({
        from: message.sender,
        to: [message.recipient],
        subject: message.subject,
        text: message.body,
        reply_to: senderAddress,
      }),
    });
    const data = (await response.json().catch(() => null)) as {
      id?: unknown;
    } | null;
    if (response.ok && typeof data?.id === 'string' && data.id.length <= 191) {
      return { status: 'accepted', providerId: data.id, errorCode: null };
    }
    // Never store arbitrary provider payloads/headers: they can contain secrets.
    if (
      response.status >= 400 &&
      response.status < 500 &&
      response.status !== 408
    ) {
      return {
        status: 'failed',
        providerId: null,
        errorCode: `http_${response.status}`,
      };
    }
    return {
      status: 'unknown',
      providerId: null,
      errorCode: 'delivery_unconfirmed',
    };
  } catch {
    // A timeout does not prove the provider did not send. No automatic retry.
    return {
      status: 'unknown',
      providerId: null,
      errorCode: 'delivery_unconfirmed',
    };
  }
}
