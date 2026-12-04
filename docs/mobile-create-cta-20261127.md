# Mobile floating creation CTA — 2026-11-27

Owner requested UI/UX improvement of the mobile Start creating button shown after scrolling. Applied the existing ui-ux-pro-max guidance for visual hierarchy, safe areas, touch targets, focus and reduced motion.

Only the sticky action's children and scoped mobile CSS are changed: 56px capsule with a 36px decorative Sparkles tile, localized action text and trailing arrow, capped at 360px and inset 16px plus bottom safe area. Colors use existing light/dark brand tokens. Visible keyboard focus and pressed feedback are provided; reduced-motion avoids scale feedback.

The BananaHero IntersectionObserver/effect, suppression targets, promptIsBusy, portal condition, href and focusHomepagePrompt callback are unchanged. No timer, retention, eligibility, reward or offer logic changes. The original hero CTA remains untouched. Only the two affected baseline hashes refreshed for the explicit visual scope.

Real BananaHero component, existing CSS and helper rendered in a temporary Vite harness. 32 combinations passed: en/zh/ja/es, light/dark, 320/390/430/767 widths. Checks covered initial absence, scroll appearance, 56px target, horizontal containment, same destination, prompt focus and CTA hiding after click. Dialog/footer suppression and desktop hidden checks passed. Screenshots under .artifacts/mobile-create-20261127/. No paid calls or account mutations. pnpm cf:build passed: Vite production build, 420 static pages and source/built homepage baseline gates. No deployment performed.
