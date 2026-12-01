import { useState } from 'react';
import { Check, Copy, RotateCcw, Terminal, ArrowUpRight } from 'lucide-react';
import {
  COMMON_NIXOS_MODULES,
  HOST_PRESETS,
  NIX_MODULES,
  generateHostDefaultNix,
  generateHostNixSnippet,
  type DendrixConfig,
  type NixModuleEntry,
  type SystemArch,
} from '../data/nixConfig';

interface HostsViewProps {
  selectedPresetId: string;
  config: DendrixConfig;
  onSelectPreset: (presetId: string) => void;
  onUpdateConfig: (next: DendrixConfig) => void;
  onResetPreset: () => void;
  onInspectModule: (mod: NixModuleEntry) => void;
}

type CodeTab = 'matrix' | 'hosts-nix' | 'host-default';

export function HostsView({
  selectedPresetId,
  config,
  onSelectPreset,
  onUpdateConfig,
  onResetPreset,
  onInspectModule,
}: HostsViewProps) {
  const [rightTab, setRightTab] = useState<CodeTab>('matrix');
  const [matrixFilter, setMatrixFilter] = useState<'all' | 'active' | 'skipped'>('all');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const currentPreset = HOST_PRESETS.find((p) => p.id === selectedPresetId) ?? null;
  const isDirty = currentPreset
    ? JSON.stringify(currentPreset.dendrix) !== JSON.stringify(config)
    : false;

  const featureModules = NIX_MODULES.filter((m) => m.category !== 'flake');
  const evaluated = featureModules.map((mod) => ({
    mod,
    evalResult: mod.evaluate(config),
  }));

  const activeNixos = evaluated.filter(
    (e) => e.evalResult.active && e.mod.classes.includes('nixos')
  ).length;
  const activeHm = evaluated.filter(
    (e) => e.evalResult.active && e.mod.classes.includes('homeManager')
  ).length;
  const activeOverlays = evaluated.filter(
    (e) => e.evalResult.active && e.mod.classes.includes('overlay')
  ).length;

  const filteredMatrix = evaluated.filter((item) => {
    if (matrixFilter === 'active') return item.evalResult.active;
    if (matrixFilter === 'skipped') return !item.evalResult.active;
    return true;
  });

  const hostsNixCode = generateHostNixSnippet(config);
  const hostDefaultCode =
    currentPreset && !isDirty ? currentPreset.hostSource : generateHostDefaultNix(config);

  const rebuildCommand = `nh os switch ~/nix-config --hostname ${config.hostname || 'custom-host'}`;

  const handleCopy = (key: string, value: string) => {
    navigator.clipboard.writeText(value);
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey(null), 1600);
  };

  return (
    <div className="space-y-6">
      {/* Host Preset Selector & Quick Rebuild Command */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-[#ccd0da] dark:border-[#363a4f]">
        <div className="flex items-center gap-1.5 p-1 bg-[#e6e9ef] dark:bg-[#181926] border border-[#ccd0da] dark:border-[#363a4f] rounded-lg w-fit">
          {HOST_PRESETS.map((preset) => {
            const active = selectedPresetId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onSelectPreset(preset.id)}
                className={`px-3.5 py-1.5 rounded-md text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-white dark:bg-[#24273a] text-[#2c2e3e] dark:text-[#cad3f5] border border-[#bcc0cc] dark:border-[#494d64]'
                    : 'text-[#5c5f77] dark:text-[#939ab7] hover:text-[#2c2e3e] dark:hover:text-[#cad3f5] border border-transparent'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => onSelectPreset('custom')}
            className={`px-3.5 py-1.5 rounded-md text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
              selectedPresetId === 'custom'
                ? 'bg-white dark:bg-[#24273a] text-[#2c2e3e] dark:text-[#cad3f5] border border-[#bcc0cc] dark:border-[#494d64]'
                : 'text-[#5c5f77] dark:text-[#939ab7] hover:text-[#2c2e3e] dark:hover:text-[#cad3f5] border border-transparent'
            }`}
          >
            Custom Host
          </button>
        </div>

        <div className="flex items-center gap-2 flex-wrap w-full md:w-auto">
          {isDirty && (
            <button
              type="button"
              onClick={onResetPreset}
              className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-md text-xs font-medium text-[#b45309] dark:text-[#eed49f] bg-white dark:bg-[#24273a] border border-[#ccd0da] dark:border-[#494d64] hover:bg-[#e6e9ef] dark:hover:bg-[#363a4f] transition-colors whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Preset
            </button>
          )}
          <div className="inline-flex items-center gap-2 px-3 py-2 min-h-[40px] rounded-md bg-white dark:bg-[#181926] border border-[#ccd0da] dark:border-[#363a4f] text-xs font-mono text-[#4c4f69] dark:text-[#a5adcb] max-w-full">
            <Terminal className="w-3.5 h-3.5 text-[#1e66f5] dark:text-[#8aadf4] shrink-0" />
            <span className="truncate max-w-[220px] sm:max-w-xs md:max-w-md">{rebuildCommand}</span>
            <button
              type="button"
              onClick={() => handleCopy('cmd', rebuildCommand)}
              className="ml-1 text-[#5c5f77] dark:text-[#939ab7] hover:text-[#2c2e3e] dark:hover:text-[#cad3f5] transition-colors shrink-0 p-1"
              aria-label="Copy rebuild command"
            >
              {copiedKey === 'cmd' ? (
                <Check className="w-3.5 h-3.5 text-[#15803d] dark:text-[#a6da95]" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* 4-Column Flat KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 border border-[#ccd0da] dark:border-[#363a4f] rounded-lg bg-white dark:bg-[#24273a] divide-y lg:divide-y-0 lg:divide-x divide-[#ccd0da] dark:divide-[#363a4f]">
        <div className="p-4">
          <div className="text-xs text-[#5c5f77] dark:text-[#939ab7]">Active NixOS Aspects</div>
          <div className="mt-1 text-2xl font-semibold font-mono tabular-nums text-[#15803d] dark:text-[#a6da95]">
            {activeNixos}
          </div>
          <div className="mt-0.5 text-xs text-[#6c6f85] dark:text-[#8087a2]">
            + {COMMON_NIXOS_MODULES.length} common mkHost modules
          </div>
        </div>
        <div className="p-4">
          <div className="text-xs text-[#5c5f77] dark:text-[#939ab7]">Home Manager Aspects</div>
          <div className="mt-1 text-2xl font-semibold font-mono tabular-nums text-[#1e66f5] dark:text-[#8aadf4]">
            {activeHm}
          </div>
          <div className="mt-0.5 text-xs text-[#6c6f85] dark:text-[#8087a2]">
            User: {config.userName || 'ell'} · v{config.homeStateVersion}
          </div>
        </div>
        <div className="p-4">
          <div className="text-xs text-[#5c5f77] dark:text-[#939ab7]">Kernel Overlays</div>
          <div className="mt-1 text-2xl font-semibold font-mono tabular-nums text-[#2c2e3e] dark:text-[#cad3f5]">
            {activeOverlays}
          </div>
          <div className="mt-0.5 text-xs text-[#6c6f85] dark:text-[#8087a2]">
            {config.hostname === 'umbreon'
              ? 'aorus-laptop, opengigabyte'
              : 'rust-overlay, niri-flake'}
          </div>
        </div>
        <div className="p-4">
          <div className="text-xs text-[#5c5f77] dark:text-[#939ab7]">Host Environment</div>
          <div className="mt-1 text-lg font-semibold font-mono text-[#2c2e3e] dark:text-[#cad3f5] truncate">
            {config.isWSL ? 'WSL2' : 'Bare Metal'} · {config.system}
          </div>
          <div className="mt-0.5 text-xs text-[#6c6f85] dark:text-[#8087a2]">
            State {config.stateVersion} ·{' '}
            {config.hasIntel || config.hasNvidia
              ? [config.hasIntel && 'Intel', config.hasNvidia && 'NVIDIA']
                  .filter(Boolean)
                  .join(' + ')
              : 'No discrete GPU flags'}
          </div>
        </div>
      </div>

      {/* Main Split Workbench */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: Dendrix Options Editor */}
        <section className="xl:col-span-5 border border-[#ccd0da] dark:border-[#363a4f] rounded-lg bg-white dark:bg-[#24273a] overflow-hidden">
          <div className="px-5 py-4 border-b border-[#ccd0da] dark:border-[#363a4f] flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-[#2c2e3e] dark:text-[#cad3f5]">
                Dendrix Host Options
              </h2>
              <p className="text-xs text-[#5c5f77] dark:text-[#939ab7] mt-0.5">
                Typed options from modules/_lib/dendrix-options.nix
              </p>
            </div>
            <span className="text-xs font-mono text-[#6c6f85] dark:text-[#8087a2]">
              mkHost
            </span>
          </div>

          <div className="p-5 space-y-4">
            {currentPreset && (
              <p className="text-sm text-[#4c4f69] dark:text-[#a5adcb] leading-relaxed">
                {currentPreset.description}
              </p>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block">
                <span className="block text-xs font-medium text-[#4c4f69] dark:text-[#a5adcb] mb-1.5">
                  dendrix.hostname
                </span>
                <input
                  type="text"
                  value={config.hostname}
                  onChange={(e) =>
                    onUpdateConfig({ ...config, hostname: e.target.value.trim() })
                  }
                  placeholder="umbreon"
                  className="w-full px-3 py-2 rounded-md bg-[#f8f9fc] dark:bg-[#181926] border border-[#ccd0da] dark:border-[#363a4f] text-sm font-mono text-[#2c2e3e] dark:text-[#cad3f5] focus:outline-none focus:border-[#1e66f5] dark:focus:border-[#8aadf4]"
                />
              </label>

              <label className="block">
                <span className="block text-xs font-medium text-[#4c4f69] dark:text-[#a5adcb] mb-1.5">
                  dendrix.userName
                </span>
                <input
                  type="text"
                  value={config.userName}
                  onChange={(e) =>
                    onUpdateConfig({ ...config, userName: e.target.value.trim() })
                  }
                  placeholder="ell"
                  className="w-full px-3 py-2 rounded-md bg-[#f8f9fc] dark:bg-[#181926] border border-[#ccd0da] dark:border-[#363a4f] text-sm font-mono text-[#2c2e3e] dark:text-[#cad3f5] focus:outline-none focus:border-[#1e66f5] dark:focus:border-[#8aadf4]"
                />
              </label>

              <label className="block">
                <span className="block text-xs font-medium text-[#4c4f69] dark:text-[#a5adcb] mb-1.5">
                  dendrix.system
                </span>
                <select
                  value={config.system}
                  onChange={(e) =>
                    onUpdateConfig({
                      ...config,
                      system: e.target.value as SystemArch,
                    })
                  }
                  className="w-full px-3 py-2 rounded-md bg-[#f8f9fc] dark:bg-[#181926] border border-[#ccd0da] dark:border-[#363a4f] text-sm font-mono text-[#2c2e3e] dark:text-[#cad3f5] focus:outline-none focus:border-[#1e66f5] dark:focus:border-[#8aadf4]"
                >
                  <option value="x86_64-linux">x86_64-linux</option>
                  <option value="aarch64-linux">aarch64-linux</option>
                </select>
              </label>

              <div className="grid grid-cols-2 gap-2">
                <label className="block">
                  <span className="block text-xs font-medium text-[#4c4f69] dark:text-[#a5adcb] mb-1.5">
                    stateVersion
                  </span>
                  <input
                    type="text"
                    value={config.stateVersion}
                    onChange={(e) =>
                      onUpdateConfig({ ...config, stateVersion: e.target.value })
                    }
                    className="w-full px-2.5 py-2 rounded-md bg-[#f8f9fc] dark:bg-[#181926] border border-[#ccd0da] dark:border-[#363a4f] text-sm font-mono text-[#2c2e3e] dark:text-[#cad3f5] focus:outline-none focus:border-[#1e66f5] dark:focus:border-[#8aadf4]"
                  />
                </label>
                <label className="block">
                  <span className="block text-xs font-medium text-[#4c4f69] dark:text-[#a5adcb] mb-1.5">
                    homeVersion
                  </span>
                  <input
                    type="text"
                    value={config.homeStateVersion}
                    onChange={(e) =>
                      onUpdateConfig({
                        ...config,
                        homeStateVersion: e.target.value,
                      })
                    }
                    className="w-full px-2.5 py-2 rounded-md bg-[#f8f9fc] dark:bg-[#181926] border border-[#ccd0da] dark:border-[#363a4f] text-sm font-mono text-[#2c2e3e] dark:text-[#cad3f5] focus:outline-none focus:border-[#1e66f5] dark:focus:border-[#8aadf4]"
                  />
                </label>
              </div>
            </div>

            <div className="pt-2 border-t border-[#ccd0da] dark:border-[#363a4f] space-y-2.5">
              <div className="text-xs font-medium text-[#5c5f77] dark:text-[#939ab7]">
                Conditional Feature Flags
              </div>

              <label className="flex items-center justify-between gap-4 py-1.5 cursor-pointer">
                <div>
                  <div className="text-sm font-mono text-[#2c2e3e] dark:text-[#cad3f5]">dendrix.isWSL</div>
                  <div className="text-xs text-[#6c6f85] dark:text-[#8087a2]">
                    Disables boot, desktop, PipeWire, power; enables WSL sudo NOPASSWD
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={config.isWSL}
                  onChange={(e) =>
                    onUpdateConfig({ ...config, isWSL: e.target.checked })
                  }
                  className="w-4 h-4 accent-[#1e66f5] dark:accent-[#8aadf4] rounded cursor-pointer shrink-0"
                />
              </label>

              <label className="flex items-center justify-between gap-4 py-1.5 cursor-pointer">
                <div>
                  <div className="text-sm font-mono text-[#2c2e3e] dark:text-[#cad3f5]">dendrix.hasIntel</div>
                  <div className="text-xs text-[#6c6f85] dark:text-[#8087a2]">
                    Enables iHD VA-API, QSV vpl-gpu-rt, and i915.enable_guc=3
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={config.hasIntel}
                  onChange={(e) =>
                    onUpdateConfig({ ...config, hasIntel: e.target.checked })
                  }
                  className="w-4 h-4 accent-[#1e66f5] dark:accent-[#8aadf4] rounded cursor-pointer shrink-0"
                />
              </label>

              <label className="flex items-center justify-between gap-4 py-1.5 cursor-pointer">
                <div>
                  <div className="text-sm font-mono text-[#2c2e3e] dark:text-[#cad3f5]">dendrix.hasNvidia</div>
                  <div className="text-xs text-[#6c6f85] dark:text-[#8087a2]">
                    Enables NVIDIA open production driver, powerManagement, CUDA
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={config.hasNvidia}
                  onChange={(e) =>
                    onUpdateConfig({ ...config, hasNvidia: e.target.checked })
                  }
                  className="w-4 h-4 accent-[#1e66f5] dark:accent-[#8aadf4] rounded cursor-pointer shrink-0"
                />
              </label>

              <label className="flex items-center justify-between gap-4 py-1.5 cursor-pointer">
                <div>
                  <div className="text-sm font-mono text-[#2c2e3e] dark:text-[#cad3f5]">dendrix.hasImpermanence</div>
                  <div className="text-xs text-[#6c6f85] dark:text-[#8087a2]">
                    Enables Btrfs @root rollback in initrd + /persist bind mounts
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={config.hasImpermanence}
                  onChange={(e) =>
                    onUpdateConfig({ ...config, hasImpermanence: e.target.checked })
                  }
                  className="w-4 h-4 accent-[#1e66f5] dark:accent-[#8aadf4] rounded cursor-pointer shrink-0"
                />
              </label>
            </div>

            {currentPreset && (
              <div className="pt-3 border-t border-[#ccd0da] dark:border-[#363a4f]">
                <div className="text-xs font-medium text-[#5c5f77] dark:text-[#939ab7] mb-2">
                  Host Hardware &amp; Module Notes ({currentPreset.hostFilePath})
                </div>
                <ul className="space-y-1.5 text-xs text-[#4c4f69] dark:text-[#a5adcb]">
                  {currentPreset.hostSpecificNotes.map((note) => (
                    <li key={note} className="flex items-start gap-2">
                      <span className="text-[#1e66f5] dark:text-[#8aadf4] select-none">-</span>
                      <span>{note}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </section>

        {/* Right: Resolution Matrix & Generated Nix */}
        <section className="xl:col-span-7 border border-[#ccd0da] dark:border-[#363a4f] rounded-lg bg-white dark:bg-[#24273a] overflow-hidden">
          <div className="px-4 sm:px-5 py-3 border-b border-[#ccd0da] dark:border-[#363a4f] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1 bg-[#e6e9ef] dark:bg-[#181926] p-1 rounded-md border border-[#ccd0da] dark:border-[#363a4f] overflow-x-auto max-w-full">
              <button
                type="button"
                onClick={() => setRightTab('matrix')}
                className={`px-3 py-1.5 rounded text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  rightTab === 'matrix'
                    ? 'bg-white dark:bg-[#24273a] text-[#2c2e3e] dark:text-[#cad3f5]'
                    : 'text-[#5c5f77] dark:text-[#939ab7] hover:text-[#2c2e3e] dark:hover:text-[#cad3f5]'
                }`}
              >
                Aspect Resolution
              </button>
              <button
                type="button"
                onClick={() => setRightTab('hosts-nix')}
                className={`px-3 py-1.5 rounded text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  rightTab === 'hosts-nix'
                    ? 'bg-white dark:bg-[#24273a] text-[#2c2e3e] dark:text-[#cad3f5]'
                    : 'text-[#5c5f77] dark:text-[#939ab7] hover:text-[#2c2e3e] dark:hover:text-[#cad3f5]'
                }`}
              >
                modules/hosts.nix
              </button>
              <button
                type="button"
                onClick={() => setRightTab('host-default')}
                className={`px-3 py-1.5 rounded text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  rightTab === 'host-default'
                    ? 'bg-white dark:bg-[#24273a] text-[#2c2e3e] dark:text-[#cad3f5]'
                    : 'text-[#5c5f77] dark:text-[#939ab7] hover:text-[#2c2e3e] dark:hover:text-[#cad3f5]'
                }`}
              >
                _hosts/{config.hostname || 'custom'}/default.nix
              </button>
            </div>

            {rightTab === 'matrix' ? (
              <div className="flex items-center gap-1 text-xs">
                {(['all', 'active', 'skipped'] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setMatrixFilter(f)}
                    className={`px-2.5 py-1 rounded capitalize transition-colors ${
                      matrixFilter === f
                        ? 'bg-[#e6e9ef] dark:bg-[#363a4f] text-[#2c2e3e] dark:text-[#cad3f5] font-medium'
                        : 'text-[#5c5f77] dark:text-[#939ab7] hover:text-[#2c2e3e] dark:hover:text-[#cad3f5]'
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
            ) : (
              <button
                type="button"
                onClick={() =>
                  handleCopy(
                    rightTab,
                    rightTab === 'hosts-nix' ? hostsNixCode : hostDefaultCode
                  )
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium bg-[#f8f9fc] dark:bg-[#181926] border border-[#ccd0da] dark:border-[#363a4f] text-[#2c2e3e] dark:text-[#cad3f5] hover:border-[#bcc0cc] dark:hover:border-[#494d64] transition-colors whitespace-nowrap shrink-0"
              >
                {copiedKey === rightTab ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#15803d] dark:text-[#a6da95]" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    Copy Nix
                  </>
                )}
              </button>
            )}
          </div>

          {rightTab === 'matrix' ? (
            <div className="overflow-x-auto max-h-[600px] overflow-y-auto">
              <table className="w-full text-left border-collapse">
                <thead className="sticky top-0 bg-[#e6e9ef] dark:bg-[#1e2030] border-b border-[#ccd0da] dark:border-[#363a4f] text-xs text-[#5c5f77] dark:text-[#939ab7]">
                  <tr>
                    <th className="py-2.5 px-4 font-medium">Aspect</th>
                    <th className="py-2.5 px-3 font-medium">Class</th>
                    <th className="py-2.5 px-3 font-medium">Guard / Status</th>
                    <th className="py-2.5 px-4 font-medium text-right">Inspect</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ccd0da] dark:divide-[#363a4f] text-sm">
                  {filteredMatrix.map(({ mod, evalResult }) => (
                    <tr
                      key={mod.id}
                      className="hover:bg-[#e6e9ef]/50 dark:hover:bg-[#1e2030]/60 transition-colors"
                    >
                      <td className="py-2.5 px-4 align-top">
                        <div className="font-mono text-xs font-medium text-[#2c2e3e] dark:text-[#cad3f5]">
                          {mod.name}
                        </div>
                        <div className="text-xs text-[#6c6f85] dark:text-[#8087a2] mt-0.5">
                          {mod.category}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 align-top font-mono text-xs text-[#4c4f69] dark:text-[#a5adcb]">
                        {mod.classes.join(' · ')}
                      </td>
                      <td className="py-2.5 px-3 align-top">
                        <div
                          className={`text-xs font-medium ${
                            evalResult.active
                              ? 'text-[#15803d] dark:text-[#a6da95]'
                              : 'text-[#5c5f77] dark:text-[#939ab7]'
                          }`}
                        >
                          {evalResult.active ? 'Active' : 'Skipped'}
                        </div>
                        <div className="text-xs text-[#6c6f85] dark:text-[#8087a2] mt-0.5">
                          {evalResult.reason}
                        </div>
                      </td>
                      <td className="py-2.5 px-4 align-top text-right">
                        <button
                          type="button"
                          onClick={() => onInspectModule(mod)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-[#1e66f5] dark:text-[#8aadf4] hover:underline whitespace-nowrap shrink-0"
                        >
                          Source
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <pre className="p-5 text-xs font-mono leading-relaxed text-[#2c2e3e] dark:text-[#cad3f5] bg-[#f8f9fc] dark:bg-[#181926] overflow-x-auto max-h-[600px]">
              <code>
                {rightTab === 'hosts-nix' ? hostsNixCode : hostDefaultCode}
              </code>
            </pre>
          )}
        </section>
      </div>
    </div>
  );
}
