export type SystemArch = 'x86_64-linux' | 'aarch64-linux';

export interface DendrixConfig {
  hostname: string;
  userName: string;
  hasIntel: boolean;
  hasNvidia: boolean;
  isWSL: boolean;
  hasImpermanence: boolean;
  system: SystemArch;
  stateVersion: string;
  homeStateVersion: string;
}

export interface HostPreset {
  id: string;
  label: string;
  role: string;
  description: string;
  dendrix: DendrixConfig;
  extraModules: string[];
  hostSpecificNotes: string[];
  hostFilePath: string;
  hostSource: string;
}

export type ModuleCategory =
  | 'core'
  | 'desktop'
  | 'hardware'
  | 'dev'
  | 'apps'
  | 'security'
  | 'services'
  | 'overlays'
  | 'flake';

export type ModuleClass = 'nixos' | 'homeManager' | 'overlay' | 'flake';

export interface AspectEvaluation {
  active: boolean;
  reason: string;
}

export interface NixModuleEntry {
  id: string;
  name: string;
  filePath: string;
  category: ModuleCategory;
  classes: ModuleClass[];
  summary: string;
  conditionLabel: string;
  packages: string[];
  inputsUsed: string[];
  evaluate: (cfg: DendrixConfig) => AspectEvaluation;
  source: string;
}

export interface FlakeInputEntry {
  name: string;
  url: string;
  follows: string | null;
  purpose: string;
}

export interface SubstituterEntry {
  url: string;
  priority: number;
  publicKey: string;
  note: string;
}

export interface AgenixSecretEntry {
  file: string;
  secretName: string;
  owner: string;
  group: string;
  mode: string;
  consumer: string;
  publicKey: string;
}

export interface CiWorkflowEntry {
  file: string;
  name: string;
  trigger: string;
  purpose: string;
}

export const CI_WORKFLOWS: CiWorkflowEntry[] = [
  {
    file: '.github/workflows/ci.yaml',
    name: 'Check, Format & Build Flake',
    trigger: 'Push to main · Pull Requests · Manual',
    purpose: 'Runs nix fmt -- --ci ., nix flake check, Hestia hydraJobs eval, and pushes closures to Cachix.',
  },
  {
    file: '.github/workflows/gc.yaml',
    name: 'Cache GC',
    trigger: 'Daily cron (03:23 UTC) · Manual',
    purpose: 'Runs Hestia garbage collection on GitHub Actions cache entries with optional dry-run.',
  },
  {
    file: '.github/workflows/update-flake-lock.yaml',
    name: 'Flake.lock: update Nix dependencies',
    trigger: 'Weekly Sunday 00:00 UTC · Push to flake.nix',
    purpose: 'Automatically opens a PR updating flake.lock via DeterminateSystems/update-flake-lock.',
  },
];

export interface HydraJobEntry {
  name: string;
  target: string;
  description: string;
}

export const HOST_PRESETS: HostPreset[] = [
  {
    id: 'umbreon',
    label: 'umbreon',
    role: 'Primary Laptop (AORUS / Hybrid GPU + Impermanence)',
    description:
      'Bare-metal NixOS workstation running Niri/Plasma 6, Intel + NVIDIA PRIME offload, LUKS2 + Btrfs snapshot-rollback impermanence, and custom Gigabyte/AORUS kernel modules.',
    dendrix: {
      hostname: 'umbreon',
      userName: 'ell',
      hasIntel: true,
      hasNvidia: true,
      isWSL: false,
      hasImpermanence: true,
      system: 'x86_64-linux',
      stateVersion: '26.11',
      homeStateVersion: '26.11',
    },
    extraModules: [],
    hostSpecificNotes: [
      'LUKS2 cryptroot with Btrfs subvolumes (@root, @nix, @persist, @log, @swap)',
      'Systemd initrd rolls @root back to @root-blank on every boot',
      'Btrfs swapfile at /.swapvol/swapfile for suspend-then-hibernate',
      'NVIDIA PRIME offload enabled (Intel PCI:0@0:2:0, NVIDIA PCI:1@0:0:0)',
      'Loads custom kernel overlays: aorus-laptop & opengigabyte (gigabytekbd)',
    ],
    hostFilePath: 'modules/_hosts/umbreon/default.nix',
    hostSource: `{ config, ... }:
{
  imports = [
    ./hardware-configuration.nix
  ];

  boot.initrd.luks.devices."cryptroot" = {
    device = "/dev/disk/by-uuid/REPLACE-WITH-LUKS-PARTITION-UUID";
    allowDiscards = true;
    bypassWorkqueues = true;
  };

  fileSystems."/boot" = {
    device = "/dev/disk/by-uuid/REPLACE-WITH-ESP-PARTITION-UUID";
    fsType = "vfat";
    options = [ "fmask=0077" "dmask=0077" ];
  };

  fileSystems."/" = {
    device = "/dev/mapper/cryptroot";
    fsType = "btrfs";
    options = [ "subvol=@root" "compress=zstd" "noatime" ];
  };

  fileSystems."/nix" = {
    device = "/dev/mapper/cryptroot";
    fsType = "btrfs";
    options = [ "subvol=@nix" "compress=zstd" "noatime" ];
  };

  fileSystems."/persist" = {
    device = "/dev/mapper/cryptroot";
    fsType = "btrfs";
    neededForBoot = true;
    options = [ "subvol=@persist" "compress=zstd" "noatime" ];
  };

  fileSystems."/var/log" = {
    device = "/dev/mapper/cryptroot";
    fsType = "btrfs";
    neededForBoot = true;
    options = [ "subvol=@log" "compress=zstd" "noatime" ];
  };

  fileSystems."/.swapvol" = {
    device = "/dev/mapper/cryptroot";
    fsType = "btrfs";
    options = [ "subvol=@swap" "noatime" ];
  };

  swapDevices = [ { device = "/.swapvol/swapfile"; } ];
  boot.resumeDevice = "/dev/mapper/cryptroot";

  hardware.nvidia.prime = {
    offload = {
      enable = true;
      enableOffloadCmd = true;
    };
    intelBusId = "PCI:0@0:2:0";
    nvidiaBusId = "PCI:1@0:0:0";
  };

  nixpkgs.hostPlatform = config.dendrix.system;
  networking.hostName = config.dendrix.hostname;
  system.stateVersion = config.dendrix.stateVersion;
}`,
  },
  {
    id: 'winpooter',
    label: 'winpooter',
    role: 'Windows Subsystem for Linux (WSL2)',
    description:
      'Streamlined NixOS-on-WSL2 environment sharing core shell, dev tools, Nix settings, and passwordless sudo-rs while skipping bare-metal hardware and desktop stacks.',
    dendrix: {
      hostname: 'winpooter',
      userName: 'ell',
      hasIntel: false,
      hasNvidia: false,
      isWSL: true,
      hasImpermanence: false,
      system: 'x86_64-linux',
      stateVersion: '26.05',
      homeStateVersion: '26.05',
    },
    extraModules: ['inputs.nixos-wsl.nixosModules.default'],
    hostSpecificNotes: [
      'Enables wsl.enable = true and wsl.defaultUser = config.dendrix.userName',
      'Imports nixos-wsl.nixosModules.default via extraModules in modules/hosts.nix',
      'Activates NOPASSWD wheel rule in security/sudo-rs.nix',
    ],
    hostFilePath: 'modules/_hosts/winpooter/default.nix',
    hostSource: `# WSL host configuration - aspects auto-included from modules/features/
{
  config,
  ...
}:
{
  wsl.enable = true;
  wsl.defaultUser = config.dendrix.userName;
  nixpkgs.hostPlatform = config.dendrix.system;
  networking.hostName = config.dendrix.hostname;
  system.stateVersion = config.dendrix.stateVersion;

  # User account and Nix settings are now provided by auto-included aspects:
  # - modules/features/core/users.nix -> flake.modules.nixos.users
  # - modules/features/core/nix-settings.nix -> flake.modules.nixos.nix-settings
}`,
  },
];

export const COMMON_NIXOS_MODULES = [
  'dendrixOptionsModule (modules/_lib/dendrix-options.nix)',
  'determinate.nixosModules.default',
  'nixpkgs.nixosModules.notDetected',
  'home-manager.nixosModules.home-manager',
  'nur.modules.nixos.default',
  'agenix.nixosModules.default',
  'nix-index-database.nixosModules.default',
  'niri.nixosModules.niri',
];

export const FLAKE_INPUTS: FlakeInputEntry[] = [
  { name: 'nixpkgs', url: 'github:NixOS/nixpkgs/nixos-unstable', follows: null, purpose: 'Primary rolling NixOS package set' },
  { name: 'nixpkgs-lib', url: 'github:nix-community/nixpkgs.lib', follows: null, purpose: 'Standalone NixOS library functions' },
  { name: 'flake-parts', url: 'github:hercules-ci/flake-parts', follows: 'nixpkgs-lib', purpose: 'Modular flake framework & aspect outputs' },
  { name: 'import-tree', url: 'github:denful/import-tree', follows: null, purpose: 'Auto-imports ./modules skipping _-prefixed paths' },
  { name: 'treefmt-nix', url: 'github:numtide/treefmt-nix', follows: 'nixpkgs', purpose: 'Unified formatter & lint runner (nix fmt)' },
  { name: 'home-manager', url: 'github:nix-community/home-manager', follows: 'nixpkgs', purpose: 'User-level environment & dotfiles' },
  { name: 'determinate', url: 'https://flakehub.com/f/DeterminateSystems/determinate/*', follows: null, purpose: 'Determinate Nix daemon & flake module' },
  { name: 'flake-compat', url: 'github:edolstra/flake-compat', follows: null, purpose: 'Legacy Nix compatibility shim (flake = false)' },
  { name: 'nur', url: 'github:nix-community/nur', follows: 'flake-parts', purpose: 'Nix User Repository overlay & modules' },
  { name: 'nixos-wsl', url: 'github:nix-community/nixos-wsl', follows: 'nixpkgs, flake-compat', purpose: 'WSL2 integration for winpooter' },
  { name: 'disko', url: 'github:nix-community/disko', follows: 'nixpkgs', purpose: 'Declarative disk partitioning module' },
  { name: 'devshell', url: 'github:numtide/devshell', follows: 'nixpkgs', purpose: 'Developer shell environment (statix, just, cachix)' },
  { name: 'rust-overlay', url: 'github:oxalica/rust-overlay', follows: 'nixpkgs', purpose: 'Rust toolchain overlay injected in mkHost' },
  { name: 'agenix', url: 'github:ryantm/agenix', follows: null, purpose: 'Age-encrypted secrets management' },
  { name: 'nix-index-database', url: 'github:nix-community/nix-index-database', follows: 'nixpkgs', purpose: 'Prebuilt command-not-found & comma index' },
  { name: 'niri', url: 'github:epireyn/niri-flake', follows: 'nixpkgs', purpose: 'Scrollable-tiling Wayland compositor flake' },
  { name: 'noctalia', url: 'github:noctalia-dev/noctalia/cachix', follows: 'nixpkgs', purpose: 'Desktop shell module for Home Manager' },
  { name: 'impermanence', url: 'github:nix-community/impermanence', follows: null, purpose: 'Ephemeral root bind-mount persistence (NixOS + HM)' },
];

