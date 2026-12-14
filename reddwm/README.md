# reddwm

A small, lightweight Linux desktop built on **Arch Linux** and the
[dwm](https://dwm.suckless.org/) window manager. It is meant for VirtualBox and
for an old laptop.

This is the base build: an installer that puts a minimal Arch system on a disk,
builds dwm from source with our `config.h`, and starts it on login.

## Why Arch

- Small base: `pacstrap` installs only the packages we list, nothing else.
- dwm is not in the official repos, so we build it from source anyway. Arch's
  `base-devel` group gives us the compiler toolchain for that.
- Recent packages without a release cycle, which suits a project we keep
  updating.
- Trade-off: it is rolling, so updates need attention (`pacman -Syu` now and
  then, and read the Arch news when it asks). Debian stable would be calmer.

## What you get

- Arch Linux, BIOS or UEFI boot (GRUB), NetworkManager (`nmcli`).
- dwm 6.5 built with `dwm/config.h`: tiling layout, 9 tags, status line with
  date, time and battery.
- kitty (terminal), zsh (shell, with a small `.zshrc`), dmenu (launcher), vim,
  git, curl.
- On VirtualBox: guest utilities for clipboard and automatic display resize.

## Packages

All packages are in `packages/pacman.txt`. Add one per line to include it in a
new install. `base-devel` and `git` are there so you can build and change dwm on
the machine itself.

## Install in VirtualBox

1. Download the **Arch Linux ISO** from https://archlinux.org/download/.
2. In VirtualBox, create a VM: Linux / Arch Linux (64-bit), 2 GB RAM or more,
   20 GB disk, 2 CPUs, display controller VMSVGA, and the ISO attached to the
   optical drive. Enable EFI in Settings > System only if you want UEFI;
   the default is BIOS and works fine.
3. Start the VM and boot the live ISO.
4. Get the repo and run the installer:

   ```sh
   pacman -Sy --noconfirm git
   git clone <this repo URL> /root/reddwm
   /root/reddwm/install/install-to-disk.sh /dev/sda
   ```

5. Answer the prompts: hostname, user name, timezone, keyboard layout. Type
   `YES` to confirm the disk erase. Then set the user's password when asked.
6. When it finishes, power off, remove the ISO from the VM's optical drive, and
   start the VM again.
7. Log in on the first console (tty1) with your user. dwm starts by itself.

The installer erases the whole disk it is given. Check the device name with
`lsblk` first. On NVMe disks use `/dev/nvme0n1`.

## Install on an old laptop

Same steps as above, from a USB stick made with the Arch ISO (`dd` or Ventoy).
Make sure you pass the right disk and that no data you need is on it.

If Wi-Fi does not work after install, you may need the wireless firmware from
`linux-firmware`, which is already in the package list. Check with `nmcli device`.

## Using dwm

`Super` is the Windows key on a real keyboard. In VirtualBox it is usually
forwarded to the guest. If not, change `MODKEY` in `dwm/config.h`.

| Keys | Action |
| --- | --- |
| Super+Shift+Enter | open kitty |
| Super+p | launcher (dmenu) |
| Super+Shift+c | close window |
| Super+j / Super+k | focus next / previous window |
| Super+Enter | move focused window to master |
| Super+h / Super+l | shrink / grow master area |
| Super+i / Super+d | more / fewer windows in master area |
| Super+t / Super+f / Super+m | tiled / floating / monocle layout |
| Super+Space | toggle layout |
| Super+Shift+Space | toggle floating for focused window |
| Super+1 ... Super+9 | show tag 1 ... 9 |
| Super+Shift+1 ... 9 | send window to tag 1 ... 9 |
| Super+b | show / hide the bar |
| Super+Ctrl+l | lock the screen (slock) |
| Super+Shift+q | quit dwm (log out) |

## Layout of this repo

```
packages/pacman.txt        packages installed into the new system
install/install-to-disk.sh runs on the Arch live ISO: partitions, pacstrap, bootloader
install/chroot-setup.sh    runs inside the new system: users, services, dwm build, dotfiles
dwm/config.h               dwm configuration (copied over upstream config.h before building)
home/                      dotfiles copied to the user's home (.xinitrc, .zprofile, .zshrc, kitty)
```

## Changing things

- Keys, colors, fonts, tags, rules: edit `dwm/config.h`. The installer builds
  dwm from upstream source with this file, so after a change either reinstall
  or rebuild dwm by hand:
  `cp dwm/config.h /path/to/dwm-6.5/ && make -C /path/to/dwm-6.5 clean install PREFIX=/usr/local`.
- dwm version: `DWM_VERSION` (default 6.5). Set `DWM_SHA256` to the upstream
  tarball checksum to make the build check it.
- Session and shell: edit files under `home/`.

## Status

Early base build. The scripts were checked with `shellcheck` and `config.h`
was syntax-checked against dwm's types, but a full install has **not** been run
yet in a VirtualBox VM. Expect some fixes on the first real run.
