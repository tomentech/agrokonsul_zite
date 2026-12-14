import translationsJson from '../data/json/translations.json';
import { Language, MenuKey } from '../types/agro';

export const MENU_LABELS: Record<MenuKey, { id: string; en: string }> =
  translationsJson.menuLabels as Record<MenuKey, { id: string; en: string }>;

export const translations: Record<Language, Record<string, string>> =
  translationsJson.translations as Record<Language, Record<string, string>>;

export function t(lang: Language, key: string): string {
  return translations[lang]?.[key] ?? translations.id[key] ?? key;
}