export const SUBSTITUTERS: SubstituterEntry[] = [
  {
    url: 'https://cache.nixos.org',
    priority: 40,
    publicKey: 'cache.nixos.org-1:6NCHdD59X431o0gWypbMrAURkbJ16ZPMQFGspcDShjY=',
    note: 'Official upstream NixOS binary cache',
  },
  {
    url: 'https://ell-nixos-config.cachix.org',
    priority: 41,
    publicKey: 'ell-nixos-config.cachix.org-1:7MA/IeHeeLTUSLzYWkPCe37NHp/DOUmESe5bry+pit8=',
    note: 'Personal CI cache pushed by GitHub Actions',
  },
  {
    url: 'https://cache.xinux.uz',
    priority: 50,
    publicKey: 'cache.xinux.uz:BXCrtqejFjWzWEB9YuGB7X2MV4ttBur1N8BkwQRdH+0=',
    note: 'Uzbekistan regional mirror',
  },
  {
    url: 'https://nix-community.cachix.org',
    priority: 50,
    publicKey: 'nix-community.cachix.org-1:mB9FSh9qf2dCimDSUo8Zy7bkq5CX+/rkCWyvRCYg3Fs=',
    note: 'Home Manager & nix-community derivations',
  },
  {
    url: 'https://numtide.cachix.org',
    priority: 50,
    publicKey: 'numtide.cachix.org-1:2ps1kLBUWjxIneOy1Ik6cQjb41X0iXVXeHigGmycPPE=',
    note: 'treefmt-nix and devshell binaries',
  },
  {
    url: 'https://devenv.cachix.org',
    priority: 50,
    publicKey: 'devenv.cachix.org-1:w1cLUi8dv3hnoSPGAuibQv+f9TZLr6cv/Hm9XgU50cw=',
    note: 'devenv.sh binary cache',
  },
  {
    url: 'https://cache.nixos-cuda.org',
    priority: 50,
    publicKey: 'cache.nixos-cuda.org:74DUi4Ye579gUqzH4ziL9IyiJBlDpMRn9MBN8oNan9M=',
    note: 'CUDA-enabled packages for NVIDIA hosts',
  },
  {
    url: 'https://cache.flox.dev',
    priority: 50,
    publicKey: 'flox-cache-public-1:7F4OyH7ZCnFhcze3fJdfyXYLQw/aV7GEed86nQ7IsOs=',
    note: 'Flox public binary cache',
  },
  {
    url: 'https://noctalia.cachix.org',
    priority: 50,
    publicKey: 'noctalia.cachix.org-1:pCOR47nnMEo5thcxNDtzWpOxNFQsBRglJzxWPp3dkU4=',
    note: 'Noctalia desktop shell packages',
  },
];

export const AGENIX_SECRETS: AgenixSecretEntry[] = [
  {
    file: 'secrets/mpassword.age',
    secretName: 'user-password',
    owner: 'root',
    group: 'root',
    mode: '0400',
    consumer: 'modules/features/core/users.nix (root & primary user hashedPasswordFile)',
    publicKey: 'ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIJTKhcg9fqtN+tNG3fjKvxd2XV0jAaS1uaDR6Yu5hO1C',
  },
  {
    file: 'secrets/nix-access-token.age',
    secretName: 'nix-access-token',
    owner: 'root',
    group: 'wheel',
    mode: '0440',
    consumer: 'modules/features/core/nix-settings.nix (!include extraOptions)',
    publicKey: 'ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIJTKhcg9fqtN+tNG3fjKvxd2XV0jAaS1uaDR6Yu5hO1C',
  },
];

export const HYDRA_JOBS: HydraJobEntry[] = [
  {
    name: 'devshell',
    target: 'config.flake.devShells.x86_64-linux.default',
    description: 'Default developer shell with statix, deadnix, vulnix, just, and cachix',
  },
  {
    name: 'winpooter',
    target: 'config.flake.nixosConfigurations.winpooter.config.system.build.toplevel',
    description: 'Full NixOS system closure for the WSL2 host',
  },
  {
    name: 'umbreon',
    target: 'config.flake.nixosConfigurations.umbreon.config.system.build.toplevel',
    description: 'Full NixOS system closure for the AORUS Intel+NVIDIA laptop',
  },
];

