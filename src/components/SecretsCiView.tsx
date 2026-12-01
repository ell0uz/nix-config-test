import { AGENIX_SECRETS, CI_WORKFLOWS, HYDRA_JOBS } from '../data/nixConfig';

export function SecretsCiView() {
  return (
    <div className="space-y-8">
      {/* Agenix Secrets */}
      <section className="border border-[#ccd0da] dark:border-[#363a4f] rounded-lg bg-white dark:bg-[#24273a] overflow-hidden">
        <div className="px-5 py-4 border-b border-[#ccd0da] dark:border-[#363a4f]">
          <h2 className="text-base font-semibold text-[#2c2e3e] dark:text-[#cad3f5]">
            Agenix Encrypted Secrets
          </h2>
          <p className="text-xs text-[#5c5f77] dark:text-[#939ab7] mt-0.5">
            Defined in secrets/agenix-rules.nix; resolved from /persist on impermanent hosts
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-[#e6e9ef] dark:bg-[#1e2030] border-b border-[#ccd0da] dark:border-[#363a4f] text-xs text-[#5c5f77] dark:text-[#939ab7]">
              <tr>
                <th className="py-2.5 px-5 font-medium">Encrypted File</th>
                <th className="py-2.5 px-4 font-medium">Secret Key</th>
                <th className="py-2.5 px-4 font-medium">Permissions</th>
                <th className="py-2.5 px-5 font-medium">Downstream Consumer</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ccd0da] dark:divide-[#363a4f] text-xs">
              {AGENIX_SECRETS.map((sec) => (
                <tr key={sec.file} className="hover:bg-[#e6e9ef]/50 dark:hover:bg-[#1e2030]/60 transition-colors">
                  <td className="py-3 px-5 font-mono text-[#2c2e3e] dark:text-[#cad3f5]">{sec.file}</td>
                  <td className="py-3 px-4 font-mono text-[#1e66f5] dark:text-[#8aadf4]">
                    age.secrets.{sec.secretName}
                  </td>
                  <td className="py-3 px-4 font-mono tabular-nums text-[#4c4f69] dark:text-[#a5adcb]">
                    {sec.mode} ({sec.owner}:{sec.group})
                  </td>
                  <td className="py-3 px-5 text-[#4c4f69] dark:text-[#a5adcb]">{sec.consumer}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="px-5 py-3 bg-[#f8f9fc] dark:bg-[#181926] border-t border-[#ccd0da] dark:border-[#363a4f] text-xs">
          <span className="text-[#6c6f85] dark:text-[#8087a2]">Authorized Recipient Key: </span>
          <span className="font-mono text-[#4c4f69] dark:text-[#a5adcb] break-all">
            {AGENIX_SECRETS[0].publicKey}
          </span>
        </div>
      </section>

      {/* HydraJobs & GitHub Actions Pipeline */}
      <section className="border border-[#ccd0da] dark:border-[#363a4f] rounded-lg bg-white dark:bg-[#24273a] overflow-hidden">
        <div className="px-5 py-4 border-b border-[#ccd0da] dark:border-[#363a4f]">
          <h2 className="text-base font-semibold text-[#2c2e3e] dark:text-[#cad3f5]">
            HydraJobs &amp; GitHub Actions CI
          </h2>
          <p className="text-xs text-[#5c5f77] dark:text-[#939ab7] mt-0.5">
            Targets from modules/hydrajobs.nix evaluated via Mic92/hestia in .github/workflows/ci.yaml
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[#ccd0da] dark:divide-[#363a4f] border-b border-[#ccd0da] dark:border-[#363a4f]">
          <div className="p-4">
            <div className="text-xs font-mono font-semibold text-[#1e66f5] dark:text-[#8aadf4]">
              1. check-and-format
            </div>
            <p className="mt-1.5 text-xs text-[#4c4f69] dark:text-[#a5adcb] leading-relaxed">
              Builds .#formatter.x86_64-linux (treefmt-nix), runs nix fmt -- --ci ., and executes nix flake check.
            </p>
          </div>
          <div className="p-4">
            <div className="text-xs font-mono font-semibold text-[#1e66f5] dark:text-[#8aadf4]">
              2. eval (Hestia)
            </div>
            <p className="mt-1.5 text-xs text-[#4c4f69] dark:text-[#a5adcb] leading-relaxed">
              Evaluates .#hydraJobs with nix-eval-jobs and filters out derivations already present in upstream caches.
            </p>
          </div>
          <div className="p-4">
            <div className="text-xs font-mono font-semibold text-[#1e66f5] dark:text-[#8aadf4]">
              3. build &amp; push
            </div>
            <p className="mt-1.5 text-xs text-[#4c4f69] dark:text-[#a5adcb] leading-relaxed">
              Prefetches closures with Hestia, builds missing matrix installables, and pushes results to ell-nixos-config Cachix.
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-[#e6e9ef] dark:bg-[#1e2030] border-b border-[#ccd0da] dark:border-[#363a4f] text-xs text-[#5c5f77] dark:text-[#939ab7]">
              <tr>
                <th className="py-2.5 px-5 font-medium">Hydra Job</th>
                <th className="py-2.5 px-4 font-medium">Flake Output Target</th>
                <th className="py-2.5 px-5 font-medium">Description</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ccd0da] dark:divide-[#363a4f] text-xs">
              {HYDRA_JOBS.map((job) => (
                <tr key={job.name} className="hover:bg-[#e6e9ef]/50 dark:hover:bg-[#1e2030]/60 transition-colors">
                  <td className="py-3 px-5 font-mono font-medium text-[#2c2e3e] dark:text-[#cad3f5]">
                    {job.name}
                  </td>
                  <td className="py-3 px-4 font-mono text-[#1e66f5] dark:text-[#8aadf4]">
                    {job.target}
                  </td>
                  <td className="py-3 px-5 text-[#4c4f69] dark:text-[#a5adcb]">
                    {job.description}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* All GitHub Actions Workflows */}
      <section className="border border-[#ccd0da] dark:border-[#363a4f] rounded-lg bg-white dark:bg-[#24273a] overflow-hidden">
        <div className="px-5 py-4 border-b border-[#ccd0da] dark:border-[#363a4f]">
          <h2 className="text-base font-semibold text-[#2c2e3e] dark:text-[#cad3f5]">
            GitHub Actions Workflows ({CI_WORKFLOWS.length})
          </h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-[#e6e9ef] dark:bg-[#1e2030] border-b border-[#ccd0da] dark:border-[#363a4f] text-xs text-[#5c5f77] dark:text-[#939ab7]">
              <tr>
                <th className="py-2.5 px-5 font-medium">Workflow</th>
                <th className="py-2.5 px-4 font-medium">Trigger</th>
                <th className="py-2.5 px-5 font-medium">Purpose</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ccd0da] dark:divide-[#363a4f] text-xs">
              {CI_WORKFLOWS.map((wf) => (
                <tr key={wf.file} className="hover:bg-[#e6e9ef]/50 dark:hover:bg-[#1e2030]/60 transition-colors">
                  <td className="py-3 px-5">
                    <div className="font-medium text-[#2c2e3e] dark:text-[#cad3f5]">{wf.name}</div>
                    <div className="font-mono text-[#6c6f85] dark:text-[#8087a2] mt-0.5">{wf.file}</div>
                  </td>
                  <td className="py-3 px-4 text-[#4c4f69] dark:text-[#a5adcb] whitespace-nowrap">
                    {wf.trigger}
                  </td>
                  <td className="py-3 px-5 text-[#4c4f69] dark:text-[#a5adcb]">{wf.purpose}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Formatter & DevShell Tools */}
      <section className="border border-[#ccd0da] dark:border-[#363a4f] rounded-lg bg-white dark:bg-[#24273a] p-5">
        <h2 className="text-base font-semibold text-[#2c2e3e] dark:text-[#cad3f5]">
          Formatter &amp; DevShell Tooling
        </h2>
        <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
          <div>
            <div className="font-medium text-[#5c5f77] dark:text-[#939ab7] mb-2">
              modules/formatter.nix (treefmt)
            </div>
            <div className="font-mono text-[#2c2e3e] dark:text-[#cad3f5] leading-relaxed">
              nixfmt-rs · statix · deadnix · rumdl-check · rumdl-format · yamlfmt · shfmt · typos
            </div>
          </div>
          <div>
            <div className="font-medium text-[#5c5f77] dark:text-[#939ab7] mb-2">
              modules/devshell.nix (nix develop)
            </div>
            <div className="font-mono text-[#2c2e3e] dark:text-[#cad3f5] leading-relaxed">
              statix · deadnix · vulnix · just · cachix
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
