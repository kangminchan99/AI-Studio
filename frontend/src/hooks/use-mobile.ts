import { useSyncExternalStore } from 'react';

// Tailwind의 md(48rem) 미만에서 사이드바를 모바일 메뉴로 표시한다.
const mobileQuery = '(width < 48rem)';

function subscribe(onChange: () => void) {
  const media = window.matchMedia(mobileQuery);
  media.addEventListener('change', onChange);
  return () => media.removeEventListener('change', onChange);
}

function getSnapshot() {
  return window.matchMedia(mobileQuery).matches;
}

export function useIsMobile() {
  return useSyncExternalStore(subscribe, getSnapshot, () => false);
}
