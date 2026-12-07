/**
 * Temas de Apariencia de la Plataforma (4 temas oficiales).
 * Se aplican vía atributo `data-theme` en `<html>` y CSS custom properties en `src/index.css`.
 */

export const THEME_STORAGE_KEY = 'goglite_appearance_theme';
export const DEFAULT_THEME_ID = 'classic_orange';

export const APPEARANCE_THEMES = [
  {
    id: 'classic_orange',
    name: 'Noche & Naranja',
    subtitle: 'Tema clásico oficial · Goglite Dark',
    mode: 'dark',
    swatches: ['#080B11', '#EA580C', '#FB923C']
  },
  {
    id: 'corporate_blue',
    name: 'Azul Corporativo',
    subtitle: 'Oscuro ejecutivo · alto contraste',
    mode: 'dark',
    swatches: ['#0B0F19', '#0067FF', '#10B981']
  },
  {
    id: 'executive_light',
    name: 'Claro Ejecutivo',
    subtitle: 'Modo día limpio para presentaciones',
    mode: 'light',
    swatches: ['#F8FAFC', '#0067FF', '#0F172A']
  },
  {
    id: 'emerald_fintech',
    name: 'Esmeralda Fiscal',
    subtitle: 'Oscuro financiero · acento esmeralda',
    mode: 'dark',
    swatches: ['#07110E', '#10B981', '#34D399']
  }
];

export function getSavedThemeId() {
  if (typeof window === 'undefined') return DEFAULT_THEME_ID;
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved && APPEARANCE_THEMES.some((t) => t.id === saved)) {
      return saved;
    }
  } catch {}
  return DEFAULT_THEME_ID;
}

export function applyAppearanceTheme(themeId = DEFAULT_THEME_ID) {
  const valid = APPEARANCE_THEMES.find((t) => t.id === themeId) || APPEARANCE_THEMES[0];
  if (typeof document !== 'undefined') {
    const root = document.documentElement;
    root.setAttribute('data-theme', valid.id);
    if (valid.mode === 'light') {
      root.classList.remove('dark');
      root.classList.add('light');
    } else {
      root.classList.remove('light');
      root.classList.add('dark');
    }
  }
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, valid.id);
    } catch {}
  }
  return valid.id;
}
