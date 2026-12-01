import { useState } from 'react';
import { Check, Copy, AlertTriangle, KeyRound } from 'lucide-react';
import {
  BOOT_STAGES,
  BTRFS_SUBVOLUMES,
  PERSISTED_HOME_PATHS,
  PERSISTED_SYSTEM_PATHS,
  generateDiskoSnippet,
  generateManualSetupCommands,
  type DendrixConfig,
} from '../data/nixConfig';

interface StorageGuideViewProps {
  activeConfig: DendrixConfig;
}

type SetupMode = 'manual' | 'disko';
type PersistTab = 'system' | 'home';

export function StorageGuideView({ activeConfig }: StorageGuideViewProps) {
  const [setupMode, setSetupMode] = useState<SetupMode>('disko');
  const [device, setDevice] = useState('/dev/nvme0n1');
  const [swapSize, setSwapSize] = useState('32G');
  const [mapperName, setMapperName] = useState('cryptroot');
  const [activeStageId, setActiveStageId] = useState(BOOT_STAGES[0].id);
  const [persistTab, setPersistTab] = useState<PersistTab>('system');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const userName = activeConfig.userName || 'ell';

  const activeStage =
    BOOT_STAGES.find((s) => s.id === activeStageId) ?? BOOT_STAGES[0];

  const manualScript = generateManualSetupCommands({
    device,
    swapSize,
    mapperName,
    userName,
  });

  const diskoScript = generateDiskoSnippet({
    device,
    swapSize,
    mapperName,
  });

  const sshSetupSnippet = `# Place your SSH key on the Live ISO BEFORE running nixos-install (no nixos-enter needed):
sudo mkdir -p /mnt/persist/home/${userName}/.ssh
sudo cp /path/to/id_ed25519 /mnt/persist/home/${userName}/.ssh/id_ed25519
sudo chmod 700 /mnt/persist/home/${userName}/.ssh
sudo chmod 600 /mnt/persist/home/${userName}/.ssh/id_ed25519
sudo chown -R 1000:100 /mnt/persist/home/${userName}`;

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    window.setTimeout(() => setCopiedId(null), 1600);
  };

  const isNvme = device.includes('nvme') || device.includes('mmcblk');
  const part1 = isNvme ? `${device}p1` : `${device}1`;
  const part2 = isNvme ? `${device}p2` : `${device}2`;

  return (
    <div className="space-y-8">
      {/* Interactive Target Disk Parameters */}
      <section className="border border-[#ccd0da] dark:border-[#363a4f] rounded-lg bg-white dark:bg-[#24273a] p-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-[#ccd0da] dark:border-[#363a4f]">
          <div>
            <h2 className="text-base font-semibold text-[#2c2e3e] dark:text-[#cad3f5]">
              Btrfs + LUKS2 + Impermanence Blueprint
            </h2>
            <p className="text-xs text-[#5c5f77] dark:text-[#939ab7] mt-1">
              Every boot resets @root to @root-blank in initrd, while /nix, /persist, /var/log, and /.swapvol survive intact.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:flex items-center gap-1 p-1 bg-[#e6e9ef] dark:bg-[#181926] border border-[#ccd0da] dark:border-[#363a4f] rounded-lg w-full sm:w-fit shrink-0">
            <button
              type="button"
              onClick={() => setSetupMode('manual')}
              className={`px-3 py-2 sm:py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                setupMode === 'manual'
                  ? 'bg-white dark:bg-[#24273a] text-[#2c2e3e] dark:text-[#cad3f5] border border-[#bcc0cc] dark:border-[#494d64]'
                  : 'text-[#5c5f77] dark:text-[#939ab7] hover:text-[#2c2e3e] dark:hover:text-[#cad3f5] border border-transparent'
              }`}
            >
              Manual cfdisk + Btrfs
            </button>
            <button
              type="button"
              onClick={() => setSetupMode('disko')}
              className={`px-3 py-2 sm:py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                setupMode === 'disko'
                  ? 'bg-white dark:bg-[#24273a] text-[#2c2e3e] dark:text-[#cad3f5] border border-[#bcc0cc] dark:border-[#494d64]'
                  : 'text-[#5c5f77] dark:text-[#939ab7] hover:text-[#2c2e3e] dark:hover:text-[#cad3f5] border border-transparent'
              }`}
            >
              Disko Declarative
            </button>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-4">
          <label className="block">
            <span className="block text-xs font-medium text-[#4c4f69] dark:text-[#a5adcb] mb-1.5">
              Target Block Device
            </span>
            <input
              type="text"
              value={device}
              onChange={(e) => setDevice(e.target.value.trim() || '/dev/nvme0n1')}
              className="w-full px-3 py-2.5 sm:py-2 rounded-md bg-[#f8f9fc] dark:bg-[#181926] border border-[#ccd0da] dark:border-[#363a4f] text-xs font-mono text-[#2c2e3e] dark:text-[#cad3f5] focus:outline-none focus:border-[#1e66f5] dark:focus:border-[#8aadf4]"
            />
          </label>

          <label className="block">
            <span className="block text-xs font-medium text-[#4c4f69] dark:text-[#a5adcb] mb-1.5">
              LUKS Mapper Name
            </span>
            <input
              type="text"
              value={mapperName}
              onChange={(e) => setMapperName(e.target.value.trim() || 'cryptroot')}
              className="w-full px-3 py-2.5 sm:py-2 rounded-md bg-[#f8f9fc] dark:bg-[#181926] border border-[#ccd0da] dark:border-[#363a4f] text-xs font-mono text-[#2c2e3e] dark:text-[#cad3f5] focus:outline-none focus:border-[#1e66f5] dark:focus:border-[#8aadf4]"
            />
          </label>

          <label className="block">
            <span className="block text-xs font-medium text-[#4c4f69] dark:text-[#a5adcb] mb-1.5">
              Swapfile Size (Hibernation)
            </span>
            <select
              value={swapSize}
              onChange={(e) => setSwapSize(e.target.value)}
              className="w-full px-3 py-2.5 sm:py-2 rounded-md bg-[#f8f9fc] dark:bg-[#181926] border border-[#ccd0da] dark:border-[#363a4f] text-xs font-mono text-[#2c2e3e] dark:text-[#cad3f5] focus:outline-none focus:border-[#1e66f5] dark:focus:border-[#8aadf4]"
            >
              <option value="16G">16G (16 GB RAM)</option>
              <option value="24G">24G (24 GB RAM)</option>
              <option value="32G">32G (32 GB RAM)</option>
              <option value="64G">64G (64 GB RAM)</option>
            </select>
          </label>
        </div>

        {/* Physical Partition Map Strip */}
        <div className="mt-5 grid grid-cols-1 md:grid-cols-12 border border-[#ccd0da] dark:border-[#363a4f] rounded-md overflow-hidden bg-[#f8f9fc] dark:bg-[#181926] divide-y md:divide-y-0 md:divide-x divide-[#ccd0da] dark:divide-[#363a4f]">
          <div className="md:col-span-3 p-3.5">
            <div className="text-xs font-mono text-[#1e66f5] dark:text-[#8aadf4]">{part1} · 1G</div>
            <div className="mt-1 text-xs font-medium text-[#2c2e3e] dark:text-[#cad3f5]">
              EFI System Partition (EF00)
            </div>
            <div className="mt-0.5 text-xs text-[#6c6f85] dark:text-[#8087a2]">
              FAT32 unencrypted · mounted at /boot
            </div>
          </div>
          <div className="md:col-span-9 p-3.5">
            <div className="text-xs font-mono text-[#15803d] dark:text-[#a6da95]">
              {part2} · Remaining Space → /dev/mapper/{mapperName}
            </div>
            <div className="mt-1 text-xs font-medium text-[#2c2e3e] dark:text-[#cad3f5]">
              LUKS2 Encrypted Container → Single Btrfs Pool
            </div>
            <div className="mt-0.5 text-xs text-[#6c6f85] dark:text-[#8087a2] font-mono">
              @root (/) · @root-blank (ro) · @nix (/nix) · @persist (/persist) · @log (/var/log) · @swap ({swapSize} swapfile)
            </div>
          </div>
        </div>
      </section>

      {/* Live Setup Walkthrough & Boot Lifecycle Stepper */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <section className="xl:col-span-7 border border-[#ccd0da] dark:border-[#363a4f] rounded-lg bg-white dark:bg-[#24273a] overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[#ccd0da] dark:border-[#363a4f] flex items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-[#2c2e3e] dark:text-[#cad3f5]">
                {setupMode === 'manual'
                  ? 'Manual cfdisk + Btrfs Live ISO Commands'
                  : 'Disko Automated Partitioning Reference'}
              </h2>
              <p className="text-xs text-[#5c5f77] dark:text-[#939ab7] mt-0.5">
                {setupMode === 'manual'
                  ? 'Exact commands matching modules/disko.nix and modules/_hosts/umbreon/default.nix'
                  : 'Declarative disk setup defined in modules/disko.nix (flake.diskoConfigurations.umbreon)'}
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                handleCopy('setup', setupMode === 'manual' ? manualScript : diskoScript)
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium bg-[#f8f9fc] dark:bg-[#181926] border border-[#ccd0da] dark:border-[#363a4f] text-[#2c2e3e] dark:text-[#cad3f5] hover:border-[#bcc0cc] dark:hover:border-[#494d64] transition-colors whitespace-nowrap shrink-0"
            >
              {copiedId === 'setup' ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#15803d] dark:text-[#a6da95]" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  Copy Commands
                </>
              )}
            </button>
          </div>

          <pre className="p-5 text-xs font-mono leading-relaxed text-[#2c2e3e] dark:text-[#cad3f5] bg-[#f8f9fc] dark:bg-[#181926] overflow-x-auto max-h-[540px]">
            <code>{setupMode === 'manual' ? manualScript : diskoScript}</code>
          </pre>
        </section>

        {/* Boot Lifecycle Stepper: What Happens Where */}
        <section className="xl:col-span-5 border border-[#ccd0da] dark:border-[#363a4f] rounded-lg bg-white dark:bg-[#24273a] overflow-hidden">
          <div className="px-5 py-4 border-b border-[#ccd0da] dark:border-[#363a4f]">
            <h2 className="text-base font-semibold text-[#2c2e3e] dark:text-[#cad3f5]">
              What Happens Where on Every Boot
            </h2>
            <p className="text-xs text-[#5c5f77] dark:text-[#939ab7] mt-0.5">
              Select a stage to inspect active mounts and initrd ordering
            </p>
          </div>

          <div className="grid grid-cols-4 border-b border-[#ccd0da] dark:border-[#363a4f] bg-[#e6e9ef] dark:bg-[#181926] divide-x divide-[#ccd0da] dark:divide-[#363a4f]">
            {BOOT_STAGES.map((stage) => {
              const active = stage.id === activeStage.id;
              return (
                <button
                  key={stage.id}
                  type="button"
                  onClick={() => setActiveStageId(stage.id)}
                  className={`py-3 sm:py-2.5 px-2 min-h-[42px] text-xs font-mono transition-colors text-center truncate ${
                    active
                      ? 'bg-white dark:bg-[#24273a] text-[#1e66f5] dark:text-[#8aadf4] font-semibold'
                      : 'text-[#5c5f77] dark:text-[#939ab7] hover:text-[#2c2e3e] dark:hover:text-[#cad3f5]'
                  }`}
                >
                  {stage.phase}
                </button>
              );
            })}
          </div>

          <div className="p-5 space-y-4">
            <div>
              <div className="text-xs font-mono text-[#1e66f5] dark:text-[#8aadf4]">
                {activeStage.whereItRuns}
              </div>
              <h3 className="mt-1 text-base font-semibold text-[#2c2e3e] dark:text-[#cad3f5]">
                {activeStage.title}
              </h3>
              <p className="mt-2 text-sm text-[#4c4f69] dark:text-[#a5adcb] leading-relaxed">
                {activeStage.whatHappens}
              </p>
            </div>

            <div className="border border-[#ccd0da] dark:border-[#363a4f] rounded-md bg-[#f8f9fc] dark:bg-[#181926] divide-y divide-[#ccd0da] dark:divide-[#363a4f]">
              {activeStage.mountedState.map((m) => (
                <div key={`${m.source}-${m.target}`} className="p-3 text-xs">
                  <div className="flex items-center justify-between gap-2 font-mono">
                    <span className="text-[#2c2e3e] dark:text-[#cad3f5]">{m.source}</span>
                    <span className="text-[#1e66f5] dark:text-[#8aadf4]">→ {m.target}</span>
                  </div>
                  <div className="mt-1 text-[#6c6f85] dark:text-[#8087a2]">{m.note}</div>
                </div>
              ))}
            </div>

            <div className="p-3.5 rounded-md bg-[#f8f9fc] dark:bg-[#181926] border border-[#ccd0da] dark:border-[#363a4f] flex items-start gap-2.5 text-xs text-[#b45309] dark:text-[#eed49f]">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <div>
                <span className="font-semibold">Agenix + Impermanence Note: </span>
                <span className="text-[#4c4f69] dark:text-[#a5adcb]">
                  Because <code className="text-[#2c2e3e] dark:text-[#cad3f5]">users.nix</code> sets{' '}
                  <code className="text-[#2c2e3e] dark:text-[#cad3f5]">mutableUsers = false</code>,{' '}
                  <code className="text-[#2c2e3e] dark:text-[#cad3f5]">secrets.nix</code> points{' '}
                  <code className="text-[#2c2e3e] dark:text-[#cad3f5]">age.identityPaths</code> directly to{' '}
                  <code className="text-[#2c2e3e] dark:text-[#cad3f5]">/persist/home/{userName}/.ssh/id_ed25519</code>{' '}
                  so passwords decrypt before Home Manager mounts.
                </span>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* SSH Identity Key Installation Guide */}
      <section className="border border-[#ccd0da] dark:border-[#363a4f] rounded-lg bg-white dark:bg-[#24273a] overflow-hidden">
        <div className="px-5 py-4 border-b border-[#ccd0da] dark:border-[#363a4f] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <KeyRound className="w-4 h-4 text-[#1e66f5] dark:text-[#8aadf4] shrink-0" />
            <div>
              <h2 className="text-base font-semibold text-[#2c2e3e] dark:text-[#cad3f5]">
                SSH &amp; Agenix Identity Key Placement (No nixos-enter Needed)
              </h2>
              <p className="text-xs text-[#5c5f77] dark:text-[#939ab7] mt-0.5">
                Copy your passwordless decryption key into /mnt/persist before nixos-install
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => handleCopy('ssh', sshSetupSnippet)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium bg-[#f8f9fc] dark:bg-[#181926] border border-[#ccd0da] dark:border-[#363a4f] text-[#2c2e3e] dark:text-[#cad3f5] hover:border-[#bcc0cc] dark:hover:border-[#494d64] transition-colors whitespace-nowrap shrink-0"
          >
            {copiedId === 'ssh' ? (
              <>
                <Check className="w-3.5 h-3.5 text-[#15803d] dark:text-[#a6da95]" />
                Copied
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                Copy SSH Commands
              </>
            )}
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[#ccd0da] dark:divide-[#363a4f]">
          <div className="lg:col-span-7">
            <pre className="p-5 text-xs font-mono leading-relaxed text-[#2c2e3e] dark:text-[#cad3f5] bg-[#f8f9fc] dark:bg-[#181926] overflow-x-auto h-full">
              <code>{sshSetupSnippet}</code>
            </pre>
          </div>
          <div className="lg:col-span-5 p-5 space-y-2.5 text-xs text-[#4c4f69] dark:text-[#a5adcb] leading-relaxed">
            <div className="font-semibold text-[#2c2e3e] dark:text-[#cad3f5]">
              Why this works without nixos-enter
            </div>
            <p>
              <code className="text-[#2c2e3e] dark:text-[#cad3f5]">nixos-install</code> evaluates and activates NixOS inside <code className="text-[#2c2e3e] dark:text-[#cad3f5]">/mnt</code>. Placing the key at <code className="text-[#2c2e3e] dark:text-[#cad3f5]">/mnt/persist/home/{userName}/.ssh/id_ed25519</code> satisfies both installation and every reboot.
            </p>
            <p>
              <span className="font-semibold text-[#2c2e3e] dark:text-[#cad3f5]">Passphrase rule:</span> Any key used in <code className="text-[#2c2e3e] dark:text-[#cad3f5]">age.identityPaths</code> for boot-time user password decryption must have no passphrase. For tighter separation later, you can move boot decryption to a dedicated SSH host key (<code className="text-[#2c2e3e] dark:text-[#cad3f5]">/etc/ssh/ssh_host_ed25519_key</code>).
            </p>
          </div>
        </div>
      </section>

      {/* Btrfs Subvolume Specification Table */}
      <section className="border border-[#ccd0da] dark:border-[#363a4f] rounded-lg bg-white dark:bg-[#24273a] overflow-hidden">
        <div className="px-5 py-4 border-b border-[#ccd0da] dark:border-[#363a4f]">
          <h2 className="text-base font-semibold text-[#2c2e3e] dark:text-[#cad3f5]">
            Btrfs Subvolume Map (subvolid=5 Pool)
          </h2>
          <p className="text-xs text-[#5c5f77] dark:text-[#939ab7] mt-0.5">
            Subvolumes live inside the encrypted LUKS2 container and are mounted separately by NixOS
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-[#e6e9ef] dark:bg-[#1e2030] border-b border-[#ccd0da] dark:border-[#363a4f] text-xs text-[#5c5f77] dark:text-[#939ab7]">
              <tr>
                <th className="py-2.5 px-5 font-medium">Subvolume</th>
                <th className="py-2.5 px-4 font-medium">Mountpoint</th>
                <th className="py-2.5 px-4 font-medium">Lifecycle</th>
                <th className="py-2.5 px-4 font-medium">neededForBoot</th>
                <th className="py-2.5 px-5 font-medium">Purpose</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ccd0da] dark:divide-[#363a4f] text-xs">
              {BTRFS_SUBVOLUMES.map((sv) => (
                <tr key={sv.subvolume} className="hover:bg-[#e6e9ef]/50 dark:hover:bg-[#1e2030]/60 transition-colors">
                  <td className="py-3 px-5 font-mono font-medium text-[#2c2e3e] dark:text-[#cad3f5]">
                    {sv.subvolume}
                  </td>
                  <td className="py-3 px-4 font-mono text-[#1e66f5] dark:text-[#8aadf4]">
                    {sv.mountpoint}
                  </td>
                  <td className="py-3 px-4 text-[#4c4f69] dark:text-[#a5adcb]">{sv.lifecycle}</td>
                  <td className="py-3 px-4 font-mono">
                    <span
                      className={
                        sv.neededForBoot
                          ? 'text-[#15803d] dark:text-[#a6da95]'
                          : 'text-[#6c6f85] dark:text-[#8087a2]'
                      }
                    >
                      {sv.neededForBoot ? 'true' : 'false'}
                    </span>
                  </td>
                  <td className="py-3 px-5 text-[#4c4f69] dark:text-[#a5adcb]">{sv.purpose}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Persisted Paths & Hibernation Offset */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-7 border border-[#ccd0da] dark:border-[#363a4f] rounded-lg bg-white dark:bg-[#24273a] overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[#ccd0da] dark:border-[#363a4f] flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-[#2c2e3e] dark:text-[#cad3f5]">
                Persisted Directories &amp; Files
              </h2>
              <p className="text-xs text-[#5c5f77] dark:text-[#939ab7] mt-0.5">
                Declared modularly across core, hardware, desktop, apps, and dev aspects
              </p>
            </div>

            <div className="grid grid-cols-2 sm:flex items-center gap-1 p-1 bg-[#e6e9ef] dark:bg-[#181926] border border-[#ccd0da] dark:border-[#363a4f] rounded-md w-full sm:w-auto">
              <button
                type="button"
                onClick={() => setPersistTab('system')}
                className={`px-3 py-2 sm:py-1 rounded text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  persistTab === 'system'
                    ? 'bg-white dark:bg-[#24273a] text-[#2c2e3e] dark:text-[#cad3f5]'
                    : 'text-[#5c5f77] dark:text-[#939ab7] hover:text-[#2c2e3e] dark:hover:text-[#cad3f5]'
                }`}
              >
                System (/persist)
              </button>
              <button
                type="button"
                onClick={() => setPersistTab('home')}
                className={`px-3 py-2 sm:py-1 rounded text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  persistTab === 'home'
                    ? 'bg-white dark:bg-[#24273a] text-[#2c2e3e] dark:text-[#cad3f5]'
                    : 'text-[#5c5f77] dark:text-[#939ab7] hover:text-[#2c2e3e] dark:hover:text-[#cad3f5]'
                }`}
              >
                Home (/persist/home/{userName})
              </button>
            </div>
          </div>

          <div className="divide-y divide-[#ccd0da] dark:divide-[#363a4f]">
            {(persistTab === 'system'
              ? PERSISTED_SYSTEM_PATHS
              : PERSISTED_HOME_PATHS
            ).map((item) => (
              <div
                key={item.path}
                className="px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
              >
                <div>
                  <div className="font-mono text-[#2c2e3e] dark:text-[#cad3f5]">{item.path}</div>
                  <div className="text-[#6c6f85] dark:text-[#8087a2] mt-0.5">{item.reason}</div>
                </div>
                <span className="font-mono text-[#1e66f5] dark:text-[#8aadf4] shrink-0">
                  {item.kind}
                </span>
              </div>
            ))}
          </div>
        </section>

        <section className="lg:col-span-5 border border-[#ccd0da] dark:border-[#363a4f] rounded-lg bg-white dark:bg-[#24273a] p-5 space-y-4">
          <div>
            <h2 className="text-base font-semibold text-[#2c2e3e] dark:text-[#cad3f5]">
              Post-Install UUID &amp; Hibernation Checklist
            </h2>
            <p className="text-xs text-[#5c5f77] dark:text-[#939ab7] mt-1 leading-relaxed">
              Because <code className="text-[#2c2e3e] dark:text-[#cad3f5]">hardware/power.nix</code> sets{' '}
              <code className="text-[#2c2e3e] dark:text-[#cad3f5]">HandleLidSwitch = "suspend-then-hibernate"</code>,
              populate the partition UUIDs from <code className="text-[#2c2e3e] dark:text-[#cad3f5]">blkid</code> and the Btrfs swapfile offset:
            </p>
          </div>

          <pre className="p-4 rounded-md bg-[#f8f9fc] dark:bg-[#181926] border border-[#ccd0da] dark:border-[#363a4f] text-xs font-mono text-[#2c2e3e] dark:text-[#cad3f5] overflow-x-auto leading-relaxed">
            <code>{`# 1. Get /boot and LUKS2 partition UUIDs
sudo blkid ${part1} ${part2}

# 2. Get Btrfs swapfile resume offset
sudo btrfs inspect-internal map-swapfile -r /mnt/.swapvol/swapfile

# 3. Update modules/_hosts/umbreon/default.nix:
#    - /dev/disk/by-uuid/<ESP-UUID> & <LUKS-UUID>
#    - boot.kernelParams = [ "resume_offset=<OFFSET>" ];`}</code>
          </pre>

          <p className="text-xs text-[#6c6f85] dark:text-[#8087a2] leading-relaxed">
            Older roots remain archived under <code className="text-[#4c4f69] dark:text-[#a5adcb]">@old_roots/&lt;timestamp&gt;</code> inside{' '}
            <code className="text-[#4c4f69] dark:text-[#a5adcb]">subvolid=5</code> for 30 days in case you ever need to recover an unpersisted file before pruning.
          </p>
          <p className="text-xs text-[#6c6f85] dark:text-[#8087a2] leading-relaxed pt-2 border-t border-[#ccd0da] dark:border-[#363a4f]">
            <span className="font-semibold text-[#2c2e3e] dark:text-[#cad3f5]">On <code className="font-mono">nh os switch</code>:</span>{' '}
            New closures write to <code className="font-mono text-[#4c4f69] dark:text-[#a5adcb]">@nix</code>, boot entries update on <code className="font-mono text-[#4c4f69] dark:text-[#a5adcb]">/boot</code>, and your persisted <code className="font-mono text-[#4c4f69] dark:text-[#a5adcb]">nix-config</code> repo stays intact. Ephemeral root changes from the running session clear cleanly on the next reboot.
          </p>
        </section>
      </div>
    </div>
  );
}
