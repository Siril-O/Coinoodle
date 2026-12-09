export const screens = ['activities', 'welcome', 'meet', 'count', 'shop', 'change', 'compare'] as const;
export type Screen = typeof screens[number];
const paths: Record<Screen, string> = { activities: '/', welcome: '/settings', meet: '/meet-money', count: '/count', shop: '/shopping', change: '/give-change', compare: '/compare' };
export function screenHash(screen: Screen): string { return `#${paths[screen]}`; }
export function screenFromHash(hash: string): Screen {
  const path = hash.replace(/^#/, '').split('?')[0].replace(/\/$/, '') || '/';
  return screens.find(screen => paths[screen] === path) ?? 'activities';
}
