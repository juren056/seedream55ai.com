// Seasonal presentation only: never use these dates to determine offer eligibility.
export const BLACK_FRIDAY_PRESENTATION_START = Date.parse(
  '2026-11-26T00:00:00+08:00'
);
export const BLACK_FRIDAY_PRESENTATION_END = Date.parse(
  '2026-12-01T00:00:00+08:00'
);

export function isBlackFridayPresentation(now: number) {
  return (
    now >= BLACK_FRIDAY_PRESENTATION_START &&
    now < BLACK_FRIDAY_PRESENTATION_END
  );
}
