import { settleCreditRefund } from '@/core/credits/refunds';
import { aiTask } from '@/config/db/schema';

/** Ordinary and batch generation share the same atomic source-preserving refund. */
export async function finalizeSeedreamBatch(params: {
  task: typeof aiTask.$inferSelect;
  status: 'success' | 'failed' | 'canceled';
  taskResult: Record<string, any>;
  safety?: Record<string, any>;
  executor: any;
}) {
  const { task, status, taskResult, safety, executor } = params;
  const requested = Number(JSON.parse(task.options || '{}').num_images);
  const unit = task.costCredits / requested;
  const delivered = status === 'success' ? taskResult.images.length : 0;
  if (!Number.isInteger(unit) || unit <= 0 || delivered > requested)
    throw new Error('Invalid stored batch quote');
  const debitId = task.creditId || JSON.parse(task.taskInfo || '{}').creditId;
  if (!debitId)
    throw new Error('Batch debit missing; settlement requires retry');
  await settleCreditRefund({
    debitId,
    amount: (requested - delivered) * unit,
    executor,
    preserveExpiredSources: true,
    task: {
      id: task.id,
      values: {
        status,
        ...safety,
        taskResult: JSON.stringify(taskResult),
        costCredits: unit * delivered,
        updatedAt: new Date(),
      },
    },
  });
}
