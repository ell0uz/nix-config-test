import { useState } from 'react';
import { Check, Copy, ArrowRight } from 'lucide-react';
import { FLAKE_INPUTS, SUBSTITUTERS } from '../data/nixConfig';

export function FlakeView() {
  const [copiedUrl, setCopiedUrl] = useState<string | null>(null);
  const [inputSearch, setInputSearch] = useState('');

  const filteredInputs = FLAKE_INPUTS.filter(
    (inp) =>
      inp.name.toLowerCase().includes(inputSearch.toLowerCase()) ||
      inp.purpose.toLowerCase().includes(inputSearch.toLowerCase()) ||
      inp.url.toLowerCase().includes(inputSearch.toLowerCase())
  );

  const handleCopy = (val: string) => {
    navigator.clipboard.writeText(val);
    setCopiedUrl(val);
    window.setTimeout(() => setCopiedUrl(null), 1600);
  };

  return (
    <div className="space-y-8">
      {/* Dendritic Flake Pipeline */}
      <section className="border border-[#ccd0da] dark:border-[#363a4f] rounded-lg bg-white dark:bg-[#24273a] p-5">
        <h2 className="text-base font-semibold text-[#2c2e3e] dark:text-[#cad3f5]">
          Dendritic Flake Evaluation Pipeline
        </h2>
        <p className="text-xs text-[#5c5f77] dark:text-[#939ab7] mt-1">
          How flake.nix composes flake-parts, import-tree, and mkHost into system closures
        </p>

        <div className="mt-4 grid grid-cols-1 md:grid-cols-4 gap-3">
          {[
            {
              step: '01. flake.nix',
              detail: `Declares ${FLAKE_INPUTS.length} inputs, nixConfig substituters, and calls flake-parts.lib.mkFlake`,
            },
            {
              step: '02. import-tree',
              detail: 'Auto-discovers every .nix file under ./modules while skipping _-prefixed dirs',
            },
            {
              step: '03. Aspect Classes',
              detail: 'Features register flake.modules.nixos.* and flake.modules.homeManager.*',
            },
            {
              step: '04. mkHost',
              detail: 'Merges common modules, all aspects, overlays, and dendrix host flags',
            },
          ].map((stage, idx) => (
            <div
              key={stage.step}
              className="p-3.5 rounded-md bg-[#f8f9fc] dark:bg-[#181926] border border-[#ccd0da] dark:border-[#363a4f] flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between text-xs font-mono font-semibold text-[#1e66f5] dark:text-[#8aadf4]">
                  <span>{stage.step}</span>
                  {idx < 3 && (
                    <ArrowRight className="w-3.5 h-3.5 text-[#6c6f85] dark:text-[#8087a2] hidden md:block" />
                  )}
                </div>
                <p className="mt-2 text-xs text-[#4c4f69] dark:text-[#a5adcb] leading-relaxed">
                  {stage.detail}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Flake Inputs Table */}
      <section className="border border-[#ccd0da] dark:border-[#363a4f] rounded-lg bg-white dark:bg-[#24273a] overflow-hidden">
        <div className="px-5 py-4 border-b border-[#ccd0da] dark:border-[#363a4f] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-[#2c2e3e] dark:text-[#cad3f5]">
              Flake Inputs ({filteredInputs.length})
            </h2>
            <p className="text-xs text-[#5c5f77] dark:text-[#939ab7] mt-0.5">
              Upstream sources and nixpkgs follows wiring from flake.nix
            </p>
          </div>
          <input
            type="search"
            value={inputSearch}
            onChange={(e) => setInputSearch(e.target.value)}
            placeholder="Filter inputs..."
            className="px-3 py-2 sm:py-1.5 rounded-md bg-[#f8f9fc] dark:bg-[#181926] border border-[#ccd0da] dark:border-[#363a4f] text-xs text-[#2c2e3e] dark:text-[#cad3f5] placeholder:text-[#6c6f85] dark:placeholder:text-[#8087a2] focus:outline-none focus:border-[#1e66f5] dark:focus:border-[#8aadf4] w-full sm:w-auto sm:min-w-[220px]"
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-[#e6e9ef] dark:bg-[#1e2030] border-b border-[#ccd0da] dark:border-[#363a4f] text-xs text-[#5c5f77] dark:text-[#939ab7]">
              <tr>
                <th className="py-2.5 px-5 font-medium">Input</th>
                <th className="py-2.5 px-4 font-medium">Source URL</th>
                <th className="py-2.5 px-4 font-medium">Follows</th>
                <th className="py-2.5 px-5 font-medium">Role</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ccd0da] dark:divide-[#363a4f] text-xs">
              {filteredInputs.map((inp) => (
                <tr key={inp.name} className="hover:bg-[#e6e9ef]/50 dark:hover:bg-[#1e2030]/60 transition-colors">
                  <td className="py-2.5 px-5 font-mono font-medium text-[#2c2e3e] dark:text-[#cad3f5] whitespace-nowrap">
                    {inp.name}
                  </td>
                  <td className="py-2.5 px-4 font-mono text-[#1e66f5] dark:text-[#8aadf4]">
                    {inp.url}
                  </td>
                  <td className="py-2.5 px-4 font-mono text-[#4c4f69] dark:text-[#a5adcb] whitespace-nowrap">
                    {inp.follows ?? 'independent'}
                  </td>
                  <td className="py-2.5 px-5 text-[#4c4f69] dark:text-[#a5adcb]">{inp.purpose}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Binary Caches & Substituters */}
      <section className="border border-[#ccd0da] dark:border-[#363a4f] rounded-lg bg-white dark:bg-[#24273a] overflow-hidden">
        <div className="px-5 py-4 border-b border-[#ccd0da] dark:border-[#363a4f]">
          <h2 className="text-base font-semibold text-[#2c2e3e] dark:text-[#cad3f5]">
            Binary Cache Substituters ({SUBSTITUTERS.length})
          </h2>
          <p className="text-xs text-[#5c5f77] dark:text-[#939ab7] mt-0.5">
            Configured in both flake.nix nixConfig and modules/features/core/nix-settings.nix
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-[#e6e9ef] dark:bg-[#1e2030] border-b border-[#ccd0da] dark:border-[#363a4f] text-xs text-[#5c5f77] dark:text-[#939ab7]">
              <tr>
                <th className="py-2.5 px-5 font-medium">Substituter URL</th>
                <th className="py-2.5 px-4 font-medium text-right">Priority</th>
                <th className="py-2.5 px-4 font-medium">Trusted Public Key</th>
                <th className="py-2.5 px-5 font-medium text-right">Copy Key</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ccd0da] dark:divide-[#363a4f] text-xs">
              {SUBSTITUTERS.map((sub) => (
                <tr key={sub.url} className="hover:bg-[#e6e9ef]/50 dark:hover:bg-[#1e2030]/60 transition-colors">
                  <td className="py-2.5 px-5">
                    <div className="font-mono text-[#2c2e3e] dark:text-[#cad3f5]">{sub.url}</div>
                    <div className="text-[#6c6f85] dark:text-[#8087a2] mt-0.5">{sub.note}</div>
                  </td>
                  <td className="py-2.5 px-4 font-mono tabular-nums text-right text-[#15803d] dark:text-[#a6da95]">
                    {sub.priority}
                  </td>
                  <td className="py-2.5 px-4 font-mono text-[#5c5f77] dark:text-[#939ab7] max-w-xs truncate">
                    {sub.publicKey}
                  </td>
                  <td className="py-2.5 px-5 text-right">
                    <button
                      type="button"
                      onClick={() => handleCopy(sub.publicKey)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#f8f9fc] dark:bg-[#181926] border border-[#ccd0da] dark:border-[#363a4f] text-[#2c2e3e] dark:text-[#cad3f5] hover:border-[#bcc0cc] dark:hover:border-[#494d64] transition-colors"
                    >
                      {copiedUrl === sub.publicKey ? (
                        <>
                          <Check className="w-3 h-3 text-[#15803d] dark:text-[#a6da95]" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          Key
                        </>
                      )}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
