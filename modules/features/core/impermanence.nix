{ inputs, ... }:
{
  flake.modules.nixos.impermanence =
    {
      config,
      lib,
      pkgs,
      ...
    }:
    {
      # Always import the NixOS module so Home Manager persistence options exist
      imports = [ inputs.impermanence.nixosModules.impermanence ];

      config = lib.mkIf (config.dendrix.hasImpermanence && !config.dendrix.isWSL) {
        # Required by home.persistence when hiding mounts for non-root users
        programs.fuse.userAllowOther = true;

        # Ensure /persist and /var/log are mounted in Stage 1 before activation
        fileSystems."/persist".neededForBoot = true;
        fileSystems."/var/log".neededForBoot = true;

        # Use systemd in initrd for deterministic LUKS unlock -> rollback ordering
        boot.initrd.systemd = {
          enable = true;
          services.rollback = {
            description = "Rollback Btrfs @root subvolume to pristine @root-blank";
            wantedBy = [ "initrd.target" ];
            after = [
              "initrd-parse-etc.service"
              "systemd-cryptsetup@cryptroot.service"
            ];
            before = [ "sysroot.mount" ];
            unitConfig.DefaultDependencies = "no";
            serviceConfig.Type = "oneshot";
            path = with pkgs; [
              btrfs-progs
              coreutils
              findutils
              util-linux
            ];
            script = ''
              mkdir -p /btrfs_tmp
              mount -t btrfs -o subvolid=5 /dev/mapper/cryptroot /btrfs_tmp

              if [[ -e /btrfs_tmp/@root ]]; then
                mkdir -p /btrfs_tmp/@old_roots
                timestamp=$(date --date="@$(stat -c %Y /btrfs_tmp/@root)" "+%Y-%m-%d_%H:%M:%S")
                mv /btrfs_tmp/@root "/btrfs_tmp/@old_roots/$timestamp"
              fi

              delete_subvolume_recursively() {
                IFS=$'\n'
                for i in $(btrfs subvolume list -o "$1" | cut -f 9- -d ' '); do
                  delete_subvolume_recursively "/btrfs_tmp/$i"
                done
                btrfs subvolume delete "$1"
              }

              for i in $(find /btrfs_tmp/@old_roots/ -maxdepth 1 -mtime +30); do
                delete_subvolume_recursively "$i"
              done

              btrfs subvolume snapshot /btrfs_tmp/@root-blank /btrfs_tmp/@root
              umount /btrfs_tmp
            '';
          };
        };

        environment.persistence."/persist/system" = {
          enable = true;
          hideMounts = true;
          directories = [
            "/var/log"
            "/var/lib/bluetooth"
            "/var/lib/nixos"
            "/var/lib/systemd/coredump"
            "/var/lib/systemd/timers"
            "/etc/NetworkManager/system-connections"
          ];
          files = [
            "/etc/machine-id"
          ];
        };
      };
    };

  flake.modules.homeManager.impermanence =
    { osConfig, lib, ... }:
    lib.mkIf (osConfig.dendrix.hasImpermanence && !osConfig.dendrix.isWSL) {
      home.persistence."/persist/home/${osConfig.dendrix.userName}" = {
        allowOther = true;
        directories = [
          "nix-config"
          "Documents"
          "Downloads"
          "Pictures"
          ".ssh"
          ".gnupg"
          ".local/share/direnv"
          ".local/share/keyrings"
          ".local/share/zoxide"
          ".local/state/nix"
          ".config/BraveSoftware"
          ".cache/nix"
        ];
        files = [
          ".local/share/fish/fish_history"
        ];
      };
    };
}
