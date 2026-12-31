import {
  Activity,
  AppWindow,
  Bot,
  Code2,
  Cpu,
  FolderOpen,
  HardDriveDownload,
  LayoutDashboard,
  Power,
  Puzzle,
  ScrollText,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Terminal,
  X,
} from 'lucide-react';
import type { ComponentType } from 'react';
import type { Language, RootBackendProfile, ViewId } from '../types/arkan';
import { GROUP_LABELS, NAV_ITEMS, t, type NavItemDef } from '../utils/i18n';

interface SidebarProps {
  activeView: ViewId;
  onSelectView: (view: ViewId) => void;
  language: Language;
  activeProfile: RootBackendProfile;
  conflictsCount: number;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const ICONS: Record<ViewId, ComponentType<{ className?: string }>> = {
  dashboard: LayoutDashboard,
  engine: Cpu,
  permissions: ShieldCheck,
  modules: Puzzle,
  explorer: FolderOpen,
  apps: AppWindow,
  monitor: Activity,
  boot: Power,
  tweaks: SlidersHorizontal,
  backup: HardDriveDownload,
  terminal: Terminal,
  logs: ScrollText,
  recovery: ShieldAlert,
  ai: Bot,
  architecture: Code2,
};

const GROUPS: NavItemDef['group'][] = ['core', 'system', 'control', 'engineering'];

export function Sidebar({
  activeView,
  onSelectView,
  language,
  activeProfile,
  conflictsCount,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const sidebarBody = (
    <div className="flex h-full flex-col bg-[#08080c]/95 backdrop-blur-xl border-e border-white/[0.07]">
      {/* Brand Lockup */}
      <div className="flex h-[68px] items-center justify-between px-4 border-b border-white/[0.06] shrink-0">
        <button
          onClick={() => {
            onSelectView('dashboard');
            onCloseMobile();
          }}
          className="flex items-center gap-3 text-start focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--accent)] rounded-lg"
        >
          <div className="relative h-9 w-9 shrink-0 overflow-hidden rounded-lg border border-white/10 bg-black">
            <img
              src="./assets/arkan-shield.jpg"
              alt="ARKAN ROOT Shield Emblem"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
          </div>
          <span className="font-display text-[17px] font-bold tracking-wide text-white whitespace-nowrap shrink-0">
            ARKAN ROOT
          </span>
        </button>

        <button
          onClick={onCloseMobile}
          aria-label={t(language, 'إغلاق القائمة', 'Close menu')}
          className="lg:hidden flex h-9 w-9 items-center justify-center rounded-lg text-zinc-400 hover:bg-white/5 hover:text-white transition-colors"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Navigation Groups */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {GROUPS.map((group) => {
          const items = NAV_ITEMS.filter((item) => item.group === group);
          return (
            <div key={group}>
              <div className="px-3 mb-1.5 text-[11px] font-medium text-zinc-500">
                {language === 'ar' ? GROUP_LABELS[group].ar : GROUP_LABELS[group].en}
              </div>
              <div className="space-y-0.5">
                {items.map((item) => {
                  const Icon = ICONS[item.id];
                  const active = activeView === item.id;
                  const showConflictCount = item.id === 'modules' && conflictsCount > 0;
                  return (
                    <button
                      key={item.id}
                      onClick={() => {
                        onSelectView(item.id);
                        onCloseMobile();
                      }}
                      className={`group flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-[13.5px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                        active
                          ? 'bg-[var(--accent-soft)] text-white border border-[var(--accent-border)]'
                          : 'text-zinc-400 border border-transparent hover:bg-white/[0.04] hover:text-zinc-100'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <Icon
                          className={`h-4 w-4 shrink-0 transition-colors ${
                            active ? 'text-[var(--accent-hover)]' : 'text-zinc-500 group-hover:text-zinc-300'
                          }`}
                        />
                        <span className="truncate">
                          {language === 'ar' ? item.labelAr : item.labelEn}
                        </span>
                      </span>
                      {showConflictCount && (
                        <span className="font-mono-tabular text-[11px] font-semibold text-amber-400 shrink-0">
                          {conflictsCount}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </nav>

      {/* Active Engine Summary */}
      <div className="p-3 border-t border-white/[0.06] shrink-0">
        <button
          onClick={() => {
            onSelectView('engine');
            onCloseMobile();
          }}
          className="w-full rounded-lg px-3 py-2.5 text-start bg-white/[0.025] hover:bg-white/[0.05] border border-white/[0.06] transition-colors"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12px] font-medium text-zinc-200 truncate">
              {activeProfile.name}
            </span>
            <span className="font-mono-tabular text-[11px] text-zinc-500 shrink-0">
              {activeProfile.id === 'none' ? t(language, 'غير مفعّل', 'Off') : activeProfile.version.split(' ')[0]}
            </span>
          </div>
          <div className="mt-1 text-[11px] text-zinc-500 truncate">
            {t(language, 'بيئة ARM64 · قاعدة محلية', 'ARM64 sandbox · Local DB')}
          </div>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-[256px] shrink-0 h-screen sticky top-0 z-20">
        {sidebarBody}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-black/75 backdrop-blur-sm"
            onClick={onCloseMobile}
          />
          <aside className="relative z-10 h-full w-[272px] max-w-[85vw]">
            {sidebarBody}
          </aside>
        </div>
      )}
    </>
  );
}
