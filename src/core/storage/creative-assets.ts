import { and, eq, isNull } from 'drizzle-orm';

import { db } from '@/core/db';
import { getImageBucket } from '@/core/storage/r2-binding';
import { envConfigs } from '@/config';
import { post } from '@/config/db/schema';
import { imageDimensions } from '@/lib/image-dimensions';
import { verifyPngAlpha } from '@/lib/png-alpha-verification';

const TYPE = 'private_creative_asset';
const idPattern = /^asset_[a-f0-9]{40}$/;
const encoder = new TextEncoder();
type AssetRecord = {
  version: 1;
  taskId: string;
  index: number;
  model: string;
  key: string;
  mime?: string;
  bytes?: number;
  width?: number;
  height?: number;
  sha256?: string;
  leaseUntil?: number;
};
function validAssetKey(id: string, key: string) {
  return (
    key === `private-workflows/${id}` ||
    new RegExp(`^private-workflows/${id}/[a-f0-9-]{36}$`).test(key)
  );
}
async function sha256(bytes: Uint8Array) {
  return Array.from(
    new Uint8Array(await crypto.subtle.digest('SHA-256', new Uint8Array(bytes)))
  )
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
}
export function creativeAssetUrl(id: string) {
  if (!idPattern.test(id)) throw new Error('Invalid asset');
  return new URL(`/api/studio/assets/${id}`, envConfigs.app_url).href;
}
export function creativeAssetId(url: string) {
  try {
    const value = new URL(url);
    return value.origin === new URL(envConfigs.app_url).origin &&
      /^\/api\/studio\/assets\/asset_[a-f0-9]{40}$/.test(value.pathname)
      ? value.pathname.split('/').at(-1)!
      : undefined;
  } catch {
    return undefined;
  }
}
async function assetRow(id: string, userId?: string) {
  if (!idPattern.test(id)) return undefined;
  const [row] = await db()
    .select()
    .from(post)
    .where(
      and(
        eq(post.id, id),
        eq(post.type, TYPE),
        ...(userId ? [eq(post.userId, userId)] : []),
        isNull(post.deletedAt)
      )
    )
    .limit(1);
  return row;
}

/** Durable per-file journal precedes object writes. Retrying never invokes a model. */
export async function persistCreativeAsset(input: {
  userId: string;
  taskId: string;
  index: number;
  model: string;
  load: () => Promise<Uint8Array>;
}) {
  if (!Number.isInteger(input.index) || input.index < 0 || input.index >= 100)
    throw new Error('Invalid asset index');
  const bucket = getImageBucket();
  if (!bucket) throw new Error('STORAGE_FAILED: private bucket unavailable');
  const id = `asset_${(await sha256(encoder.encode(JSON.stringify([input.userId, input.taskId, input.index])))).slice(0, 40)}`;
  const key = `private-workflows/${id}/${crypto.randomUUID()}`;
  const initial: AssetRecord = {
    version: 1,
    taskId: input.taskId,
    index: input.index,
    model: input.model,
    key,
  };
  await db()
    .insert(post)
    .values({
      id,
      userId: input.userId,
      slug: id,
      type: TYPE,
      title: 'Private generated asset',
      status: 'pending',
      content: JSON.stringify(initial),
    })
    .onConflictDoNothing();
  const row = await assetRow(id, input.userId);
  if (!row || row.status === 'deleting')
    throw new Error('STORAGE_FAILED: asset unavailable');
  if (row.status === 'ready') {
    const stored = JSON.parse(row.content || '{}') as AssetRecord;
    const existing = validAssetKey(id, stored.key)
      ? await bucket.get(stored.key)
      : null;
    if (existing) {
      await existing.body.cancel().catch(() => undefined);
      return {
        id,
        url: creativeAssetUrl(id),
        ...(JSON.parse(row.content || '{}') as AssetRecord),
      };
    }
  }
  const previous = JSON.parse(row.content || '{}') as AssetRecord;
  if (row.status === 'persisting' && (previous.leaseUntil || 0) > Date.now())
    throw new Error('STORAGE_FAILED: persistence in progress');
  const claim = JSON.stringify({
    ...initial,
    leaseUntil: Date.now() + 5 * 60_000,
  });
  const [claimed] = await db()
    .update(post)
    .set({ status: 'persisting', content: claim })
    .where(
      and(
        eq(post.id, id),
        eq(post.userId, input.userId),
        eq(post.status, row.status),
        eq(post.content, row.content || '')
      )
    )
    .returning({ id: post.id });
  if (!claimed) throw new Error('STORAGE_FAILED: persistence in progress');
  try {
    const bytes = await input.load();
    if (!bytes.length || bytes.length > 30 * 1024 * 1024)
      throw new Error('OUTPUT_INVALID: image exceeds storage budget');
    const dimensions = imageDimensions(bytes);
    const mime =
      bytes[0] === 137 && bytes[1] === 80
        ? 'image/png'
        : bytes[0] === 255 && bytes[1] === 216
          ? 'image/jpeg'
          : bytes[0] === 82 && bytes[1] === 73
            ? 'image/webp'
            : undefined;
    if (
      !mime ||
      !dimensions ||
      dimensions.width * dimensions.height > 36_000_000
    )
      throw new Error('OUTPUT_INVALID: invalid stored image');
    if (mime === 'image/png') {
      try {
        await verifyPngAlpha(bytes);
      } catch {
        throw new Error('OUTPUT_INVALID: PNG validation failed');
      }
    }
    const metadata: AssetRecord = {
      ...initial,
      ...dimensions,
      mime,
      bytes: bytes.length,
      sha256: await sha256(bytes),
    };
    await bucket.put(key, bytes, { httpMetadata: { contentType: mime } });
    const [finalized] = await db()
      .update(post)
      .set({ status: 'ready', content: JSON.stringify(metadata) })
      .where(
        and(
          eq(post.id, id),
          eq(post.userId, input.userId),
          eq(post.status, 'persisting'),
          eq(post.content, claim)
        )
      )
      .returning({ id: post.id });
    if (!finalized) {
      await bucket.delete?.(key);
      throw new Error('Asset was removed during persistence');
    }
    return { id, url: creativeAssetUrl(id), ...metadata };
  } catch (error) {
    await db()
      .update(post)
      .set({ status: 'retry', content: JSON.stringify(initial) })
      .where(
        and(
          eq(post.id, id),
          eq(post.status, 'persisting'),
          eq(post.content, claim)
        )
      );
    if (error instanceof Error && error.message.startsWith('OUTPUT_INVALID'))
      throw error;
    throw new Error('STORAGE_FAILED: asset persistence requires retry');
  }
}

