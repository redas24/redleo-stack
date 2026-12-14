#!/usr/bin/env bash
# reddwm: install a minimal Arch Linux with dwm onto a disk.
#
# Run from the Arch Linux live ISO (VirtualBox or the old laptop), as root:
#   pacman -Sy --noconfirm git
#   git clone <this repo> /root/reddwm
#   /root/reddwm/install/install-to-disk.sh /dev/sda
#
# WARNING: this ERASES the whole target disk.
set -euo pipefail

REPO_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
PKG_FILE="$REPO_DIR/packages/pacman.txt"
MNT=/mnt

die() { echo "error: $*" >&2; exit 1; }
ask() { # ask VAR "prompt" default
	local var="$1" prompt="$2" default="$3" value
	read -r -p "$prompt [$default]: " value
	printf -v "$var" '%s' "${value:-$default}"
}

[ "$(id -u)" -eq 0 ] || die "run as root (on the Arch live ISO)"
[ -f "$PKG_FILE" ] || die "package list not found: $PKG_FILE"
command -v pacstrap >/dev/null || die "pacstrap not found: are you on the Arch live ISO?"

DISK="${1:-}"
if [ -z "$DISK" ]; then
	lsblk -d -o NAME,SIZE,MODEL
	read -r -p "Target disk (e.g. /dev/sda): " DISK
fi
[ -b "$DISK" ] || die "$DISK is not a block device"

echo
lsblk "$DISK"
echo
echo "ALL DATA ON $DISK WILL BE ERASED."
read -r -p "Type YES to continue: " confirm
[ "$confirm" = "YES" ] || die "aborted, nothing changed"

ask HOSTNAME_ "Hostname" "reddwm"
ask USERNAME "Login user name" "user"
ask TIMEZONE "Timezone" "Europe/Warsaw"
ask KEYBOARD "Keyboard layout (console and X)" "pl"

if [ -d /sys/firmware/efi ]; then MODE=uefi; else MODE=bios; fi
echo "Boot mode: $MODE"

# Partition name helper: /dev/sda -> /dev/sda1, /dev/nvme0n1 -> /dev/nvme0n1p1
part() { case "$DISK" in *[0-9]) echo "${DISK}p$1" ;; *) echo "${DISK}$1" ;; esac; }

umount -R "$MNT" 2>/dev/null || true
wipefs --all --force "$DISK"
sgdisk --zap-all "$DISK" >/dev/null

if [ "$MODE" = uefi ]; then
	sgdisk -n 1:0:+512M -t 1:ef00 -c 1:"EFI" "$DISK"
else
	sgdisk -n 1:0:+1M -t 1:ef02 -c 1:"BIOSBOOT" "$DISK"
fi
sgdisk -n 2:0:0 -t 2:8300 -c 2:"ROOT" "$DISK"
partprobe "$DISK"
sleep 2

if [ "$MODE" = uefi ]; then
	mkfs.fat -F 32 -n EFI "$(part 1)"
fi
mkfs.ext4 -F -L reddwm-root "$(part 2)"

mount "$(part 2)" "$MNT"
if [ "$MODE" = uefi ]; then
	mount --mkdir "$(part 1)" "$MNT/boot"
fi

# Read the package list: strip comments and blank lines.
mapfile -t PACKAGES < <(sed -e 's/#.*$//' -e '/^[[:space:]]*$/d' -e 's/[[:space:]]*$//' "$PKG_FILE")

pacstrap -K "$MNT" "${PACKAGES[@]}"
genfstab -U "$MNT" >> "$MNT/etc/fstab"

# Copy the repo into the new system so the chroot step can build dwm from it.
rm -rf "$MNT/root/reddwm"
cp -r "$REPO_DIR" "$MNT/root/reddwm"

arch-chroot "$MNT" /root/reddwm/install/chroot-setup.sh \
	"$DISK" "$MODE" "$HOSTNAME_" "$USERNAME" "$TIMEZONE" "$KEYBOARD"

umount -R "$MNT"
echo
echo "Done. Remove the live ISO and reboot. Log in on tty1 and dwm starts."