export const NIX_MODULES: NixModuleEntry[] = [
  // Core
  {
    id: 'boot',
    name: 'boot',
    filePath: 'modules/features/core/boot.nix',
    category: 'core',
    classes: ['nixos'],
    summary: 'systemd-boot EFI bootloader with memtest86 and verbose console logging.',
    conditionLabel: '!config.dendrix.isWSL',
    packages: ['systemd-boot', 'memtest86'],
    inputsUsed: [],
    evaluate: (cfg) =>
      !cfg.isWSL
        ? { active: true, reason: 'Bare-metal host enables systemd-boot' }
        : { active: false, reason: 'Skipped when isWSL = true' },
    source: `{
  flake.modules.nixos.boot =
    { config, lib, ... }:
    lib.mkIf (!config.dendrix.isWSL) {
      boot = {
        loader = {
          systemd-boot = {
            enable = true;
            memtest86.enable = true;
          };
          efi.canTouchEfiVariables = true;
        };
        consoleLogLevel = 7;
      };
    };
}`,
  },
  {
    id: 'cachix',
    name: 'cachix',
    filePath: 'modules/features/core/cachix.nix',
    category: 'core',
    classes: ['nixos'],
    summary: 'Installs the Cachix CLI system-wide for binary cache interactions.',
    conditionLabel: 'Always enabled',
    packages: ['pkgs.cachix'],
    inputsUsed: [],
    evaluate: () => ({ active: true, reason: 'Unconditional NixOS aspect' }),
    source: `{
  flake.modules.nixos.cachix = { pkgs, ... }: {
    environment.systemPackages = [
      pkgs.cachix
    ];
  };
}`,
  },
  {
    id: 'command-not-found',
    name: 'command-not-found',
    filePath: 'modules/features/core/command-not-found.nix',
    category: 'core',
    classes: ['homeManager'],
    summary: 'Enables nix-index + nix-index-database and persists .cache/nix-index when impermanent.',
    conditionLabel: 'Always enabled (persists .cache/nix-index when impermanent)',
    packages: ['nix-index'],
    inputsUsed: ['nix-index-database'],
    evaluate: (cfg) => ({
      active: true,
      reason: cfg.hasImpermanence && !cfg.isWSL
        ? 'Active; persists ~/.cache/nix-index'
        : 'Unconditional Home Manager aspect',
    }),
    source: `{ inputs, ... }:
{
  flake.modules.homeManager.command-not-found =
    { osConfig, lib, ... }:
    {
      imports = [ inputs.nix-index-database.homeModules.default ];
      programs.nix-index.enable = true;

      home.persistence."/persist" =
        lib.mkIf (osConfig.dendrix.hasImpermanence && !osConfig.dendrix.isWSL) {
          directories = [ ".cache/nix-index" ];
        };
    };
}`,
  },
  {
    id: 'core-kernel',
    name: 'kernel (latest)',
    filePath: 'modules/features/core/kernel.nix',
    category: 'core',
    classes: ['nixos'],
    summary: 'Selects pkgs.linuxPackages_latest for non-WSL systems.',
    conditionLabel: '!config.dendrix.isWSL',
    packages: ['linuxPackages_latest'],
    inputsUsed: [],
    evaluate: (cfg) =>
      !cfg.isWSL
        ? { active: true, reason: 'Uses latest upstream Linux kernel' }
        : { active: false, reason: 'Skipped when isWSL = true (WSL uses Microsoft kernel)' },
    source: `{
  flake.modules.nixos.kernel =
    { config, lib, pkgs, ... }:
    lib.mkIf (!config.dendrix.isWSL) {
      boot.kernelPackages = pkgs.linuxPackages_latest;
    };
}`,
  },
  {
    id: 'locale',
    name: 'locale',
    filePath: 'modules/features/core/locale.nix',
    category: 'core',
    classes: ['nixos'],
    summary: 'Sets en_US.UTF-8 default locale and enables tzupdate service.',
    conditionLabel: 'Always enabled',
    packages: ['tzupdate'],
    inputsUsed: [],
    evaluate: () => ({ active: true, reason: 'Unconditional NixOS aspect' }),
    source: `{
  flake.modules.nixos.locale = {
    i18n.defaultLocale = "en_US.UTF-8";
    services.tzupdate = {
      enable = true;
      timer.enable = false;
    };
  };
}`,
  },
  {
    id: 'networking',
    name: 'networking',
    filePath: 'modules/features/core/networking.nix',
    category: 'core',
    classes: ['nixos'],
    summary: 'Enables NetworkManager, grants networkmanager group, and persists Wi-Fi/VPN profiles.',
    conditionLabel: '!config.dendrix.isWSL',
    packages: ['networkmanager'],
    inputsUsed: [],
    evaluate: (cfg) =>
      !cfg.isWSL
        ? {
            active: true,
            reason: cfg.hasImpermanence
              ? `Enables NetworkManager for ${cfg.userName} & persists /etc/NetworkManager/system-connections`
              : `Enables NetworkManager for ${cfg.userName}`,
          }
        : { active: false, reason: 'Skipped when isWSL = true (Windows manages networking)' },
    source: `{
  flake.modules.nixos.networking =
    { config, lib, ... }:
    lib.mkIf (!config.dendrix.isWSL) {
      networking.networkmanager.enable = true;
      users.users.\${config.dendrix.userName}.extraGroups = [ "networkmanager" ];

      environment.persistence."/persist" = lib.mkIf config.dendrix.hasImpermanence {
        directories = [
          "/etc/NetworkManager/system-connections"
          "/var/lib/NetworkManager"
        ];
      };
    };
}`,
  },
  {
    id: 'nix-ld',
    name: 'nix-ld',
    filePath: 'modules/features/core/nix-ld.nix',
    category: 'core',
    classes: ['nixos'],
    summary: 'Enables nix-ld dynamic linker shim for running unpatched Linux binaries.',
    conditionLabel: 'Always enabled',
    packages: ['nix-ld'],
    inputsUsed: [],
    evaluate: () => ({ active: true, reason: 'Unconditional NixOS aspect' }),
    source: `{
  flake.modules.nixos.nix-ld = {
    programs.nix-ld.enable = true;
  };
}`,
  },
  {
    id: 'nix-settings',
    name: 'nix-settings',
    filePath: 'modules/features/core/nix-settings.nix',
    category: 'core',
    classes: ['nixos'],
    summary: 'Configures substituters, trusted-users, unfree packages, flakes, and telemetry opt-out.',
    conditionLabel: 'Always enabled',
    packages: ['nix'],
    inputsUsed: ['agenix'],
    evaluate: (cfg) => ({
      active: true,
      reason: `Trusts root & ${cfg.userName}; includes agenix nix-access-token`,
    }),
    source: `{
  flake.modules.nixos.nix-settings = { config, ... }: {
    nix = {
      settings = {
        experimental-features = [ "nix-command" "flakes" ];
        trusted-users = [ "root" "\${config.dendrix.userName}" ];
        eval-cores = 0;
        max-jobs = "auto";
        cores = 0;
      };
      extraOptions = ''
        !include \${config.age.secrets.nix-access-token.path}
      '';
    };
    environment.sessionVariables.DETSYS_IDS_TELEMETRY = "disabled";
    nixpkgs.config.allowUnfree = true;
  };
}`,
  },
  {
    id: 'performance',
    name: 'performance',
    filePath: 'modules/features/core/performance.nix',
    category: 'core',
    classes: ['nixos'],
    summary: 'Enables man pages while disabling slow mandb cache generation during rebuilds.',
    conditionLabel: 'Always enabled',
    packages: ['man-db'],
    inputsUsed: [],
    evaluate: () => ({ active: true, reason: 'Disables documentation.man.cache for faster rebuilds' }),
    source: `_: {
  flake.modules.nixos.performance = _: {
    documentation.man = {
      enable = true;
      cache.enable = false;
    };
  };
}`,
  },
  {
    id: 'impermanence',
    name: 'impermanence',
    filePath: 'modules/features/core/impermanence.nix',
    category: 'core',
    classes: ['nixos', 'homeManager'],
    summary: 'Rolls back Btrfs @root to @root-blank after local-fs-pre.target in systemd-initrd and persists /persist baselines.',
    conditionLabel: 'config.dendrix.hasImpermanence && !config.dendrix.isWSL',
    packages: ['btrfs-progs', 'impermanence'],
    inputsUsed: ['impermanence'],
    evaluate: (cfg) =>
      cfg.hasImpermanence && !cfg.isWSL
        ? {
            active: true,
            reason: `Rolls back @root on boot; binds /persist OS state & /persist/home/${cfg.userName} baselines`,
          }
        : {
            active: false,
            reason: cfg.isWSL
              ? 'Skipped when isWSL = true'
              : 'Skipped because hasImpermanence = false',
          },
    source: `{ inputs, ... }: {
  flake.modules.nixos.impermanence = { config, lib, pkgs, utils, ... }: {
    imports = [ inputs.impermanence.nixosModules.impermanence ];
    config = lib.mkIf (config.dendrix.hasImpermanence && !config.dendrix.isWSL) {
      fileSystems."/persist".neededForBoot = true;
      fileSystems."/var/log".neededForBoot = true;
      boot.initrd.systemd = {
        enable = true;
        services.rollback = {
          description = "Rollback Btrfs @root subvolume to pristine @root-blank";
          wantedBy = [ "initrd.target" ];
          requires = [ "\${utils.escapeSystemdPath "/dev/mapper/cryptroot"}.device" ];
          after = [ "\${utils.escapeSystemdPath "/dev/mapper/cryptroot"}.device" "systemd-cryptsetup@cryptroot.service" "local-fs-pre.target" ];
          before = [ "sysroot.mount" ];
          unitConfig.DefaultDependencies = false;
          serviceConfig.Type = "oneshot";
          path = with pkgs; [ btrfs-progs coreutils findutils util-linux ];
          script = ''
            mkdir -p /btrfs_tmp
            mount -t btrfs -o subvolid=5 /dev/mapper/cryptroot /btrfs_tmp
            trap 'umount /btrfs_tmp || true' EXIT
            # Archives @root into @old_roots/<timestamp>, prunes >30d (--recursive), snapshots @root-blank -> @root
          '';
        };
      };
      environment.persistence."/persist" = {
        hideMounts = true;
        directories = [ "/var/lib/nixos" "/var/lib/systemd/coredump" "/var/lib/systemd/timers" ];
        files = [ "/etc/machine-id" ];
      };
    };
  };
  flake.modules.homeManager.impermanence = { osConfig, lib, ... }:
    lib.mkIf (osConfig.dendrix.hasImpermanence && !osConfig.dendrix.isWSL) {
      home.persistence."/persist" = {
        directories = [
          "Documents" "Downloads" "Pictures"
          { directory = ".ssh"; mode = "0700"; }
          { directory = ".gnupg"; mode = "0700"; }
          { directory = ".local/share/keyrings"; mode = "0700"; }
          ".local/share/zoxide" ".local/state/nix" ".cache/nix"
        ];
      };
    };
}`,
  },
  {
    id: 'secrets',
    name: 'secrets',
    filePath: 'modules/features/core/secrets.nix',
    category: 'core',
    classes: ['nixos'],
    summary: 'Wires agenix SSH identity path (from /persist when impermanent) and declares user-password & nix-access-token.',
    conditionLabel: 'Always enabled',
    packages: ['agenix'],
    inputsUsed: ['agenix', 'self'],
    evaluate: (cfg) => ({
      active: true,
      reason:
        cfg.hasImpermanence && !cfg.isWSL
          ? `Reads SSH key from /persist/home/${cfg.userName}/.ssh/id_ed25519`
          : `Reads SSH key from /home/${cfg.userName}/.ssh/id_ed25519`,
    }),
    source: `{ self, inputs, ... }: {
  flake.modules.nixos.secrets = { pkgs, config, ... }:
    let
      sshKeyPath =
        if config.dendrix.hasImpermanence && !config.dendrix.isWSL then
          "/persist/home/\${config.dendrix.userName}/.ssh/id_ed25519"
        else
          "/home/\${config.dendrix.userName}/.ssh/id_ed25519";
    in {
      age = {
        identityPaths = [ sshKeyPath ];
        secrets.user-password = { file = "\${self.outPath}/secrets/mpassword.age"; mode = "0400"; owner = "root"; group = "root"; };
        secrets.nix-access-token = { file = "\${self.outPath}/secrets/nix-access-token.age"; mode = "0440"; owner = "root"; group = "wheel"; };
      };
      environment.systemPackages = [ inputs.agenix.packages.\${pkgs.stdenv.hostPlatform.system}.default ];
    };
}`,
  },
  {
    id: 'shell',
    name: 'shell',
    filePath: 'modules/features/core/shell.nix',
    category: 'core',
    classes: ['nixos', 'homeManager'],
    summary: 'Configures Fish shell + Starship catppuccin-powerline prompt and persists ~/.local/share/fish.',
    conditionLabel: 'Always enabled',
    packages: ['fish', 'starship'],
    inputsUsed: [],
    evaluate: (cfg) => ({
      active: true,
      reason: cfg.hasImpermanence && !cfg.isWSL
        ? 'Active across NixOS & HM; persists ~/.local/share/fish'
        : 'Active across both NixOS and Home Manager',
    }),
    source: `let
  presets = [ "catppuccin-powerline" ];
in
{
  flake.modules.nixos.shell = {
    programs = {
      fish.enable = true;
      starship = {
        enable = true;
        transientPrompt.enable = true;
        inherit presets;
      };
    };
  };
  flake.modules.homeManager.shell = { osConfig, lib, ... }: {
    programs = {
      fish.enable = true;
      starship = {
        enable = true;
        enableTransience = true;
        inherit presets;
      };
    };
    home.persistence."/persist" =
      lib.mkIf (osConfig.dendrix.hasImpermanence && !osConfig.dendrix.isWSL) {
        directories = [ ".local/share/fish" ];
      };
  };
}`,
  },
  {
    id: 'systemd',
    name: 'systemd',
    filePath: 'modules/features/core/systemd.nix',
    category: 'core',
    classes: ['nixos'],
    summary: 'Enables systemd.enableStrictShellChecks for unit script validation.',
    conditionLabel: 'Always enabled',
    packages: ['systemd'],
    inputsUsed: [],
    evaluate: () => ({ active: true, reason: 'Unconditional NixOS aspect' }),
    source: `{
  flake.modules.nixos.systemd = {
    systemd.enableStrictShellChecks = true;
  };
}`,
  },
  {
    id: 'users',
    name: 'users',
    filePath: 'modules/features/core/users.nix',
    category: 'core',
    classes: ['nixos'],
    summary: 'Creates immutable root and primary wheel user with Fish shell and agenix password.',
    conditionLabel: 'Always enabled',
    packages: ['pkgs.fish'],
    inputsUsed: ['agenix'],
    evaluate: (cfg) => ({
      active: true,
      reason: `Provisions immutable user "${cfg.userName}" in wheel group`,
    }),
    source: `{
  flake.modules.nixos.users =
    { config, lib, pkgs, ... }:
    {
      users = {
        mutableUsers = false;
        users.root.hashedPasswordFile = config.age.secrets.user-password.path or null;
        users.\${config.dendrix.userName} = {
          isNormalUser = true;
          group = "users";
          extraGroups = [ "wheel" ];
          shell = lib.mkIf config.programs.fish.enable pkgs.fish;
          hashedPasswordFile = config.age.secrets.user-password.path or null;
        };
      };
    };
}`,
  },
  {
    id: 'utilities',
    name: 'utilities',
    filePath: 'modules/features/core/utilities.nix',
    category: 'core',
    classes: ['nixos', 'homeManager'],
    summary: 'Enables comma via nix-index-database and installs curl, wget, and just.',
    conditionLabel: 'Always enabled',
    packages: ['curl', 'wget', 'just', 'comma'],
    inputsUsed: ['nix-index-database'],
    evaluate: () => ({ active: true, reason: 'Active across both NixOS and Home Manager' }),
    source: `{
  flake.modules.nixos.utilities = { pkgs, ... }: {
    programs.nix-index-database.comma.enable = true;
    environment.systemPackages = with pkgs; [ curl wget ];
  };
  flake.modules.homeManager.utilities = { pkgs, ... }: {
    home.packages = with pkgs; [ just ];
  };
}`,
  },

  // Desktop
  {
    id: 'ly',
    name: 'ly',
    filePath: 'modules/features/desktop/ly.nix',
    category: 'desktop',
    classes: ['nixos'],
    summary: 'TUI display manager with colormix animation.',
    conditionLabel: '!config.dendrix.isWSL',
    packages: ['ly'],
    inputsUsed: [],
    evaluate: (cfg) =>
      !cfg.isWSL
        ? { active: true, reason: 'Enables Ly display manager' }
        : { active: false, reason: 'Skipped when isWSL = true' },
    source: `{
  flake.modules.nixos.ly =
    { config, lib, ... }:
    lib.mkIf (!config.dendrix.isWSL) {
      services.displayManager.ly = {
        enable = true;
        settings = {
          animation = "colormix";
          type_username = false;
        };
      };
    };
}`,
  },
  {
    id: 'niri',
    name: 'niri',
    filePath: 'modules/features/desktop/niri.nix',
    category: 'desktop',
    classes: ['nixos'],
    summary: 'Installs and enables the Niri scrollable-tiling Wayland compositor (niri-stable).',
    conditionLabel: '!config.dendrix.isWSL',
    packages: ['niri-stable'],
    inputsUsed: ['niri'],
    evaluate: (cfg) =>
      !cfg.isWSL
        ? { active: true, reason: 'Enables Niri compositor' }
        : { active: false, reason: 'Skipped when isWSL = true' },
    source: `{
  flake.modules.nixos.niri =
    { pkgs, config, lib, ... }:
    lib.mkIf (!config.dendrix.isWSL) {
      niri-flake.cache.enable = false;
      programs.niri = {
        enable = true;
        package = pkgs.niri-stable;
      };
    };
}`,
  },
  {
    id: 'noctalia',
    name: 'noctalia',
    filePath: 'modules/features/desktop/noctalia.nix',
    category: 'desktop',
    classes: ['homeManager'],
    summary: 'Configures Noctalia Wayland desktop shell in dark mode (manual launch).',
    conditionLabel: '!osConfig.dendrix.isWSL',
    packages: ['noctalia'],
    inputsUsed: ['noctalia'],
    evaluate: (cfg) =>
      !cfg.isWSL
        ? { active: true, reason: 'Enables Noctalia in dark mode' }
        : { active: false, reason: 'Skipped when isWSL = true' },
    source: `{ inputs, ... }: {
  flake.modules.homeManager.noctalia =
    { osConfig, lib, ... }:
    {
      imports = [ inputs.noctalia.homeModules.default ];
      config = lib.mkIf (!osConfig.dendrix.isWSL) {
        programs.noctalia = {
          enable = true;
          systemd.enable = false;
          settings.theme.mode = "dark";
        };
      };
    };
}`,
  },
  {
    id: 'plasma6',
    name: 'plasma6',
    filePath: 'modules/features/desktop/plasma6.nix',
    category: 'desktop',
    classes: ['nixos', 'homeManager'],
    summary: 'Enables KDE Plasma 6 desktop environment and persists AccountsService, KDE configs, kwalletd, and kscreen.',
    conditionLabel: '!config.dendrix.isWSL',
    packages: ['plasma6'],
    inputsUsed: [],
    evaluate: (cfg) =>
      !cfg.isWSL
        ? {
            active: true,
            reason: cfg.hasImpermanence
              ? 'Enables KDE Plasma 6 & persists KDE/KWin/kwalletd state'
              : 'Enables KDE Plasma 6 desktop session',
          }
        : { active: false, reason: 'Skipped when isWSL = true' },
    source: `{
  flake.modules.nixos.plasma6 =
    { lib, config, ... }:
    lib.mkIf (!config.dendrix.isWSL) {
      services = {
        desktopManager.plasma6.enable = true;
        displayManager.plasma-login-manager.enable = lib.mkDefault false;
      };
      environment.persistence."/persist" = lib.mkIf config.dendrix.hasImpermanence {
        directories = [ "/var/lib/AccountsService" ];
      };
    };
  flake.modules.homeManager.plasma6 =
    { osConfig, lib, ... }:
    lib.mkIf (osConfig.dendrix.hasImpermanence && !osConfig.dendrix.isWSL) {
      home.persistence."/persist" = {
        directories = [ ".config/KDE" ".config/kde.org" ".config/plasma-workspace" ".local/share/kwalletd" ".local/share/kscreen" ".local/share/konsole" ".local/share/dolphin" ];
        files = [ ".config/kdeglobals" ".config/kcmfonts" ".config/kcminputrc" ".config/kwinrc" ".config/kwinrulesrc" ".config/kglobalshortcutsrc" ".config/plasmashellrc" ".config/plasma-localerc" ".config/dolphinrc" ".config/konsolerc" ".config/kscreenlockerrc" ".config/ksmserverrc" ".config/mimeapps.list" ];
      };
    };
}`,
  },

  // Hardware
  {
    id: 'audio',
    name: 'audio',
    filePath: 'modules/features/hardware/audio.nix',
    category: 'hardware',
    classes: ['nixos', 'homeManager'],
    summary: 'PipeWire + ALSA + JACK + WirePlumber + rtkit; persists /var/lib/alsa and WirePlumber user routing.',
    conditionLabel: '!config.dendrix.isWSL',
    packages: ['pipewire', 'pipewire.jack', 'wireplumber', 'rtkit'],
    inputsUsed: [],
    evaluate: (cfg) =>
      !cfg.isWSL
        ? {
            active: true,
            reason: cfg.hasImpermanence
              ? 'Enables PipeWire + persists /var/lib/alsa & wireplumber'
              : 'Enables PipeWire + rtkit audio stack',
          }
        : { active: false, reason: 'Skipped when isWSL = true' },
    source: `{
  flake.modules.nixos.audio =
    { lib, config, pkgs, ... }:
    lib.mkIf (!config.dendrix.isWSL) {
      hardware.alsa.enablePersistence = true;
      security.rtkit.enable = lib.mkDefault true;
      services.pipewire = {
        enable = true;
        alsa.enable = true;
        alsa.support32Bit = true;
        pulse.enable = true;
        wireplumber.enable = true;
      };
      environment.systemPackages = with pkgs; [ pipewire.jack ];
      environment.persistence."/persist" = lib.mkIf config.dendrix.hasImpermanence {
        directories = [ "/var/lib/alsa" ];
      };
    };
  flake.modules.homeManager.audio =
    { osConfig, lib, ... }:
    lib.mkIf (osConfig.dendrix.hasImpermanence && !osConfig.dendrix.isWSL) {
      home.persistence."/persist".directories = [ ".local/state/wireplumber" ];
    };
}`,
  },
  {
    id: 'bluetooth',
    name: 'bluetooth',
    filePath: 'modules/features/hardware/bluetooth.nix',
    category: 'hardware',
    classes: ['nixos', 'homeManager'],
    summary: 'Enables Bluetooth controller, Bluetuith TUI, and persists /var/lib/bluetooth pairing keys.',
    conditionLabel: '!config.dendrix.isWSL',
    packages: ['bluetuith'],
    inputsUsed: [],
    evaluate: (cfg) =>
      !cfg.isWSL
        ? {
            active: true,
            reason: cfg.hasImpermanence
              ? 'Enables Bluetooth + Bluetuith TUI & persists /var/lib/bluetooth'
              : 'Enables Bluetooth stack + Bluetuith TUI',
          }
        : { active: false, reason: 'Skipped when isWSL = true' },
    source: `{
  flake.modules.nixos.bluetooth =
    { config, lib, ... }:
    lib.mkIf (!config.dendrix.isWSL) {
      hardware.bluetooth = {
        enable = true;
        powerOnBoot = false;
      };
      environment.persistence."/persist" = lib.mkIf config.dendrix.hasImpermanence {
        directories = [ "/var/lib/bluetooth" ];
      };
    };
  flake.modules.homeManager.bluetuith =
    { osConfig, lib, ... }:
    lib.mkIf (!osConfig.dendrix.isWSL) {
      programs.bluetuith.enable = true;
    };
}`,
  },
  {
    id: 'firmware',
    name: 'firmware',
    filePath: 'modules/features/hardware/firmware.nix',
    category: 'hardware',
    classes: ['nixos'],
    summary: 'Enables fwupd daemon for Linux LVFS firmware updates and persists /var/lib/fwupd.',
    conditionLabel: 'Always enabled (persists /var/lib/fwupd when impermanent)',
    packages: ['fwupd'],
    inputsUsed: [],
    evaluate: (cfg) => ({
      active: true,
      reason: cfg.hasImpermanence && !cfg.isWSL
        ? 'Active; persists /var/lib/fwupd'
        : 'Unconditional NixOS aspect',
    }),
    source: `{
  flake.modules.nixos.firmware = { config, lib, ... }: {
    services.fwupd.enable = true;
    environment.persistence."/persist" =
      lib.mkIf (config.dendrix.hasImpermanence && !config.dendrix.isWSL) {
        directories = [ "/var/lib/fwupd" ];
      };
  };
}`,
  },
  {
    id: 'intel-graphics',
    name: 'intel-graphics',
    filePath: 'modules/features/hardware/graphics/intel.nix',
    category: 'hardware',
    classes: ['nixos'],
    summary: 'Intel modesetting driver, VA-API iHD media driver, QSV vpl-gpu-rt, and GuC=3.',
    conditionLabel: 'config.dendrix.hasIntel',
    packages: ['intel-media-driver', 'vpl-gpu-rt', 'libvdpau-va-gl'],
    inputsUsed: [],
    evaluate: (cfg) =>
      cfg.hasIntel
        ? { active: true, reason: 'hasIntel = true: enables iHD VA-API + i915.enable_guc=3' }
        : { active: false, reason: 'Skipped because hasIntel = false' },
    source: `{
  flake.modules.nixos.intel-graphics =
    { pkgs, config, lib, ... }:
    lib.mkIf config.dendrix.hasIntel {
      services.xserver.videoDrivers = [ "modesetting" ];
      hardware.graphics = {
        enable = true;
        enable32Bit = true;
        extraPackages = with pkgs; [
          intel-media-driver
          vpl-gpu-rt
          libvdpau-va-gl
        ];
      };
      environment.sessionVariables.LIBVA_DRIVER_NAME = "iHD";
      hardware.enableRedistributableFirmware = true;
      boot.kernelParams = [ "i915.enable_guc=3" ];
    };
}`,
  },
  {
    id: 'nvidia-graphics',
    name: 'nvidia-graphics',
    filePath: 'modules/features/hardware/graphics/nvidia.nix',
    category: 'hardware',
    classes: ['nixos'],
    summary: 'Open NVIDIA production driver with finegrained power management and CUDA support.',
    conditionLabel: 'config.dendrix.hasNvidia',
    packages: ['nvidia-open', 'cuda'],
    inputsUsed: [],
    evaluate: (cfg) =>
      cfg.hasNvidia
        ? { active: true, reason: 'hasNvidia = true: enables open production driver & CUDA' }
        : { active: false, reason: 'Skipped because hasNvidia = false' },
    source: `{
  flake.modules.nixos.nvidia-graphics =
    { lib, config, ... }:
    lib.mkIf config.dendrix.hasNvidia {
      hardware.graphics.enable = true;
      services.xserver.videoDrivers = [ "nvidia" ];
      hardware.nvidia = {
        open = true;
        branch = "production";
        modesetting.enable = lib.mkDefault true;
        powerManagement = {
          enable = true;
          finegrained = true;
        };
      };
      nixpkgs.config.cudaSupport = lib.mkDefault true;
    };
}`,
  },
  {
    id: 'hardware-kernel',
    name: 'kernel (umbreon drivers)',
    filePath: 'modules/features/hardware/kernel.nix',
    category: 'hardware',
    classes: ['nixos'],
    summary: 'Injects out-of-tree aorus-laptop & opengigabyte kernel modules and udev rules.',
    conditionLabel: 'config.dendrix.hostname == "umbreon"',
    packages: ['aorus-laptop', 'opengigabyte'],
    inputsUsed: ['self'],
    evaluate: (cfg) =>
      cfg.hostname === 'umbreon'
        ? { active: true, reason: 'hostname == "umbreon": loads aorus-laptop & gigabytekbd' }
        : { active: false, reason: `Skipped because hostname "${cfg.hostname}" != "umbreon"` },
    source: `{ inputs, ... }: {
  flake.modules.nixos.kernel =
    { config, lib, ... }:
    lib.mkIf (config.dendrix.hostname == "umbreon") {
      nixpkgs.overlays = [
        inputs.self.overlays.aorus-laptop
        inputs.self.overlays.opengigabyte
      ];
      boot.extraModulePackages = [
        config.boot.kernelPackages.aorus-laptop
        config.boot.kernelPackages.opengigabyte
      ];
      boot.kernelModules = [ "aorus-laptop" "gigabytekbd" ];
      services.udev.packages = [ config.boot.kernelPackages.opengigabyte ];
    };
}`,
  },
  {
    id: 'power',
    name: 'power',
    filePath: 'modules/features/hardware/power.nix',
    category: 'hardware',
    classes: ['nixos'],
    summary: 'thermald, upower (persisted /var/lib/upower), and logind suspend-then-hibernate after 1h.',
    conditionLabel: '!config.dendrix.isWSL',
    packages: ['thermald', 'upower'],
    inputsUsed: [],
    evaluate: (cfg) =>
      !cfg.isWSL
        ? {
            active: true,
            reason: cfg.hasImpermanence
              ? 'Enables thermald, upower, hibernate & persists /var/lib/upower'
              : 'Enables thermald, upower, and suspend-then-hibernate',
          }
        : { active: false, reason: 'Skipped when isWSL = true' },
    source: `{
  flake.modules.nixos.power =
    { config, lib, ... }:
    lib.mkIf (!config.dendrix.isWSL) {
      services = {
        thermald.enable = true;
        logind.settings.Login = {
          HandleLidSwitch = "suspend-then-hibernate";
          HandleLidSwitchDocked = "lock";
        };
        auto-cpufreq.enable = false;
        upower.enable = true;
      };
      systemd.sleep.settings.Sleep.HibernateDelaySec = "1h";
      environment.persistence."/persist" = lib.mkIf config.dendrix.hasImpermanence {
        directories = [ "/var/lib/upower" ];
      };
    };
}`,
  },

  // Security & Services
  {
    id: 'sudo-rs',
    name: 'sudo-rs',
    filePath: 'modules/features/security/sudo-rs.nix',
    category: 'security',
    classes: ['nixos'],
    summary: 'Replaces classic sudo with memory-safe sudo-rs; adds wheel NOPASSWD on WSL.',
    conditionLabel: 'Always enabled (WSL adds NOPASSWD)',
    packages: ['sudo-rs'],
    inputsUsed: [],
    evaluate: (cfg) =>
      cfg.isWSL
        ? { active: true, reason: 'sudo-rs enabled with wheel NOPASSWD rule for WSL' }
        : { active: true, reason: 'sudo-rs enabled (password required)' },
    source: `{
  flake.modules.nixos.sudo = { config, lib, ... }: {
    security.sudo.enable = false;
    security.sudo-rs = {
      enable = true;
      extraRules = lib.mkIf config.dendrix.isWSL [
        {
          groups = [ "wheel" ];
          commands = [ { command = "ALL"; options = [ "NOPASSWD" ]; } ];
        }
      ];
    };
  };
}`,
  },
  {
    id: 'localsend',
    name: 'localsend',
    filePath: 'modules/features/services/localsend.nix',
    category: 'services',
    classes: ['nixos'],
    summary: 'Placeholder module (currently commented out in repository).',
    conditionLabel: 'Commented out',
    packages: ['localsend'],
    inputsUsed: [],
    evaluate: () => ({ active: false, reason: 'Commented out in modules/features/services/localsend.nix' }),
    source: `{
  # flake.modules.nixos.localsend = {...}: {
  #   programs.localsend.enable = true;
  # };
}`,
  },

  // Dev
  {
    id: 'devenv',
    name: 'devenv',
    filePath: 'modules/features/dev/devenv.nix',
    category: 'dev',
    classes: ['homeManager'],
    summary: 'Installs devenv.sh in Home Manager and persists .local/share/direnv + devenv state.',
    conditionLabel: 'Always enabled (persists direnv/devenv when impermanent)',
    packages: ['devenv'],
    inputsUsed: [],
    evaluate: (cfg) => ({
      active: true,
      reason: cfg.hasImpermanence && !cfg.isWSL
        ? 'Active; persists .local/share/direnv & devenv'
        : 'Unconditional Home Manager aspect',
    }),
    source: `{
  flake.modules.homeManager.devenv = { osConfig, lib, ... }: {
    programs.devenv.enable = true;
    home.persistence."/persist" =
      lib.mkIf (osConfig.dendrix.hasImpermanence && !osConfig.dendrix.isWSL) {
        directories = [ ".local/share/direnv" ".local/share/devenv" ];
      };
  };
}`,
  },
  {
    id: 'gh',
    name: 'gh',
    filePath: 'modules/features/dev/gh.nix',
    category: 'dev',
    classes: ['homeManager'],
    summary: 'Enables GitHub CLI (gh) and persists ~/.config/gh auth credentials.',
    conditionLabel: 'Always enabled (persists .config/gh when impermanent)',
    packages: ['gh'],
    inputsUsed: [],
    evaluate: (cfg) => ({
      active: true,
      reason: cfg.hasImpermanence && !cfg.isWSL
        ? 'Active; persists ~/.config/gh credentials'
        : 'Unconditional Home Manager aspect',
    }),
    source: `{
  flake.modules.homeManager.gh = { osConfig, lib, ... }: {
    programs.gh.enable = true;
    home.persistence."/persist" =
      lib.mkIf (osConfig.dendrix.hasImpermanence && !osConfig.dendrix.isWSL) {
        directories = [ ".config/gh" ];
      };
  };
}`,
  },
  {
    id: 'git',
    name: 'git',
    filePath: 'modules/features/dev/git.nix',
    category: 'dev',
    classes: ['homeManager'],
    summary: 'Configures Git with ell0uz identity, main defaultBranch, pull.rebase, and LFS.',
    conditionLabel: 'Always enabled',
    packages: ['git', 'git-lfs'],
    inputsUsed: [],
    evaluate: () => ({ active: true, reason: 'Unconditional Home Manager aspect' }),
    source: `{
  flake.modules.homeManager.git = {
    programs.git = {
      enable = true;
      settings = {
        user = {
          name = "ell0uz";
          email = "ell@ell0.uz";
        };
        init.defaultBranch = "main";
        pull.rebase = true;
      };
      lfs.enable = true;
    };
  };
}`,
  },
  {
    id: 'jujutsu',
    name: 'jujutsu',
    filePath: 'modules/features/dev/jujutsu.nix',
    category: 'dev',
    classes: ['homeManager'],
    summary: 'Configures Jujutsu (jj) VCS with ell0uz identity.',
    conditionLabel: 'Always enabled',
    packages: ['jujutsu'],
    inputsUsed: [],
    evaluate: () => ({ active: true, reason: 'Unconditional Home Manager aspect' }),
    source: `{
  flake.modules.homeManager.jujutsu = {
    programs.jujutsu = {
      enable = true;
      settings.user = {
        name = "ell0uz";
        email = "ell@ell0.uz";
      };
    };
  };
}`,
  },

  // Apps
  {
    id: 'brave-origin',
    name: 'brave-origin',
    filePath: 'modules/features/apps/brave-origin.nix',
    category: 'apps',
    classes: ['homeManager'],
    summary: 'Enables Brave Origin browser with en_US dictionary and persists .config/BraveSoftware.',
    conditionLabel: '!osConfig.dendrix.isWSL',
    packages: ['brave-origin', 'hunspellDictsChromium.en_US'],
    inputsUsed: [],
    evaluate: (cfg) =>
      !cfg.isWSL
        ? {
            active: true,
            reason: cfg.hasImpermanence
              ? 'Installs brave-origin & persists ~/.config/BraveSoftware'
              : 'Installs brave-origin browser',
          }
        : { active: false, reason: 'Skipped when isWSL = true' },
    source: `{
  flake.modules.homeManager.brave-origin =
    { osConfig, lib, pkgs, ... }:
    lib.mkIf (!osConfig.dendrix.isWSL) {
      programs.brave-origin = {
        enable = true;
        dictionaries = [ pkgs.hunspellDictsChromium.en_US ];
      };
      home.persistence."/persist" =
        lib.mkIf osConfig.dendrix.hasImpermanence {
          directories = [ ".config/BraveSoftware" ];
        };
    };
}`,
  },
  {
    id: 'btop',
    name: 'btop',
    filePath: 'modules/features/apps/btop.nix',
    category: 'apps',
    classes: ['nixos', 'homeManager'],
    summary: 'Installs and configures btop system resource monitor.',
    conditionLabel: 'Always enabled',
    packages: ['btop'],
    inputsUsed: [],
    evaluate: () => ({ active: true, reason: 'Active across both NixOS and Home Manager' }),
    source: `{
  flake.modules.nixos.btop = { pkgs, ... }: {
    environment.systemPackages = [ pkgs.btop ];
  };
  flake.modules.homeManager.btop = {
    programs.btop.enable = true;
  };
}`,
  },
  {
    id: 'nh',
    name: 'nh',
    filePath: 'modules/features/apps/nh.nix',
    category: 'apps',
    classes: ['homeManager'],
    summary: 'Enables nh (Yet Another Nix Helper) pointed at ~/nix-config and persists nix-config.',
    conditionLabel: 'Always enabled (persists ~/nix-config when impermanent)',
    packages: ['nh'],
    inputsUsed: [],
    evaluate: (cfg) => ({
      active: true,
      reason: cfg.hasImpermanence && !cfg.isWSL
        ? `Flake path /home/${cfg.userName}/nix-config (persisted)`
        : `Flake path set to /home/${cfg.userName}/nix-config`,
    }),
    source: `{
  flake.modules.homeManager.nh = { osConfig, lib, ... }: {
    programs.nh = {
      enable = true;
      flake = "/home/\${osConfig.dendrix.userName}/nix-config";
    };
    home.persistence."/persist" =
      lib.mkIf (osConfig.dendrix.hasImpermanence && !osConfig.dendrix.isWSL) {
        directories = [ "nix-config" ];
      };
  };
}`,
  },
  {
    id: 'witr',
    name: 'witr',
    filePath: 'modules/features/apps/witr.nix',
    category: 'apps',
    classes: ['homeManager'],
    summary: 'Installs witr ("Why is this running?") process diagnostic utility.',
    conditionLabel: 'Always enabled',
    packages: ['witr'],
    inputsUsed: [],
    evaluate: () => ({ active: true, reason: 'Unconditional Home Manager aspect' }),
    source: `_: {
  flake.modules.homeManager.witr = { pkgs, ... }: {
    home.packages = [ pkgs.witr ];
  };
}`,
  },

  // Overlays & Flake
  {
    id: 'aorus-laptop',
    name: 'aorus-laptop overlay',
    filePath: 'modules/overlays/aorus-laptop/default.nix',
    category: 'overlays',
    classes: ['overlay'],
    summary: 'Builds and signs out-of-tree gigabyte-laptop-wmi kernel driver (fan/charge EC control).',
    conditionLabel: 'Used on umbreon via hardware/kernel.nix',
    packages: ['aorus-laptop (0.2.0-unstable)'],
    inputsUsed: [],
    evaluate: (cfg) =>
      cfg.hostname === 'umbreon'
        ? { active: true, reason: 'Applied via overlay on umbreon' }
        : { active: false, reason: 'Available as .#aorus-laptop package, not loaded by host' },
    source: `{
  flake.overlays.aorus-laptop = _final: prev: {
    kernelPackagesExtensions = prev.kernelPackagesExtensions ++ [
      (finalKernelPackages: _: {
        aorus-laptop = finalKernelPackages.callPackage ./_package.nix { };
      })
    ];
  };
  perSystem = { pkgs, ... }: {
    packages.aorus-laptop = pkgs.linuxPackages.callPackage ./_package.nix { };
  };
}`,
  },
  {
    id: 'opengigabyte',
    name: 'opengigabyte overlay',
    filePath: 'modules/overlays/opengigabyte/default.nix',
    category: 'overlays',
    classes: ['overlay'],
    summary: 'Builds signed gigabytekbd HID kernel module and patches udev rules for Gigabyte devices.',
    conditionLabel: 'Used on umbreon via hardware/kernel.nix',
    packages: ['opengigabyte (1-unstable)'],
    inputsUsed: [],
    evaluate: (cfg) =>
      cfg.hostname === 'umbreon'
        ? { active: true, reason: 'Applied via overlay on umbreon' }
        : { active: false, reason: 'Available as .#opengigabyte package, not loaded by host' },
    source: `{
  flake.overlays.opengigabyte = _final: prev: {
    kernelPackagesExtensions = prev.kernelPackagesExtensions ++ [
      (finalKernelPackages: _: {
        opengigabyte = finalKernelPackages.callPackage ./_package.nix { };
      })
    ];
  };
  perSystem = { pkgs, ... }: {
    packages.opengigabyte = pkgs.linuxPackages.callPackage ./_package.nix { };
  };
}`,
  },
  {
    id: 'devshell',
    name: 'devshell',
    filePath: 'modules/devshell.nix',
    category: 'flake',
    classes: ['flake'],
    summary: 'Flake devShell with statix, deadnix, vulnix, just, and cachix.',
    conditionLabel: 'perSystem.devshells.default',
    packages: ['statix', 'deadnix', 'vulnix', 'just', 'cachix'],
    inputsUsed: ['devshell'],
    evaluate: () => ({ active: true, reason: 'Available via nix develop' }),
    source: `{ inputs, ... }: {
  imports = [ inputs.devshell.flakeModule ];
  perSystem.devshells.default = { pkgs, ... }: {
    devshell = {
      name = "default";
      packages = with pkgs; [ statix deadnix vulnix just cachix ];
    };
  };
}`,
  },
  {
    id: 'formatter',
    name: 'formatter (treefmt)',
    filePath: 'modules/formatter.nix',
    category: 'flake',
    classes: ['flake'],
    summary: 'Treefmt-nix pipeline enforcing nixfmt-rs, statix, deadnix, rumdl, yamlfmt, shfmt, and typos.',
    conditionLabel: 'perSystem.treefmt',
    packages: ['nixfmt-rs', 'statix', 'deadnix', 'rumdl', 'yamlfmt', 'shfmt', 'typos'],
    inputsUsed: ['treefmt-nix'],
    evaluate: () => ({ active: true, reason: 'Available via nix fmt & CI check-and-format' }),
    source: `{ inputs, ... }: {
  imports = [ inputs.treefmt-nix.flakeModule ];
  perSystem.treefmt = { pkgs, ... }: {
    projectRootFile = "flake.nix";
    programs = {
      rumdl-check.enable = true;
      rumdl-format.enable = true;
      yamlfmt.enable = true;
      shfmt.enable = true;
      statix.enable = true;
      deadnix.enable = true;
      nixfmt = { enable = true; package = pkgs.nixfmt-rs; };
      typos = { enable = true; configFile = "typos.toml"; };
    };
    settings.excludes = [ "flake.lock" ];
  };
}`,
  },
  {
    id: 'hydrajobs',
    name: 'hydrajobs',
    filePath: 'modules/hydrajobs.nix',
    category: 'flake',
    classes: ['flake'],
    summary: 'Exports CI build targets (devshell, winpooter, umbreon) consumed by Hestia matrix.',
    conditionLabel: 'flake.hydraJobs',
    packages: ['devshell', 'winpooter', 'umbreon'],
    inputsUsed: [],
    evaluate: () => ({ active: true, reason: 'Evaluated by GitHub Actions Hestia matrix' }),
    source: `{ config, ... }: {
  flake.hydraJobs = {
    devshell = config.flake.devShells.x86_64-linux.default;
    winpooter = config.flake.nixosConfigurations.winpooter.config.system.build.toplevel;
    umbreon = config.flake.nixosConfigurations.umbreon.config.system.build.toplevel;
  };
}`,
  },
  {
    id: 'disko',
    name: 'disko',
    filePath: 'modules/disko.nix',
    category: 'flake',
    classes: ['flake'],
    summary: 'Defines flake.diskoConfigurations.umbreon with /dev/disk/by-id guard, 1G ESP, LUKS2 cryptroot, Btrfs subvolumes, @root-blank hook, and 32G swapfile.',
    conditionLabel: 'flake.diskoConfigurations.umbreon',
    packages: ['disko'],
    inputsUsed: ['disko'],
    evaluate: () => ({ active: true, reason: 'Provides declarative LUKS2 + Btrfs layout for umbreon' }),
    source: `{ inputs, ... }: {
  imports = [ inputs.disko.flakeModules.default ];
  flake.diskoConfigurations.umbreon = {
    disko.devices.disk.main = {
      type = "disk";
      device = "/dev/disk/by-id/REPLACE-WITH-DISK0-NVME-ID";
      content = {
        type = "gpt";
        partitions = {
          ESP = {
            priority = 1;
            name = "ESP";
            size = "1G";
            type = "EF00";
            content = { type = "filesystem"; format = "vfat"; mountpoint = "/boot"; mountOptions = [ "fmask=0077" "dmask=0077" ]; };
          };
          luks = {
            name = "luks";
            size = "100%";
            content = {
              type = "luks";
              name = "cryptroot";
              extraFormatArgs = [ "--type" "luks2" ];
              settings = { allowDiscards = true; bypassWorkqueues = true; };
              content = {
                type = "btrfs";
                extraArgs = [ "-f" ];
                postCreateHook = ''
                  MNTPOINT=$(mktemp -d)
                  mount -t btrfs -o subvolid=5 /dev/mapper/cryptroot "$MNTPOINT"
                  trap 'umount "$MNTPOINT" || true; rmdir "$MNTPOINT" || true' EXIT
                  if [[ ! -e "$MNTPOINT/@root-blank" ]]; then
                    btrfs subvolume snapshot -r "$MNTPOINT/@root" "$MNTPOINT/@root-blank"
                  fi
                '';
                subvolumes = {
                  "/@root" = { mountpoint = "/"; mountOptions = [ "compress=zstd" "noatime" ]; };
                  "/@nix" = { mountpoint = "/nix"; mountOptions = [ "compress=zstd" "noatime" ]; };
                  "/@persist" = { mountpoint = "/persist"; mountOptions = [ "compress=zstd" "noatime" ]; };
                  "/@log" = { mountpoint = "/var/log"; mountOptions = [ "compress=zstd" "noatime" ]; };
                  "/@swap" = { mountpoint = "/.swapvol"; mountOptions = [ "noatime" ]; swap.swapfile.size = "32G"; };
                };
              };
            };
          };
        };
      };
    };
  };
}`,
  },
  {
    id: 'system',
    name: 'system',
    filePath: 'modules/system.nix',
    category: 'flake',
    classes: ['flake'],
    summary: 'Declares flake-parts perSystem target architectures (x86_64-linux, aarch64-linux, aarch64-darwin).',
    conditionLabel: 'systems',
    packages: [],
    inputsUsed: ['flake-parts'],
    evaluate: () => ({ active: true, reason: 'Defines flake-parts systems list' }),
    source: `{
  systems = [
    "x86_64-linux"
    "aarch64-linux"
    "aarch64-darwin"
  ];
}`,
  },
  {
    id: 'mkhost',
    name: 'mkhost (_lib)',
    filePath: 'modules/_lib/mkhost.nix',
    category: 'flake',
    classes: ['flake'],
    summary: 'Host builder wiring common NixOS modules, all auto-imported aspects, overlays, and Home Manager user config.',
    conditionLabel: 'Imported by modules/hosts.nix',
    packages: [],
    inputsUsed: ['nixpkgs', 'home-manager', 'determinate', 'nur', 'rust-overlay', 'agenix', 'nix-index-database', 'niri'],
    evaluate: () => ({ active: true, reason: 'Core host factory used by every nixosConfiguration' }),
    source: `{ config, inputs }:
let
  nixosModules = builtins.attrValues config.flake.modules.nixos;
  homeManagerModules = builtins.attrValues config.flake.modules.homeManager;
  dendrixOptionsModule = import ./dendrix-options.nix;
in
{ hostModule, dendrixConfig, extraModules ? [ ] }:
inputs.nixpkgs.lib.nixosSystem {
  specialArgs = { inherit inputs; };
  modules = commonNixosModules ++ nixosModules ++ [
    hostModule
    { dendrix = dendrixConfig; }
    { nixpkgs.overlays = [ inputs.rust-overlay.overlays.default inputs.niri.overlays.niri ]; }
    {
      home-manager = commonHomeManagerSettings // {
        users.\${dendrixConfig.userName} = {
          home.stateVersion = dendrixConfig.homeStateVersion;
          home.username = dendrixConfig.userName;
        };
      };
    }
  ] ++ extraModules;
}`,
  },
  {
    id: 'dendrix-options',
    name: 'dendrix-options (_lib)',
    filePath: 'modules/_lib/dendrix-options.nix',
    category: 'flake',
    classes: ['flake'],
    summary: 'Typed NixOS module options under options.dendrix.* (hostname, userName, GPU flags, isWSL, hasImpermanence).',
    conditionLabel: 'Included in commonNixosModules',
    packages: [],
    inputsUsed: [],
    evaluate: () => ({ active: true, reason: 'Provides typed host flags across all aspect modules' }),
    source: `{ lib, ... }: {
  options.dendrix = {
    hostname = lib.mkOption { type = lib.types.str; };
    userName = lib.mkOption { type = lib.types.str; default = "nixos"; };
    hasIntel = lib.mkOption { type = lib.types.bool; default = false; };
    hasNvidia = lib.mkOption { type = lib.types.bool; default = false; };
    isWSL = lib.mkOption { type = lib.types.bool; default = false; };
    hasImpermanence = lib.mkOption { type = lib.types.bool; default = false; };
    system = lib.mkOption { type = lib.types.enum [ "x86_64-linux" "aarch64-linux" ]; };
    stateVersion = lib.mkOption { type = lib.types.str; };
    homeStateVersion = lib.mkOption { type = lib.types.str; };
  };
}`,
  },
];

