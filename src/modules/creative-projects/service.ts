import { and, desc, eq, isNull } from 'drizzle-orm';

import { db } from '@/core/db';
import {
  creativeAssetId,
  readCreativeAsset,
} from '@/core/storage/creative-assets';
import { aiTask, post } from '@/config/db/schema';
import {
  validateEditMetadata,
  type EditRound,
  type ReferenceSet,
} from '@/lib/creative-edit-history';
import {
  editWorkspaceSchema,
  type SavedEditWorkspace,
} from '@/lib/edit-workspace';
import { getUuid } from '@/lib/hash';
import {
  characterKitSchema,
  productKitSchema,
  type CharacterKitState,
  type ProductKitState,
} from '@/lib/image-kit';
import {
  layerReviewStateSchema,
  type LayerReviewState,
} from '@/lib/layer-review-state';

const PROJECT_TYPE = 'creative_project';
const SHARE_TYPE = 'creative_share';
const MAX_PROJECT_BYTES = 2 * 1024 * 1024;

async function workspaceId(userId: string) {
  const digest = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(userId)
  );
  return `edit_${Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('')}`;
}
export async function getEditWorkspace(
  userId: string
): Promise<SavedEditWorkspace> {
  const [row] = await db()
    .select({ content: post.content })
    .from(post)
    .where(
      and(
        eq(post.id, await workspaceId(userId)),
        eq(post.userId, userId),
        eq(post.type, 'creative_edit_workspace'),
        isNull(post.deletedAt)
      )
    )
    .limit(1);
  if (!row) return { revision: 0, state: { change: '', keep: '' } };
  const saved = JSON.parse(row.content!);
  return {
    revision: saved.revision,
    state: editWorkspaceSchema.parse(saved.state),
  };
}
export async function saveEditWorkspace(
  userId: string,
  input: unknown,
  revision: number
): Promise<SavedEditWorkspace> {
  if (!Number.isSafeInteger(revision) || revision < 0)
    throw new Error('Invalid workspace revision');
  const state = editWorkspaceSchema.parse(input);
  for (const id of new Set(
    [state.parent?.id, state.selectedTaskId, state.compareId].filter(
      (id): id is string => Boolean(id)
    )
  )) {
    const [owned] = await db()
      .select()
      .from(aiTask)
      .where(
        and(
          eq(aiTask.id, id),
          eq(aiTask.userId, userId),
          isNull(aiTask.deletedAt)
        )
      )
      .limit(1);
    if (!owned) throw new Error('Edit task unavailable');
    if (id === state.parent?.id) {
      const images = JSON.parse(owned.taskResult || '{}').images || [];
      if (
        owned.status !== 'success' ||
        !images.some(
          (image: { imageUrl?: string }) =>
            image.imageUrl === state.parent!.image
        )
      )
        throw new Error('Edit parent unavailable');
      const options = JSON.parse(owned.options || '{}');
      state.parent.round = Number(options.edit_round || 0) + 1;
    }
  }
  const id = await workspaceId(userId);
  const previous = await getEditWorkspace(userId);
  if (previous.revision !== revision)
    throw new Error(
      'Edit workspace changed in another tab. Reload before saving.'
    );
  const next = { revision: revision + 1, state };
  if (revision === 0) {
    const [inserted] = await db()
      .insert(post)
      .values({
        id,
        userId,
        slug: id,
        type: 'creative_edit_workspace',
        title: 'Edit workspace',
        status: 'active',
        content: JSON.stringify(next),
      })
      .onConflictDoNothing()
      .returning({ id: post.id });
    if (!inserted)
      throw new Error(
        'Edit workspace changed in another tab. Reload before saving.'
      );
  } else {
    const [updated] = await db()
      .update(post)
      .set({ content: JSON.stringify(next) })
      .where(
        and(
          eq(post.id, id),
          eq(post.userId, userId),
          eq(post.content, JSON.stringify(previous))
        )
      )
      .returning({ id: post.id });
    if (!updated)
      throw new Error(
        'Edit workspace changed in another tab. Reload before saving.'
      );
  }
  return next;
}

