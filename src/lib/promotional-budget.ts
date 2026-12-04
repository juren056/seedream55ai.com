export const PROMOTIONAL_BUDGET_SETTINGS = {
  tasks: 'promotional_daily_task_limit',
  credits: 'promotional_daily_credit_limit',
} as const;
export function promotionalBudgetLimits(configs: Record<string, string>) {
  const parse = (key: string, fallback: number) => {
    const value = configs[key];
    if (value === undefined) return fallback;
    if (
      !/^(?:-1|\d+)$/.test(value.trim()) ||
      !Number.isSafeInteger(Number(value)) ||
      Number(value) > 1_000_000_000
    )
      throw new Error(
        'Daily generation limits must be whole numbers from -1 to 1000000000; -1 means unlimited and 0 disables the allowance.'
      );
    return Number(value);
  };
  return {
    taskLimit: parse(PROMOTIONAL_BUDGET_SETTINGS.tasks, -1),
    creditLimit: parse(PROMOTIONAL_BUDGET_SETTINGS.credits, 1000),
  };
}