export interface BtrfsSubvolumeSpec {
  subvolume: string;
  mountpoint: string;
  options: string[];
  neededForBoot: boolean;
  lifecycle: 'Ephemeral (wiped every boot)' | 'Immutable Nix Store' | 'Persistent State' | 'Swapfile (NODATACOW)';
  purpose: string;
}

export const BTRFS_SUBVOLUMES: BtrfsSubvolumeSpec[] = [
  {
    subvolume: '@root-blank',
    mountpoint: '(not mounted)',
    options: ['read-only snapshot'],
    neededForBoot: false,
    lifecycle: 'Ephemeral (wiped every boot)',
    purpose: 'Empty pristine snapshot created once during install; cloned to @root on every boot.',
  },
  {
    subvolume: '@root',
    mountpoint: '/',
    options: ['subvol=@root', 'compress=zstd', 'noatime'],
    neededForBoot: false,
    lifecycle: 'Ephemeral (wiped every boot)',
    purpose: 'Active root filesystem. Archived to @old_roots/<timestamp> and replaced from @root-blank at boot.',
  },
  {
    subvolume: '@nix',
    mountpoint: '/nix',
    options: ['subvol=@nix', 'compress=zstd', 'noatime'],
    neededForBoot: false,
    lifecycle: 'Immutable Nix Store',
    purpose: 'Holds /nix/store derivations and GC roots across reboots so rebuilds stay fast.',
  },
  {
    subvolume: '@persist',
    mountpoint: '/persist',
    options: ['subvol=@persist', 'compress=zstd', 'noatime'],
    neededForBoot: true,
    lifecycle: 'Persistent State',
    purpose: 'Source of truth for /persist bind mounts (/var, /etc, and /persist/home/ell).',
  },
  {
    subvolume: '@log',
    mountpoint: '/var/log',
    options: ['subvol=@log', 'compress=zstd', 'noatime'],
    neededForBoot: true,
    lifecycle: 'Persistent State',
    purpose: 'Keeps systemd journal and boot logs separate from @root so logs survive rollbacks.',
  },
  {
    subvolume: '@swap',
    mountpoint: '/.swapvol',
    options: ['subvol=@swap', 'noatime'],
    neededForBoot: false,
    lifecycle: 'Swapfile (NODATACOW)',
    purpose: 'Dedicated no-compression subvolume holding the hibernation swapfile.',
  },
];

