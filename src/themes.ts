import type { ThemeId } from './types';

export interface ThemeMeta {
  id: ThemeId;
  name: string;
  description: string;
  dark: boolean;
  preview: {
    bg: string;
    surface: string;
    elevated: string;
    text: string;
    border: string;
    primary: string;
    accent: string;
  };
}

export const THEMES: ThemeMeta[] = [
  {
    id: 'system',
    name: 'System Default',
    description: 'Follows your device appearance.',
    dark: false,
    preview: {
      bg: '#F6F7FB',
      surface: '#FFFFFF',
      elevated: '#EEF0F7',
      text: '#202336',
      border: '#E8EAF1',
      primary: '#635BEB',
      accent: '#19B89A',
    },
  },
  {
    id: 'light',
    name: 'Light',
    description: 'Clean, bright and professional.',
    dark: false,
    preview: {
      bg: '#F6F7FB',
      surface: '#FFFFFF',
      elevated: '#EEF0F7',
      text: '#202336',
      border: '#E8EAF1',
      primary: '#635BEB',
      accent: '#19B89A',
    },
  },
  {
    id: 'dark',
    name: 'Dark',
    description: 'Comfortable, sophisticated dark interface.',
    dark: true,
    preview: {
      bg: '#11131B',
      surface: '#191C27',
      elevated: '#222635',
      text: '#F0F1F7',
      border: '#303548',
      primary: '#938BFF',
      accent: '#2ECFB0',
    },
  },
  {
    id: 'midnight',
    name: 'Midnight',
    description: 'Deep navy with violet accents.',
    dark: true,
    preview: {
      bg: '#0A0F1E',
      surface: '#111A33',
      elevated: '#18244A',
      text: '#E8ECFF',
      border: '#24305A',
      primary: '#8B7CFF',
      accent: '#3DD6C6',
    },
  },
  {
    id: 'ocean',
    name: 'Ocean',
    description: 'Blue and cyan, calm and clear.',
    dark: false,
    preview: {
      bg: '#F1F7FB',
      surface: '#FFFFFF',
      elevated: '#E4F0F7',
      text: '#0F2A3A',
      border: '#D2E4EE',
      primary: '#0B6FA8',
      accent: '#0E9F99',
    },
  },
  {
    id: 'forest',
    name: 'Forest',
    description: 'Green and natural tones.',
    dark: false,
    preview: {
      bg: '#F2F6F1',
      surface: '#FFFFFF',
      elevated: '#E5EFE2',
      text: '#1C2C21',
      border: '#D6E3D3',
      primary: '#2C7A4B',
      accent: '#B07D2B',
    },
  },
  {
    id: 'sunset',
    name: 'Sunset',
    description: 'Warm orange and coral shades.',
    dark: false,
    preview: {
      bg: '#FCF4EF',
      surface: '#FFFFFF',
      elevated: '#FAE7DC',
      text: '#33201A',
      border: '#F0DCD1',
      primary: '#C24E28',
      accent: '#C98A1B',
    },
  },
  {
    id: 'rose',
    name: 'Rose',
    description: 'Muted pink with sophisticated purple.',
    dark: false,
    preview: {
      bg: '#FAF3F6',
      surface: '#FFFFFF',
      elevated: '#F5E3EC',
      text: '#2C1D2A',
      border: '#ECD7E2',
      primary: '#B04480',
      accent: '#7C5CC4',
    },
  },
  {
    id: 'contrast',
    name: 'High Contrast',
    description: 'Maximum legibility for accessibility.',
    dark: false,
    preview: {
      bg: '#FFFFFF',
      surface: '#F4F4F4',
      elevated: '#E6E6E6',
      text: '#000000',
      border: '#595959',
      primary: '#1B3DB8',
      accent: '#005B52',
    },
  },
];

export function getThemeMeta(id: ThemeId): ThemeMeta {
  return THEMES.find((t) => t.id === id) ?? THEMES[1];
}

export interface AccentOption {
  name: string;
  color: string;
}

/** Accent colours chosen for AA contrast with white button text. */
export const ACCENT_OPTIONS: AccentOption[] = [
  { name: 'Indigo', color: '#635BEB' },
  { name: 'Blue', color: '#2563EB' },
  { name: 'Teal', color: '#0B7A6A' },
  { name: 'Emerald', color: '#15803D' },
  { name: 'Orange', color: '#C2410C' },
  { name: 'Rose', color: '#BE185D' },
  { name: 'Purple', color: '#7E22CE' },
  { name: 'Slate', color: '#475569' },
  { name: 'Crimson', color: '#B91C1C' },
];

export function applyTheme(theme: ThemeId, accent: string | null): void {
  const root = document.documentElement;
  const resolved: ThemeId =
    theme === 'system'
      ? window.matchMedia('(prefers-color-scheme: dark)').matches
        ? 'dark'
        : 'light'
      : theme;
  root.dataset.theme = resolved;
  if (accent) {
    root.style.setProperty('--primary', accent);
    root.style.setProperty('--primary-2', `color-mix(in srgb, ${accent} 78%, white)`);
  } else {
    root.style.removeProperty('--primary');
    root.style.removeProperty('--primary-2');
  }
  const meta = getThemeMeta(resolved);
  const themeColor = document.querySelector('meta[name="theme-color"]');
  if (themeColor) themeColor.setAttribute('content', meta.preview.bg);
}

export function runThemeTransition(): void {
  const root = document.documentElement;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  root.classList.add('theme-transition');
  window.setTimeout(() => root.classList.remove('theme-transition'), 320);
}
