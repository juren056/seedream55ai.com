import { z } from 'zod';

export const referenceRoles = [
  'Subject',
  'Product',
  'Outfit',
  'Scene',
  'Style',
  'Other',
] as const;
export const referenceSetSchema = z
  .object({
    id: z.string().min(1).max(100),
    name: z.string().trim().min(1).max(120),
    items: z
      .array(
        z
          .object({
            assetId: z.string().min(1).max(100),
            role: z.enum(referenceRoles),
          })
          .strict()
      )
      .min(1)
      .max(10),
  })
  .strict()
  .refine(
    (set) =>
      new Set(set.items.map((item) => item.assetId)).size === set.items.length,
    'Duplicate reference asset'
  );

export type ReferenceSet = z.infer<typeof referenceSetSchema>;

/** The parent is always image 1; role descriptions never silently reorder or truncate. */
export function referencePrompt(set: ReferenceSet, parentIncluded = false) {
  const parsed = referenceSetSchema.parse(set);
  if (parsed.items.length + Number(parentIncluded) > 10)
    throw new Error('At most 10 references including the parent');
  return [
    ...(parentIncluded
      ? ['Image 1: previous edit result; apply only the requested changes.']
      : []),
    ...parsed.items.map(
      (item, index) =>
        `Image ${index + 1 + Number(parentIncluded)}: ${item.role.toLowerCase()} reference.`
    ),
    'Use only authorized reference content. Preserve relevant details; inspect the result for variations.',
  ].join('\n');
}
