import { HardDrive, Layers, Server, Package, ShieldCheck, Snowflake, Sun, Moon } from 'lucide-react';
import type { DendrixConfig } from '../data/nixConfig';

export type NavSection = 'hosts' | 'storage' | 'modules' | 'flake' | 'secrets';
export type ThemeMode = 'light' | 'dark';

interface SidebarProps {
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  activeConfig: DendrixConfig;
  activeNixosCount: number;
  activeHmCount: number;
  theme: ThemeMode;
  onToggleTheme: (mode: ThemeMode) => void;
}

const NAV_ITEMS: Array<{
  id: NavSection;
  label: string;
  shortLabel: string;
  icon: typeof Server;
}> = [
  { id: 'hosts', label: 'Hosts & Evaluator', shortLabel: 'Hosts', icon: Server },
  { id: 'storage', label: 'Storage & Impermanence', shortLabel: 'Storage', icon: HardDrive },
  { id: 'modules', label: 'Aspect Modules', shortLabel: 'Modules', icon: Layers },
  { id: 'flake', label: 'Flake & Caches', shortLabel: 'Flake', icon: Package },
  { id: 'secrets', label: 'Secrets & CI', shortLabel: 'Secrets & CI', icon: ShieldCheck },
];

export function Sidebar({
  activeSection,
  onSelectSection,
  activeConfig,
  activeNixosCount,
  activeHmCount,
  theme,
  onToggleTheme,
}: SidebarProps) {
  return (
    <aside className="w-full lg:w-64 shrink-0 border-b lg:border-b-0 lg:border-r border-[#ccd0da] dark:border-[#363a4f] bg-white dark:bg-[#181926] flex flex-col justify-between">
      <div>
        <div className="px-4 sm:px-5 py-3.5 lg:py-5 border-b border-[#ccd0da] dark:border-[#363a4f] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-md bg-[#eff1f5] dark:bg-[#24273a] border border-[#ccd0da] dark:border-[#363a4f] flex items-center justify-center text-[#1e66f5] dark:text-[#8aadf4] shrink-0">
              <Snowflake className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-semibold text-[#2c2e3e] dark:text-[#cad3f5] truncate">
                ell0uz/nix-config
              </div>
              <div className="text-xs text-[#5c5f77] dark:text-[#939ab7] truncate">
                Flake-Parts · Dendrix
              </div>
            </div>
          </div>

          {/* Compact mobile theme switch */}
          <button
            type="button"
            onClick={() => onToggleTheme(theme === 'light' ? 'dark' : 'light')}
            className="lg:hidden inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-md bg-[#eff1f5] dark:bg-[#24273a] border border-[#ccd0da] dark:border-[#363a4f] text-xs font-medium text-[#2c2e3e] dark:text-[#cad3f5] shrink-0"
            aria-label={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
          >
            {theme === 'light' ? (
              <>
                <Moon className="w-3.5 h-3.5" />
                <span>Dark</span>
              </>
            ) : (
              <>
                <Sun className="w-3.5 h-3.5" />
                <span>Light</span>
              </>
            )}
          </button>
        </div>

        <nav
          className="px-3 py-2 lg:p-3 flex lg:flex-col gap-1.5 lg:gap-1 overflow-x-auto"
          aria-label="Primary navigation"
        >
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectSection(item.id)}
                className={`flex items-center gap-2 lg:gap-2.5 px-3 py-2.5 min-h-[42px] rounded-md text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 text-left focus-visible:outline-2 focus-visible:outline-[#1e66f5] dark:focus-visible:outline-[#8aadf4] ${
                  isActive
                    ? 'bg-[#eff1f5] dark:bg-[#24273a] text-[#2c2e3e] dark:text-[#cad3f5] border border-[#bcc0cc] dark:border-[#494d64]'
                    : 'text-[#4c4f69] dark:text-[#a5adcb] hover:text-[#2c2e3e] dark:hover:text-[#cad3f5] hover:bg-[#eff1f5]/70 dark:hover:bg-[#1e2030] border border-transparent'
                }`}
              >
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    isActive
                      ? 'text-[#1e66f5] dark:text-[#8aadf4]'
                      : 'text-[#6c6f85] dark:text-[#8087a2]'
                  }`}
                />
                <span className="lg:hidden">{item.shortLabel}</span>
                <span className="hidden lg:inline">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <div className="hidden lg:block p-4 border-t border-[#ccd0da] dark:border-[#363a4f] bg-[#f8f9fc] dark:bg-[#1e2030]/50 space-y-4">
        {/* Desktop Theme Switcher */}
        <div>
          <div className="text-xs font-medium text-[#5c5f77] dark:text-[#939ab7] mb-2">
            Appearance
          </div>
          <div className="grid grid-cols-2 gap-1 p-1 rounded-md bg-[#eff1f5] dark:bg-[#181926] border border-[#ccd0da] dark:border-[#363a4f]">
            <button
              type="button"
              onClick={() => onToggleTheme('light')}
              className={`inline-flex items-center justify-center gap-1.5 py-1.5 px-2 rounded text-xs font-medium transition-colors whitespace-nowrap ${
                theme === 'light'
                  ? 'bg-white text-[#2c2e3e] border border-[#bcc0cc]'
                  : 'text-[#5c5f77] dark:text-[#939ab7] hover:text-[#2c2e3e] dark:hover:text-[#cad3f5] border border-transparent'
              }`}
            >
              <Sun className="w-3.5 h-3.5" />
              Light
            </button>
            <button
              type="button"
              onClick={() => onToggleTheme('dark')}
              className={`inline-flex items-center justify-center gap-1.5 py-1.5 px-2 rounded text-xs font-medium transition-colors whitespace-nowrap ${
                theme === 'dark'
                  ? 'bg-[#24273a] text-[#cad3f5] border border-[#494d64]'
                  : 'text-[#5c5f77] dark:text-[#939ab7] hover:text-[#2c2e3e] dark:hover:text-[#cad3f5] border border-transparent'
              }`}
            >
              <Moon className="w-3.5 h-3.5" />
              Dark
            </button>
          </div>
        </div>

        {/* Active Host Summary */}
        <div className="pt-3 border-t border-[#ccd0da] dark:border-[#363a4f]">
          <div className="text-xs font-medium text-[#5c5f77] dark:text-[#939ab7] mb-2">
            Active Evaluation Target
          </div>
          <div className="space-y-1.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-[#6c6f85] dark:text-[#8087a2]">Host</span>
              <span className="font-mono text-[#2c2e3e] dark:text-[#cad3f5] font-medium">
                {activeConfig.hostname || 'custom-host'}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#6c6f85] dark:text-[#8087a2]">System</span>
              <span className="font-mono text-[#4c4f69] dark:text-[#a5adcb]">
                {activeConfig.system}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#6c6f85] dark:text-[#8087a2]">NixOS Modules</span>
              <span className="font-mono tabular-nums text-[#15803d] dark:text-[#a6da95]">
                {activeNixosCount} active
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#6c6f85] dark:text-[#8087a2]">Home Manager</span>
              <span className="font-mono tabular-nums text-[#1e66f5] dark:text-[#8aadf4]">
                {activeHmCount} active
              </span>
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
}