export interface BootStageSpec {
  id: string;
  phase: string;
  title: string;
  whatHappens: string;
  whereItRuns: string;
  mountedState: Array<{ source: string; target: string; note: string }>;
}

export const BOOT_STAGES: BootStageSpec[] = [
  {
    id: 'stage-0',
    phase: 'Stage 0',
    title: 'UEFI & systemd-boot',
    whatHappens:
      'Firmware loads systemd-boot from the unencrypted 1G FAT32 EFI partition (/boot), presenting NixOS generations and passing kernel + initrd + resume_offset parameters.',
    whereItRuns: '/dev/nvme0n1p1 (vfat ESP) -> Linux kernel + systemd initrd',
    mountedState: [
      { source: 'ESP (p1, FAT32)', target: '/boot', note: 'Contains EFI loader, kernels, and initrd images' },
    ],
  },
  {
    id: 'stage-1-luks',
    phase: 'Stage 1a',
    title: 'LUKS2 Unlock (systemd-cryptsetup)',
    whatHappens:
      'systemd-initrd prompts once for your LUKS2 passphrase and decrypts partition 2 into the block mapper device /dev/mapper/cryptroot.',
    whereItRuns: 'initrd (systemd-cryptsetup@cryptroot.service)',
    mountedState: [
      { source: 'LUKS2 partition (p2)', target: '/dev/mapper/cryptroot', note: 'Unlocked Btrfs pool (not yet mounted)' },
    ],
  },
  {
    id: 'stage-1-rollback',
    phase: 'Stage 1b',
    title: 'Btrfs Snapshot Rollback',
    whatHappens:
      'Before sysroot mounts /, rollback.service mounts the top-level Btrfs pool (subvolid=5) to /btrfs_tmp, moves the old @root to @old_roots/<timestamp>, deletes roots older than 30 days, and creates a fresh writable @root snapshot from @root-blank.',
    whereItRuns: 'initrd (rollback.service, before sysroot.mount)',
    mountedState: [
      { source: 'Btrfs subvolid=5', target: '/btrfs_tmp', note: 'Temporary mount inside initrd only' },
      { source: '@root-blank', target: '@root', note: 'Fresh read-write snapshot replaces previous /' },
    ],
  },
  {
    id: 'stage-2-mounts',
    phase: 'Stage 2',
    title: 'Subvolumes, Agenix & Impermanence Bind Mounts',
    whatHappens:
      'NixOS mounts @root (/), @nix (/nix), @persist (/persist, neededForBoot), @log (/var/log, neededForBoot), and @swap (/.swapvol). Agenix reads /persist/home/ell/.ssh/id_ed25519 to unlock passwords, then impermanence bind-mounts declared system and Home Manager paths.',
    whereItRuns: 'NixOS Stage 2 activation + Home Manager service',
    mountedState: [
      { source: '/persist/*', target: '/var/lib/*, /etc/*', note: 'System state bind mounts (hideMounts = true)' },
      { source: '/persist/home/ell/*', target: '/home/ell/*', note: 'Home Manager bind mounts via /persist' },
      { source: '/.swapvol/swapfile', target: 'swap', note: 'Active swap & hibernate target' },
    ],
  },
];

