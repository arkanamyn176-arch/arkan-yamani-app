import { Globe, Menu, Palette, ShieldAlert } from 'lucide-react';
import { useState, useRef, useEffect } from 'react';
import type { AccentTheme, Language, ViewId } from '../types/arkan';
import { NAV_ITEMS, t } from '../utils/i18n';

interface TopBarProps {
  activeView: ViewId;
  language: Language;
  accent: AccentTheme;
  conflictsCount: number;
  onChangeLanguage: (lang: Language) => void;
  onChangeAccent: (accent: AccentTheme) => void;
  onOpenMobileMenu: () => void;
  onNavigate: (view: ViewId) => void;
}

const ACCENTS: Array<{ id: AccentTheme; color: string; labelAr: string; labelEn: string }> = [
  { id: 'crimson', color: '#dc2626', labelAr: 'قرمزي الدرع', labelEn: 'Shield Crimson' },
  { id: 'amber', color: '#d97706', labelAr: 'كهرماني', labelEn: 'Amber' },
  { id: 'emerald', color: '#059669', labelAr: 'زمردي', labelEn: 'Emerald' },
  { id: 'steel', color: '#2563eb', labelAr: 'أزرق فولاذي', labelEn: 'Steel Blue' },
  { id: 'titanium', color: '#d4d4d8', labelAr: 'تيتانيوم', labelEn: 'Titanium' },
];

export function TopBar({
  activeView,
  language,
  accent,
  conflictsCount,
  onChangeLanguage,
  onChangeAccent,
  onOpenMobileMenu,
  onNavigate,
}: TopBarProps) {
  const [paletteOpen, setPaletteOpen] = useState(false);
  const popRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (popRef.current && !popRef.current.contains(e.target as Node)) {
        setPaletteOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const currentNav = NAV_ITEMS.find((item) => item.id === activeView);

  return (
    <header className="sticky top-0 z-30 flex h-[60px] items-center justify-between gap-4 border-b border-white/[0.06] bg-[#060608]/80 px-4 sm:px-6 backdrop-blur-xl shrink-0">
      {/* Left/Start: Breadcrumb */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          onClick={onOpenMobileMenu}
          aria-label={t(language, 'فتح القائمة', 'Open menu')}
          className="lg:hidden flex h-9 w-9 items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.03] text-zinc-300 hover:text-white transition-colors shrink-0"
        >
          <Menu className="h-4.5 w-4.5" />
        </button>

        <div className="flex items-center gap-2 text-sm min-w-0">
          <span className="hidden sm:inline text-zinc-500 whitespace-nowrap shrink-0">
            ARKAN ROOT
          </span>
          <span className="hidden sm:inline text-zinc-700" aria-hidden="true">
            /
          </span>
          <h1 className="font-display text-[15px] font-semibold text-white truncate">
            {currentNav
              ? language === 'ar'
                ? currentNav.labelAr
                : currentNav.labelEn
              : 'ARKAN ROOT'}
          </h1>
        </div>
      </div>

      {/* Right/End: Utility Controls */}
      <div className="flex items-center gap-2 shrink-0">
        {conflictsCount > 0 && activeView !== 'modules' && (
          <button
            onClick={() => onNavigate('modules')}
            className="hidden sm:flex items-center gap-1.5 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-1.5 text-xs font-medium text-amber-300 hover:bg-amber-500/15 transition-colors whitespace-nowrap shrink-0"
          >
            <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
            <span>
              {t(
                language,
                `${conflictsCount} تعارض وحدات`,
                `${conflictsCount} module conflicts`
              )}
            </span>
          </button>
        )}

        {/* Accent Color Customizer */}
        <div className="relative" ref={popRef}>
          <button
            onClick={() => setPaletteOpen((o) => !o)}
            aria-label={t(language, 'تخصيص الألوان', 'Customize accent color')}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.03] text-zinc-300 hover:bg-white/[0.06] hover:text-white transition-colors"
          >
            <Palette className="h-4 w-4" />
          </button>
          {paletteOpen && (
            <div className="absolute top-11 end-0 w-48 rounded-xl border border-white/[0.1] bg-[#0e0e14]/95 p-2 shadow-2xl backdrop-blur-xl z-50">
              <div className="px-2 py-1 text-[11px] font-medium text-zinc-400">
                {t(language, 'لون الواجهة', 'Accent Color')}
              </div>
              <div className="mt-1 space-y-0.5">
                {ACCENTS.map((item) => (
                  <button
                    key={item.id}
                    onClick={() => {
                      onChangeAccent(item.id);
                      setPaletteOpen(false);
                    }}
                    className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs transition-colors ${
                      accent === item.id
                        ? 'bg-white/[0.08] text-white font-medium'
                        : 'text-zinc-400 hover:bg-white/[0.04] hover:text-zinc-100'
                    }`}
                  >
                    <span
                      className="h-3 w-3 rounded-full shrink-0"
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="truncate">
                      {language === 'ar' ? item.labelAr : item.labelEn}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Language Toggle */}
        <button
          onClick={() => onChangeLanguage(language === 'ar' ? 'en' : 'ar')}
          className="flex h-9 items-center gap-1.5 rounded-lg border border-white/[0.08] bg-white/[0.03] px-3 text-xs font-medium text-zinc-200 hover:bg-white/[0.06] hover:text-white transition-colors whitespace-nowrap shrink-0"
        >
          <Globe className="h-3.5 w-3.5 text-zinc-400 shrink-0" />
          <span>{language === 'ar' ? 'EN' : 'عربي'}</span>
        </button>
      </div>
    </header>
  );
}
