import type { Language, ViewId } from '../types/arkan';

export interface NavItemDef {
  id: ViewId;
  group: 'core' | 'system' | 'control' | 'engineering';
  labelAr: string;
  labelEn: string;
}

export const NAV_ITEMS: NavItemDef[] = [
  { id: 'dashboard', group: 'core', labelAr: 'لوحة التحكم', labelEn: 'Dashboard' },
  { id: 'engine', group: 'core', labelAr: 'محرك الروت', labelEn: 'Root Engine' },
  { id: 'permissions', group: 'core', labelAr: 'مدير الصلاحيات', labelEn: 'Permissions' },
  { id: 'modules', group: 'core', labelAr: 'إدارة الوحدات', labelEn: 'Modules' },

  { id: 'explorer', group: 'system', labelAr: 'مستكشف النظام', labelEn: 'System Explorer' },
  { id: 'apps', group: 'system', labelAr: 'مدير التطبيقات', labelEn: 'App Manager' },
  { id: 'monitor', group: 'system', labelAr: 'مراقبة النظام', labelEn: 'System Monitor' },
  { id: 'boot', group: 'system', labelAr: 'إدارة الإقلاع', labelEn: 'Boot Manager' },

  { id: 'tweaks', group: 'control', labelAr: 'تحسينات النظام', labelEn: 'System Tweaks' },
  { id: 'backup', group: 'control', labelAr: 'النسخ والاستعادة', labelEn: 'Backup & Restore' },
  { id: 'terminal', group: 'control', labelAr: 'الطرفية', labelEn: 'Terminal' },
  { id: 'logs', group: 'control', labelAr: 'مركز السجلات', labelEn: 'Log Center' },
  { id: 'recovery', group: 'control', labelAr: 'مركز الاستعادة', labelEn: 'Recovery Center' },

  { id: 'ai', group: 'engineering', labelAr: 'المساعد الذكي', labelEn: 'AI Assistant' },
  { id: 'architecture', group: 'engineering', labelAr: 'معمارية Kotlin', labelEn: 'Kotlin Blueprint' },
];

export const GROUP_LABELS: Record<NavItemDef['group'], { ar: string; en: string }> = {
  core: { ar: 'النواة والإدارة', en: 'Core' },
  system: { ar: 'النظام والملفات', en: 'System' },
  control: { ar: 'التحكم والصيانة', en: 'Control & Safety' },
  engineering: { ar: 'الذكاء والهندسة', en: 'AI & Architecture' },
};

export const t = (lang: Language, ar: string, en: string): string => (lang === 'ar' ? ar : en);
