import { useState } from 'react';
import { Check, Copy, Search } from 'lucide-react';
import {
  NIX_MODULES,
  type DendrixConfig,
  type ModuleCategory,
  type ModuleClass,
  type NixModuleEntry,
} from '../data/nixConfig';

interface ModulesViewProps {
  activeConfig: DendrixConfig;
  selectedModuleId: string;
  onSelectModule: (id: string) => void;
}

const CATEGORIES: Array<{ id: 'all' | ModuleCategory; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'core', label: 'Core' },
  { id: 'desktop', label: 'Desktop' },
  { id: 'hardware', label: 'Hardware' },
  { id: 'dev', label: 'Dev' },
  { id: 'apps', label: 'Apps' },
  { id: 'security', label: 'Security' },
  { id: 'overlays', label: 'Overlays' },
  { id: 'flake', label: 'Flake' },
];

const CLASSES: Array<{ id: 'all' | ModuleClass; label: string }> = [
  { id: 'all', label: 'All Classes' },
  { id: 'nixos', label: 'NixOS' },
  { id: 'homeManager', label: 'Home Manager' },
  { id: 'overlay', label: 'Overlay' },
  { id: 'flake', label: 'Flake' },
];

export function ModulesView({
  activeConfig,
  selectedModuleId,
  onSelectModule,
}: ModulesViewProps) {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<'all' | ModuleCategory>('all');
  const [modClass, setModClass] = useState<'all' | ModuleClass>('all');
  const [copied, setCopied] = useState(false);

  const filtered = NIX_MODULES.filter((mod) => {
    if (category !== 'all' && mod.category !== category) return false;
    if (modClass !== 'all' && !mod.classes.includes(modClass)) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        mod.name.toLowerCase().includes(q) ||
        mod.filePath.toLowerCase().includes(q) ||
        mod.summary.toLowerCase().includes(q) ||
        mod.packages.some((p) => p.toLowerCase().includes(q))
      );
    }
    return true;
  });

  const selectedModule: NixModuleEntry =
    filtered.find((m) => m.id === selectedModuleId) ??
    NIX_MODULES.find((m) => m.id === selectedModuleId) ??
    filtered[0] ??
    NIX_MODULES[0];

  const evaluation = selectedModule.evaluate(activeConfig);

  const handleCopy = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  return (
    <div className="space-y-6">
      {/* Filter Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-[#ccd0da] dark:border-[#363a4f]">
        <div className="flex items-center gap-1 p-1 bg-[#e6e9ef] dark:bg-[#181926] border border-[#ccd0da] dark:border-[#363a4f] rounded-lg overflow-x-auto">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategory(cat.id)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                category === cat.id
                  ? 'bg-white dark:bg-[#24273a] text-[#2c2e3e] dark:text-[#cad3f5] border border-[#bcc0cc] dark:border-[#494d64]'
                  : 'text-[#5c5f77] dark:text-[#939ab7] hover:text-[#2c2e3e] dark:hover:text-[#cad3f5] border border-transparent'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <select
            value={modClass}
            onChange={(e) => setModClass(e.target.value as 'all' | ModuleClass)}
            aria-label="Filter by module class"
            className="px-3 py-2 rounded-md bg-white dark:bg-[#181926] border border-[#ccd0da] dark:border-[#363a4f] text-xs font-medium text-[#2c2e3e] dark:text-[#cad3f5] focus:outline-none focus:border-[#1e66f5] dark:focus:border-[#8aadf4]"
          >
            {CLASSES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>

          <div className="relative w-full sm:w-auto sm:min-w-[240px]">
            <Search className="w-3.5 h-3.5 text-[#6c6f85] dark:text-[#8087a2] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter modules or packages..."
              className="w-full pl-8 pr-3 py-2 rounded-md bg-white dark:bg-[#181926] border border-[#ccd0da] dark:border-[#363a4f] text-xs text-[#2c2e3e] dark:text-[#cad3f5] placeholder:text-[#6c6f85] dark:placeholder:text-[#8087a2] focus:outline-none focus:border-[#1e66f5] dark:focus:border-[#8aadf4]"
            />
          </div>
        </div>
      </div>

      {/* Master-Detail Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 border border-[#ccd0da] dark:border-[#363a4f] rounded-lg bg-white dark:bg-[#24273a] overflow-hidden">
          <div className="px-4 py-3 border-b border-[#ccd0da] dark:border-[#363a4f] flex items-center justify-between text-xs text-[#5c5f77] dark:text-[#939ab7]">
            <span>Discovered via import-tree</span>
            <span className="font-mono tabular-nums">
              {filtered.length} / {NIX_MODULES.length}
            </span>
          </div>

          {filtered.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-sm text-[#4c4f69] dark:text-[#a5adcb]">
                No modules match the current filter.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setCategory('all');
                  setModClass('all');
                }}
                className="mt-3 px-3.5 py-1.5 rounded-md text-xs font-medium bg-[#f8f9fc] dark:bg-[#181926] border border-[#ccd0da] dark:border-[#363a4f] text-[#2c2e3e] dark:text-[#cad3f5] hover:border-[#bcc0cc] dark:hover:border-[#494d64]"
              >
                Clear Filters
              </button>
            </div>
          ) : (
            <div className="divide-y divide-[#ccd0da] dark:divide-[#363a4f] max-h-[620px] overflow-y-auto">
              {filtered.map((mod) => {
                const isSelected = mod.id === selectedModule.id;
                const res = mod.evaluate(activeConfig);
                return (
                  <button
                    key={mod.id}
                    type="button"
                    onClick={() => onSelectModule(mod.id)}
                    className={`w-full text-left px-4 py-3 transition-colors block ${
                      isSelected
                        ? 'bg-[#e6e9ef] dark:bg-[#363a4f]/60'
                        : 'hover:bg-[#f8f9fc] dark:hover:bg-[#1e2030]/60'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-sm font-medium text-[#2c2e3e] dark:text-[#cad3f5] truncate">
                        {mod.name}
                      </span>
                      <span
                        className={`text-xs font-medium shrink-0 ${
                          res.active
                            ? 'text-[#15803d] dark:text-[#a6da95]'
                            : 'text-[#6c6f85] dark:text-[#8087a2]'
                        }`}
                      >
                        {res.active ? 'Active' : 'Skipped'}
                      </span>
                    </div>
                    <div className="mt-1 text-xs text-[#5c5f77] dark:text-[#939ab7] flex items-center gap-1.5 truncate">
                      <span>{mod.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono truncate">{mod.classes.join(', ')}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Detail Inspector */}
        <div className="lg:col-span-7 border border-[#ccd0da] dark:border-[#363a4f] rounded-lg bg-white dark:bg-[#24273a] overflow-hidden">
          <div className="px-5 py-4 border-b border-[#ccd0da] dark:border-[#363a4f] flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0">
              <div className="text-xs font-mono text-[#5c5f77] dark:text-[#939ab7] truncate">
                {selectedModule.filePath}
              </div>
              <h2 className="mt-1 text-lg font-semibold text-[#2c2e3e] dark:text-[#cad3f5]">
                {selectedModule.name}
              </h2>
            </div>

            <button
              type="button"
              onClick={() => handleCopy(selectedModule.source)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium bg-[#f8f9fc] dark:bg-[#181926] border border-[#ccd0da] dark:border-[#363a4f] text-[#2c2e3e] dark:text-[#cad3f5] hover:border-[#bcc0cc] dark:hover:border-[#494d64] transition-colors whitespace-nowrap shrink-0"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#15803d] dark:text-[#a6da95]" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  Copy Module
                </>
              )}
            </button>
          </div>

          <div className="p-5 space-y-4 border-b border-[#ccd0da] dark:border-[#363a4f]">
            <p className="text-sm text-[#4c4f69] dark:text-[#a5adcb] leading-relaxed">
              {selectedModule.summary}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <div className="text-[#6c6f85] dark:text-[#8087a2]">
                  Evaluation on {activeConfig.hostname || 'custom'}
                </div>
                <div
                  className={`mt-1 font-medium ${
                    evaluation.active
                      ? 'text-[#15803d] dark:text-[#a6da95]'
                      : 'text-[#b45309] dark:text-[#eed49f]'
                  }`}
                >
                  {evaluation.active ? 'Enabled' : 'Inactive'} — {evaluation.reason}
                </div>
              </div>

              <div>
                <div className="text-[#6c6f85] dark:text-[#8087a2]">Dendrix Condition</div>
                <div className="mt-1 font-mono text-[#2c2e3e] dark:text-[#cad3f5]">
                  {selectedModule.conditionLabel}
                </div>
              </div>

              <div>
                <div className="text-[#6c6f85] dark:text-[#8087a2]">Packages &amp; Programs</div>
                <div className="mt-1 font-mono text-[#2c2e3e] dark:text-[#cad3f5]">
                  {selectedModule.packages.length > 0
                    ? selectedModule.packages.join(' · ')
                    : 'None'}
                </div>
              </div>

              <div>
                <div className="text-[#6c6f85] dark:text-[#8087a2]">Flake Inputs Referenced</div>
                <div className="mt-1 font-mono text-[#2c2e3e] dark:text-[#cad3f5]">
                  {selectedModule.inputsUsed.length > 0
                    ? selectedModule.inputsUsed.join(' · ')
                    : 'nixpkgs (implicit)'}
                </div>
              </div>
            </div>
          </div>

          <pre className="p-5 text-xs font-mono leading-relaxed text-[#2c2e3e] dark:text-[#cad3f5] bg-[#f8f9fc] dark:bg-[#181926] overflow-x-auto max-h-[440px]">
            <code>{selectedModule.source}</code>
          </pre>
        </div>
      </div>
    </div>
  );
}
