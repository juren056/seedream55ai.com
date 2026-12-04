import { useEffect, useState } from 'react';

import { isBlackFridayPresentation } from '@/lib/black-friday-presentation';

export function useBlackFridayPresentation() {
  // Keep prerender and the first hydration render identical.
  const [active, setActive] = useState(false);
  useEffect(() => {
    const update = () => setActive(isBlackFridayPresentation(Date.now()));
    update();
    const timer = window.setInterval(update, 60_000);
    document.addEventListener('visibilitychange', update);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', update);
    };
  }, []);
  return active;
}
