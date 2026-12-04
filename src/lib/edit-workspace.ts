import { z } from 'zod';

const taskId = z.string().regex(/^[a-zA-Z0-9_-]{1,100}$/);
export const editWorkspaceSchema = z
  .object({
    parent: z
      .object({
        id: taskId,
        image: z
          .string()
          .url()
          .max(4000)
          .refine((value) => new URL(value).protocol === 'https:'),
        round: z.number().int().min(1).max(500),
        branchId: taskId.optional(),
      })
      .strict()
      .optional(),
    change: z.string().max(10000),
    keep: z.string().max(10000),
    selectedTaskId: taskId.optional(),
    compareId: taskId.optional(),
  })
  .strict();
export type EditWorkspace = z.infer<typeof editWorkspaceSchema>;
export type SavedEditWorkspace = { revision: number; state: EditWorkspace };

/** Serialize writes; a failed/conflicting save must not advance the revision. */
export class EditWorkspaceWriter {
  private queue: Promise<unknown> = Promise.resolve();
  private active = true;
  constructor(
    private revision: number,
    private write: (
      state: EditWorkspace,
      revision: number
    ) => Promise<SavedEditWorkspace>
  ) {}
  close() {
    this.active = false;
  }
  save(state: EditWorkspace) {
    const snapshot = editWorkspaceSchema.parse(structuredClone(state));
    const operation = this.queue
      .catch(() => undefined)
      .then(async () => {
        if (!this.active)
          throw new Error('Edit workspace is no longer active.');
        const saved = await this.write(snapshot, this.revision);
        if (!this.active)
          throw new Error('Edit workspace is no longer active.');
        this.revision = saved.revision;
        return saved;
      });
    this.queue = operation;
    return operation;
  }
}