export const PERSISTED_SYSTEM_PATHS = [
  { path: '/var/log', kind: 'Subvolume (@log)', reason: 'Systemd journal and crash diagnostics across reboots (umbreon/default.nix)' },
  { path: '/var/lib/nixos', kind: 'core/impermanence.nix', reason: 'UID/GID state map so user IDs never shift' },
  { path: '/var/lib/systemd/coredump · timers', kind: 'core/impermanence.nix', reason: 'Coredumps and systemd timer timestamps' },
  { path: '/etc/machine-id', kind: 'core/impermanence.nix (File)', reason: 'Stable systemd machine identifier' },
  { path: '/etc/NetworkManager/system-connections · /var/lib/NetworkManager', kind: 'core/networking.nix', reason: 'Saved Wi-Fi, VPN profiles, and NetworkManager state' },
  { path: '/var/lib/bluetooth', kind: 'hardware/bluetooth.nix', reason: 'Paired Bluetooth device keys' },
  { path: '/var/lib/upower', kind: 'hardware/power.nix', reason: 'Historical battery charge/discharge statistics' },
  { path: '/var/lib/fwupd', kind: 'hardware/firmware.nix', reason: 'LVFS firmware update cache and history' },
  { path: '/var/lib/alsa', kind: 'hardware/audio.nix', reason: 'ALSA mixer levels saved across shutdown' },
  { path: '/var/lib/AccountsService', kind: 'desktop/plasma6.nix', reason: 'Desktop session & account metadata' },
];

