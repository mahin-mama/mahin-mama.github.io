export const MOTION_EASE = [0.16, 1, 0.3, 1] as const;

export const MOTION_DURATION = {
  micro: 0.18,
  base: 0.34,
  reveal: 0.78,
  slow: 1.1,
} as const;

export const GSAP_EASE = {
  reveal: 'power3.out',
  draw: 'power2.out',
  ambient: 'sine.inOut',
} as const;
