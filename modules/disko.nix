{ inputs, ... }:
{
  imports = [
    inputs.disko.flakeModules.default
  ];

  # Declarative GPT + LUKS2 + Btrfs reference layout for umbreon.
  # Can be applied directly with `nix run github:nix-community/disko -- --mode disko`
  # or mirrored manually with cfdisk + cryptsetup + mkfs.btrfs + btrfs subvolume.
  flake.diskoConfigurations.umbreon = {
    disko.devices = {
      disk = {
        main = {
          type = "disk";
          # Replace with your actual NVMe device before running disko (check `lsblk`)
          device = "/dev/nvme0n1";
          content = {
            type = "gpt";
            partitions = {
              ESP = {
                size = "1G";
                type = "EF00";
                content = {
                  type = "filesystem";
                  format = "vfat";
                  mountpoint = "/boot";
                  mountOptions = [
                    "fmask=0077"
                    "dmask=0077"
                  ];
                };
              };
              luks = {
                size = "100%";
                content = {
                  type = "luks";
                  name = "cryptroot";
                  settings = {
                    allowDiscards = true;
                  };
                  content = {
                    type = "btrfs";
                    extraArgs = [ "-f" ];
                    postCreateHook = ''
                      MNTPOINT=$(mktemp -d)
                      mount -t btrfs -o subvolid=5 /dev/mapper/cryptroot "$MNTPOINT"
                      trap 'umount "$MNTPOINT"; rmdir "$MNTPOINT"' EXIT
                      btrfs subvolume snapshot -r "$MNTPOINT/@root" "$MNTPOINT/@root-blank"
                    '';
                    subvolumes = {
                      "/@root" = {
                        mountpoint = "/";
                        mountOptions = [
                          "compress=zstd"
                          "noatime"
                        ];
                      };
                      "/@nix" = {
                        mountpoint = "/nix";
                        mountOptions = [
                          "compress=zstd"
                          "noatime"
                        ];
                      };
                      "/@persist" = {
                        mountpoint = "/persist";
                        mountOptions = [
                          "compress=zstd"
                          "noatime"
                        ];
                      };
                      "/@log" = {
                        mountpoint = "/var/log";
                        mountOptions = [
                          "compress=zstd"
                          "noatime"
                        ];
                      };
                      "/@swap" = {
                        mountpoint = "/.swapvol";
                        mountOptions = [ "noatime" ];
                        swap.swapfile.size = "32G";
                      };
                    };
                  };
                };
              };
            };
          };
        };
      };
    };
  };
}