export const PERSISTED_HOME_PATHS = [
  { path: 'Documents · Downloads · Pictures', kind: 'core/impermanence.nix', reason: 'Personal user directories' },
  { path: '.ssh · .gnupg', kind: 'core/impermanence.nix', reason: 'SSH keys (read by agenix) and GPG keyring' },
  { path: '.local/share/keyrings · zoxide', kind: 'core/impermanence.nix', reason: 'Desktop keyring & directory jump history' },
  { path: '.local/state/nix · .cache/nix', kind: 'core/impermanence.nix', reason: 'Nix profile state and eval cache' },
  { path: 'nix-config', kind: 'apps/nh.nix', reason: 'This flake repository referenced by nh os switch' },
  { path: '.config/BraveSoftware', kind: 'apps/brave-origin.nix', reason: 'Brave Origin browser profile, bookmarks, and sessions' },
  { path: '.local/share/fish', kind: 'core/shell.nix', reason: 'Fish interactive history and universal variables' },
  { path: '.cache/nix-index', kind: 'core/command-not-found.nix', reason: 'Local nix-index search database cache' },
  { path: '.local/share/direnv · devenv', kind: 'dev/devenv.nix', reason: 'Approved .envrc allowlists and devenv state' },
  { path: '.config/gh', kind: 'dev/gh.nix', reason: 'GitHub CLI authentication tokens and host config' },
  { path: '.local/state/wireplumber', kind: 'hardware/audio.nix', reason: 'Per-user PipeWire/WirePlumber default sinks & volumes' },
  { path: '.config/KDE · kwalletd · kwinrc · plasmashellrc', kind: 'desktop/plasma6.nix', reason: 'Plasma 6 panels, shortcuts, KWin rules, and KWallet' },
];