export type StudioLayer = {
  id: string;
  type: 'image' | 'background' | 'text' | 'shape' | 'mask' | 'annotation';
  name: string;
  visible: boolean;
  locked: boolean;
  opacity: number;
  groupId?: string;
  assetId?: string;
  data: Record<string, unknown>;
};

export type StudioAsset = {
  id: string;
  version: number;
  parentAssetId?: string;
  sourceTaskId?: string;
  operation: string;
  url: string;
  mimeType?: string;
  width?: number;
  height?: number;
  createdAt: string;
};

export type StudioProjectState = {
  productKit?: ProductKitState;
  characterKit?: CharacterKitState;
  version: 1;
  activeBranchId?: string;
  editRounds?: EditRound[];
  referenceSets?: ReferenceSet[];
  activeReferenceSetId?: string;
  layerReview?: LayerReviewState;
  canvas: { width: number; height: number; background: string };
  layers: StudioLayer[];
  assets: StudioAsset[];
  prompt?: string;
  modelId?: string;
  selectedAssetId?: string;
  brand?: {
    name?: string;
    colors?: string[];
    logoUrl?: string;
    fontNames?: string[];
  };
};

function parseState(content: string | null): StudioProjectState {
  const value = JSON.parse(content || '{}') as Partial<StudioProjectState>;
  if (
    value.version !== 1 ||
    !value.canvas ||
    !Array.isArray(value.layers) ||
    !Array.isArray(value.assets)
  ) {
    throw new Error('Invalid Creative Studio project');
  }
  return value as StudioProjectState;
}

function serializeState(state: StudioProjectState) {
  if (state.productKit) productKitSchema.parse(state.productKit);
  if (state.characterKit) characterKitSchema.parse(state.characterKit);
  if (state.layerReview) layerReviewStateSchema.parse(state.layerReview);
  validateEditMetadata(state);
  const content = JSON.stringify(state);
  if (new TextEncoder().encode(content).byteLength > MAX_PROJECT_BYTES) {
    throw new Error('Project exceeds the 2 MB metadata limit');
  }
  parseState(content);
  return content;
}

export async function listProjects(userId: string) {
  return db()
    .select({
      id: post.id,
      title: post.title,
      image: post.image,
      createdAt: post.createdAt,
      updatedAt: post.updatedAt,
    })
    .from(post)
    .where(
      and(
        eq(post.userId, userId),
        eq(post.type, PROJECT_TYPE),
        eq(post.status, 'active'),
        isNull(post.deletedAt)
      )
    )
    .orderBy(desc(post.updatedAt));
}

export async function getProject(userId: string, id: string) {
  const [row] = await db()
    .select()
    .from(post)
    .where(
      and(
        eq(post.id, id),
        eq(post.userId, userId),
        eq(post.type, PROJECT_TYPE),
        eq(post.status, 'active'),
        isNull(post.deletedAt)
      )
    )
    .limit(1);
  return row ? { ...row, state: parseState(row.content) } : null;
}