export async function readCreativeAsset(
  id: string,
  userId?: string,
  method = 'GET',
  _accessToken?: string
) {
  // Image bytes are public by owner request; mutation/reference ownership is separate.
  const row = await assetRow(id, userId);
  if (!row || row.status !== 'ready') return null;
  const metadata = JSON.parse(row.content || '{}') as AssetRecord;
  if (!validAssetKey(id, metadata.key) || !metadata.mime || !metadata.bytes)
    return null;
  const object = await getImageBucket()?.get(metadata.key);
  if (!object) return null;
  if (method === 'HEAD') await object.body.cancel().catch(() => undefined);
  return new Response(method === 'HEAD' ? null : object.body, {
    headers: {
      'Content-Type': metadata.mime,
      'Content-Length': String(metadata.bytes),
      'X-Image-Width': String(metadata.width),
      'X-Image-Height': String(metadata.height),
      'Cache-Control': 'private, no-store',
      'Content-Disposition': `inline; filename="${id}.${metadata.mime === 'image/png' ? 'png' : metadata.mime === 'image/jpeg' ? 'jpg' : 'webp'}"`,
      'X-Content-Type-Options': 'nosniff',
      'X-Robots-Tag': 'noindex, nofollow, noarchive',
      'Referrer-Policy': 'no-referrer',
    },
  });
}
async function signingKey() {
  if (envConfigs.auth_secret.length < 32)
    throw new Error('Asset signing unavailable');
  return crypto.subtle.importKey(
    'raw',
    encoder.encode(envConfigs.auth_secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify']
  );
}
export async function signCreativeAssetUrl(
  id: string,
  userId: string,
  now = Date.now()
) {
  const row = await assetRow(id, userId);
  if (row?.status !== 'ready') throw new Error('Reference asset unavailable');
  const expires = now + 5 * 60_000;
  const bytes = new Uint8Array(
    await crypto.subtle.sign(
      'HMAC',
      await signingKey(),
      encoder.encode(`${id}.${expires}`)
    )
  );
  const token = `${expires}.${Array.from(bytes)
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('')}`;
  return `${creativeAssetUrl(id)}?access=${token}`;
}
export async function verifyCreativeAssetAccess(
  id: string,
  token: string,
  now = Date.now()
) {
  if (!idPattern.test(id) || !/^\d{13}\.[a-f0-9]{64}$/.test(token))
    return false;
  const [time, signature] = token.split('.');
  const expires = Number(time);
  if (expires < now || expires > now + 5 * 60_000) return false;
  return crypto.subtle.verify(
    'HMAC',
    await signingKey(),
    Uint8Array.from(signature.match(/../g)!, (part) => parseInt(part, 16)),
    encoder.encode(`${id}.${time}`)
  );
}
/** A tombstone is durable before deletion; failures remain retryable, not orphaned. */
export async function deleteCreativeAsset(id: string, userId: string) {
  const row = await assetRow(id, userId);
  if (!row) return false;
  // An asset may belong to several projects; archiving one must not break the others.
  const references = await db()
    .select({ content: post.content })
    .from(post)
    .where(
      and(
        eq(post.userId, userId),
        isNull(post.deletedAt),
        eq(post.status, 'active'),
        eq(post.type, 'creative_project')
      )
    );
  if (
    references.some((project: { content: string | null }) =>
      (project.content || '').includes(`/api/studio/assets/${id}`)
    )
  )
    throw new Error(
      'Asset is used by an active project. Remove its references first.'
    );
  await db()
    .update(post)
    .set({ status: 'deleting' })
    .where(and(eq(post.id, id), eq(post.userId, userId)));
  const bucket = getImageBucket();
  if (!bucket?.delete)
    throw new Error('STORAGE_FAILED: deletion requires retry');
  const metadata = JSON.parse(row.content || '{}') as AssetRecord;
  if (validAssetKey(id, metadata.key)) await bucket.delete(metadata.key);
  await db()
    .update(post)
    .set({ status: 'deleted', deletedAt: new Date() })
    .where(and(eq(post.id, id), eq(post.userId, userId)));
  return true;
}

/** Bounded owner-scoped recovery of explicitly requested deletions; no age-based data loss. */
export async function retryCreativeAssetDeletions(userId: string) {
  const rows = await db()
    .select({ id: post.id })
    .from(post)
    .where(
      and(
        eq(post.userId, userId),
        eq(post.type, TYPE),
        eq(post.status, 'deleting'),
        isNull(post.deletedAt)
      )
    )
    .limit(25);
  const results: Array<{ id: string; deleted: boolean }> = [];
  for (const row of rows) {
    try {
      results.push({
        id: row.id,
        deleted: await deleteCreativeAsset(row.id, userId),
      });
    } catch {
      results.push({ id: row.id, deleted: false });
    }
  }
  return results;
}