export function generateManualSetupCommands(opts: {
  device: string;
  swapSize: string;
  mapperName: string;
  userName: string;
}): string {
  const isNvme = opts.device.includes('nvme') || opts.device.includes('mmcblk');
  const p1 = isNvme ? `${opts.device}p1` : `${opts.device}1`;
  const p2 = isNvme ? `${opts.device}p2` : `${opts.device}2`;

  return `# 1. Partition with cfdisk (choose GPT label):
#    - Partition 1: 1G   -> Type: EFI System
#    - Partition 2: rest -> Type: Linux filesystem
sudo cfdisk ${opts.device}

# 2. Format EFI partition and initialize LUKS2 container
sudo mkfs.fat -F 32 ${p1}
sudo cryptsetup luksFormat --type luks2 ${p2}
sudo cryptsetup open ${p2} ${opts.mapperName}

# 3. Format Btrfs and create subvolumes
sudo mkfs.btrfs -f /dev/mapper/${opts.mapperName}
sudo mount /dev/mapper/${opts.mapperName} /mnt

sudo btrfs subvolume create /mnt/@root
sudo btrfs subvolume create /mnt/@nix
sudo btrfs subvolume create /mnt/@persist
sudo btrfs subvolume create /mnt/@log
sudo btrfs subvolume create /mnt/@swap

# Create the pristine read-only snapshot used for every boot rollback
sudo btrfs subvolume snapshot -r /mnt/@root /mnt/@root-blank
sudo umount /mnt

# 4. Mount subvolumes to /mnt for installation
sudo mount -o subvol=@root,compress=zstd,noatime /dev/mapper/${opts.mapperName} /mnt
sudo mkdir -p /mnt/{boot,nix,persist,var/log,.swapvol}
sudo mount ${p1} /mnt/boot
sudo mount -o subvol=@nix,compress=zstd,noatime /dev/mapper/${opts.mapperName} /mnt/nix
sudo mount -o subvol=@persist,compress=zstd,noatime /dev/mapper/${opts.mapperName} /mnt/persist
sudo mount -o subvol=@log,compress=zstd,noatime /dev/mapper/${opts.mapperName} /mnt/var/log
sudo mount -o subvol=@swap,noatime /dev/mapper/${opts.mapperName} /mnt/.swapvol

# 5. Create Btrfs swapfile (automatically sets NODATACOW) & inspect resume_offset
sudo btrfs filesystem mkswapfile --size ${opts.swapSize} --uuid clear /mnt/.swapvol/swapfile
sudo btrfs inspect-internal map-swapfile -r /mnt/.swapvol/swapfile
sudo swapon /mnt/.swapvol/swapfile

# 6. Copy your agenix SSH key into /persist BEFORE nixos-install!
sudo mkdir -p /mnt/persist/home/${opts.userName}/.ssh
# Copy id_ed25519 into /mnt/persist/home/${opts.userName}/.ssh/ and chmod 600

# 7. Get UUIDs for /boot and LUKS2, update modules/_hosts/umbreon/default.nix, and install
sudo blkid ${p1} ${p2}
sudo nixos-generate-config --no-filesystems --root /mnt
sudo nixos-install --flake /mnt/persist/home/${opts.userName}/nix-config#umbreon`;
}

export function generateDiskoSnippet(opts: {
  device: string;
  swapSize: string;
  mapperName: string;
}): string {
  return `# 1. Identify Disk 0 (477G target, NOT Windows Disk 1!) by persistent ID:
ls -l /dev/disk/by-id/nvme-*

# 2. Set \`device\` in modules/disko.nix to Disk 0's /dev/disk/by-id/... path, then run:
sudo nix --experimental-features "nix-command flakes" run github:nix-community/disko/latest -- \\
  --mode destroy,format,mount --flake .#umbreon

# 3. Inspect ESP + LUKS2 UUIDs and swapfile resume_offset for modules/_hosts/umbreon/default.nix:
sudo blkid
sudo btrfs inspect-internal map-swapfile -r /mnt/.swapvol/swapfile

# Active layout summary for ${opts.device}:
#   ESP    -> 1G (EF00, vfat @ /boot)
#   luks   -> 100% -> /dev/mapper/${opts.mapperName} (LUKS2 + allowDiscards + bypassWorkqueues)
#   Btrfs  -> @root (/), @root-blank (ro), @nix (/nix), @persist (/persist), @log (/var/log), @swap (${opts.swapSize} swapfile)`;
}

export function generateHostNixSnippet(cfg: DendrixConfig): string {
  const lines = [
    `    ${cfg.hostname || 'custom-host'} = mkHost {`,
    `      hostModule = ./_hosts/${cfg.hostname || 'custom-host'};`,
    `      dendrixConfig = {`,
    `        hostname = "${cfg.hostname || 'custom-host'}";`,
    `        userName = "${cfg.userName || 'ell'}";`,
    ...(cfg.isWSL ? [`        isWSL = true;`] : []),
    ...(cfg.hasIntel ? [`        hasIntel = true;`] : []),
    ...(cfg.hasNvidia ? [`        hasNvidia = true;`] : []),
    ...(cfg.hasImpermanence ? [`        hasImpermanence = true;`] : []),
    `        system = "${cfg.system}";`,
    `        stateVersion = "${cfg.stateVersion}";`,
    `        homeStateVersion = "${cfg.homeStateVersion}";`,
    `      };`,
  ];

  if (cfg.isWSL) {
    lines.push(`      extraModules = [`);
    lines.push(`        inputs.nixos-wsl.nixosModules.default`);
    lines.push(`      ];`);
  }

  lines.push(`    };`);
  return lines.join('\n');
}

export function generateHostDefaultNix(cfg: DendrixConfig): string {
  const hostName = cfg.hostname || 'custom-host';
  const wslBlock = cfg.isWSL
    ? `\n  wsl.enable = true;\n  wsl.defaultUser = config.dendrix.userName;`
    : `\n  imports = [\n    ./hardware-configuration.nix\n  ];`;

  const impermanenceBlock =
    cfg.hasImpermanence && !cfg.isWSL
      ? `\n\n  boot.initrd.luks.devices."cryptroot" = {\n    device = "/dev/disk/by-uuid/REPLACE-WITH-LUKS-UUID";\n    allowDiscards = true;\n  };\n\n  fileSystems."/persist".neededForBoot = true;\n  fileSystems."/var/log".neededForBoot = true;\n  swapDevices = [ { device = "/.swapvol/swapfile"; } ];\n  boot.resumeDevice = "/dev/mapper/cryptroot";`
      : '';

  const primeBlock =
    cfg.hasIntel && cfg.hasNvidia && !cfg.isWSL
      ? `\n\n  hardware.nvidia.prime = {\n    offload = {\n      enable = true;\n      enableOffloadCmd = true;\n    };\n    intelBusId = "PCI:0@0:2:0";\n    nvidiaBusId = "PCI:1@0:0:0";\n  };`
      : '';

  return `# modules/_hosts/${hostName}/default.nix\n{ config, ... }: {${wslBlock}${impermanenceBlock}${primeBlock}

  nixpkgs.hostPlatform = config.dendrix.system;
  networking.hostName = config.dendrix.hostname;
  system.stateVersion = config.dendrix.stateVersion;
}`;
}