export async function saveProject(input: {
  userId: string;
  id?: string;
  title: string;
  previewUrl?: string;
  state: StudioProjectState;
}) {
  const title = input.title.trim().slice(0, 120) || 'Untitled project';
  const content = serializeState(input.state);
  // Saved reference collections can only point to the caller's completed task outputs.
  // Uploaded legacy URLs have no authoritative owner registry yet: fail closed here.
  const referenceIds = new Set(
    input.state.referenceSets?.flatMap((set) =>
      set.items.map((item) => item.assetId)
    ) || []
  );
  for (const id of referenceIds) {
    const asset = input.state.assets.find((item) => item.id === id);
    const privateId = asset ? creativeAssetId(asset.url) : undefined;
    if (privateId) {
      if (!(await readCreativeAsset(privateId, input.userId, 'HEAD')))
        throw new Error('Reference asset unavailable');
      continue;
    }
    if (!asset?.sourceTaskId)
      throw new Error('Reference requires an owned generated asset');
    const [owned] = await db()
      .select({ result: aiTask.taskResult })
      .from(aiTask)
      .where(
        and(
          eq(aiTask.id, asset.sourceTaskId),
          eq(aiTask.userId, input.userId),
          eq(aiTask.status, 'success'),
          isNull(aiTask.deletedAt)
        )
      )
      .limit(1);
    let images: Array<{ imageUrl?: string }> = [];
    try {
      images = JSON.parse(owned?.result || '{}').images || [];
    } catch {
      /* Invalid legacy result cannot establish ownership. */
    }
    if (!images.some((image) => image.imageUrl === asset.url))
      throw new Error('Reference asset unavailable');
  }
  if (input.state.layerReview) {
    const [owned] = await db()
      .select({ id: aiTask.id })
      .from(aiTask)
      .where(
        and(
          eq(aiTask.id, input.state.layerReview.taskId),
          eq(aiTask.userId, input.userId),
          eq(aiTask.status, 'success'),
          eq(aiTask.model, 'bytedance/seedream/v5.5/layerize'),
          isNull(aiTask.deletedAt)
        )
      )
      .limit(1);
    if (!owned) throw new Error('Layer task unavailable');
  }
  if (input.id) {
    const [updated] = await db()
      .update(post)
      .set({ title, image: input.previewUrl || '', content })
      .where(
        and(
          eq(post.id, input.id),
          eq(post.userId, input.userId),
          eq(post.type, PROJECT_TYPE),
          eq(post.status, 'active')
        )
      )
      .returning();
    if (!updated) throw new Error('Project not found');
    return updated;
  }
  const id = getUuid();
  const [created] = await db()
    .insert(post)
    .values({
      id,
      userId: input.userId,
      slug: `studio-${id}`,
      type: PROJECT_TYPE,
      title,
      image: input.previewUrl || '',
      content,
      status: 'active',
    })
    .returning();
  return created;
}

export async function archiveProject(userId: string, id: string) {
  const [updated] = await db()
    .update(post)
    .set({ status: 'archived' })
    .where(
      and(eq(post.id, id), eq(post.userId, userId), eq(post.type, PROJECT_TYPE))
    )
    .returning({ id: post.id });
  if (!updated) throw new Error('Project not found');
  await db()
    .update(post)
    .set({ status: 'archived' })
    .where(
      and(
        eq(post.userId, userId),
        eq(post.parentId, id),
        eq(post.type, SHARE_TYPE)
      )
    );
  return updated;
}

export async function createProjectShare(userId: string, projectId: string) {
  const project = await getProject(userId, projectId);
  if (!project) throw new Error('Project not found');
  const token = crypto.randomUUID().replaceAll('-', '');
  const id = getUuid();
  const [share] = await db()
    .insert(post)
    .values({
      id,
      userId,
      parentId: projectId,
      slug: `studio-share-${token}`,
      type: SHARE_TYPE,
      title: project.title,
      image: project.image,
      content: serializeState(project.state),
      status: 'published',
    })
    .returning({ id: post.id, token: post.slug });
  return { id: share.id, token: share.token.replace('studio-share-', '') };
}

export async function getProjectShare(token: string) {
  if (!/^[a-f0-9]{32}$/i.test(token)) return null;
  const [share] = await db()
    .select({ title: post.title, image: post.image, content: post.content })
    .from(post)
    .where(
      and(
        eq(post.slug, `studio-share-${token.toLowerCase()}`),
        eq(post.type, SHARE_TYPE),
        eq(post.status, 'published'),
        isNull(post.deletedAt)
      )
    )
    .limit(1);
  return share
    ? {
        title: share.title,
        image: share.image,
        state: parseState(share.content),
      }
    : null;
}

export async function revokeProjectShare(userId: string, shareId: string) {
  const [updated] = await db()
    .update(post)
    .set({ status: 'archived' })
    .where(
      and(
        eq(post.id, shareId),
        eq(post.userId, userId),
        eq(post.type, SHARE_TYPE)
      )
    )
    .returning({ id: post.id });
  if (!updated) throw new Error('Share not found');
  return updated;
}
