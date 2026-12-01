import { useEffect, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import {
  HOST_PRESETS,
  NIX_MODULES,
  generateHostNixSnippet,
  type DendrixConfig,
  type NixModuleEntry,
} from './data/nixConfig';
import { Sidebar, type NavSection, type ThemeMode } from './components/Sidebar';
import { HostsView } from './components/HostsView';
import { StorageGuideView } from './components/StorageGuideView';
import { ModulesView } from './components/ModulesView';
import { FlakeView } from './components/FlakeView';
import { SecretsCiView } from './components/SecretsCiView';

const SECTION_TITLES: Record<NavSection, string> = {
  hosts: 'Hosts & Dendrix Evaluator',
  storage: 'Storage, Btrfs & Impermanence',
  modules: 'Aspect Modules',
  flake: 'Flake Inputs & Binary Caches',
  secrets: 'Secrets & CI Pipeline',
};

export function App() {
  const [theme, setTheme] = useState<ThemeMode>(() => {
    try {
      return localStorage.getItem('nix-workbench-theme') === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });
  const [activeSection, setActiveSection] = useState<NavSection>('hosts');
  const [selectedPresetId, setSelectedPresetId] = useState<string>('umbreon');
  const [config, setConfig] = useState<DendrixConfig>(HOST_PRESETS[0].dendrix);
  const [selectedModuleId, setSelectedModuleId] = useState<string>('impermanence');
  const [copiedExport, setCopiedExport] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem('nix-workbench-theme', theme);
    } catch {
      // Ignore storage errors in private frames
    }
  }, [theme]);

  const handleSelectPreset = (presetId: string) => {
    setSelectedPresetId(presetId);
    const preset = HOST_PRESETS.find((p) => p.id === presetId);
    if (preset) {
      setConfig(preset.dendrix);
    } else {
      setConfig({
        hostname: 'new-host',
        userName: 'ell',
        hasIntel: false,
        hasNvidia: false,
        isWSL: false,
        hasImpermanence: false,
        system: 'x86_64-linux',
        stateVersion: '26.11',
        homeStateVersion: '26.11',
      });
    }
  };

  const handleResetPreset = () => {
    const preset = HOST_PRESETS.find((p) => p.id === selectedPresetId);
    if (preset) {
      setConfig(preset.dendrix);
    }
  };

  const handleInspectModule = (mod: NixModuleEntry) => {
    setSelectedModuleId(mod.id);
    setActiveSection('modules');
  };

  const handleExportHostSnippet = () => {
    const snippet = generateHostNixSnippet(config);
    navigator.clipboard.writeText(snippet);
    setCopiedExport(true);
    window.setTimeout(() => setCopiedExport(false), 1600);
  };

  const featureModules = NIX_MODULES.filter((m) => m.category !== 'flake');
  const activeNixosCount = featureModules.filter(
    (m) => m.evaluate(config).active && m.classes.includes('nixos')
  ).length;
  const activeHmCount = featureModules.filter(
    (m) => m.evaluate(config).active && m.classes.includes('homeManager')
  ).length;

  return (
    <div className="min-h-screen bg-[#eff1f5] text-[#2c2e3e] dark:bg-[#181926] dark:text-[#cad3f5] flex flex-col lg:flex-row">
      <Sidebar
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        activeConfig={config}
        activeNixosCount={activeNixosCount}
        activeHmCount={activeHmCount}
        theme={theme}
        onToggleTheme={setTheme}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="px-4 sm:px-6 py-3 sm:py-4 border-b border-[#ccd0da] dark:border-[#363a4f] bg-white dark:bg-[#181926] flex items-center justify-between gap-3 sm:gap-6">
          <div className="min-w-0">
            <div className="text-xs text-[#5c5f77] dark:text-[#939ab7] flex items-center gap-1.5 truncate">
              <span className="hidden sm:inline">ell0uz/nix-config</span>
              <span className="hidden sm:inline" aria-hidden="true">/</span>
              <span className="text-[#2c2e3e] dark:text-[#cad3f5] font-medium truncate">
                {SECTION_TITLES[activeSection]}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={handleExportHostSnippet}
            className="inline-flex items-center gap-2 px-3.5 sm:px-4 py-2 min-h-[40px] rounded-md text-xs font-semibold bg-[#1e66f5] text-white hover:bg-[#1755d3] dark:bg-[#8aadf4] dark:text-[#181926] dark:hover:bg-[#7dc4e4] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#1e66f5] dark:focus-visible:outline-[#cad3f5]"
          >
            {copiedExport ? (
              <>
                <Check className="w-3.5 h-3.5" />
                Copied Host Nix
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                Export Host Nix
              </>
            )}
          </button>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-[1400px] w-full mx-auto">
          {activeSection === 'hosts' && (
            <HostsView
              selectedPresetId={selectedPresetId}
              config={config}
              onSelectPreset={handleSelectPreset}
              onUpdateConfig={setConfig}
              onResetPreset={handleResetPreset}
              onInspectModule={handleInspectModule}
            />
          )}

          {activeSection === 'storage' && (
            <StorageGuideView activeConfig={config} />
          )}

          {activeSection === 'modules' && (
            <ModulesView
              activeConfig={config}
              selectedModuleId={selectedModuleId}
              onSelectModule={setSelectedModuleId}
            />
          )}

          {activeSection === 'flake' && <FlakeView />}

          {activeSection === 'secrets' && <SecretsCiView />}
        </main>
      </div>
    </div>
  );
}

export default App;
