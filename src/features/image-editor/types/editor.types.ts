import { DEFAULT_ASPECT_RATIO } from '@/shared/types/photo-edit.types';

/** Auswählbare Seitenverhältnis-Presets des Editors. */
export const ASPECT_PRESETS = [
  { label: '3:4', value: DEFAULT_ASPECT_RATIO },
  { label: 'Quadrat', value: 1 },
] as const;
