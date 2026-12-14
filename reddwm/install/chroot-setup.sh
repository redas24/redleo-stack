#!/usr/bin/env bash
# reddwm: runs inside the new system (called by install-to-disk.sh via arch-chroot).
# Arguments: DISK MODE HOSTNAME USERNAME TIMEZONE KEYBOARD
set -euo pipefail

DISK="$1"; MODE="$2"; HOST="$3"; USER_NAME="$4"; TZ_NAME="$5"; KBD="$6"
REPO_DIR=/root/reddwm
DWM_VERSION="${DWM_VERSION:-6.5}"
DWM_URL="https://dl.suckless.org/dwm/dwm-${DWM_VERSION}.tar.gz"
DWM_SHA256="${DWM_SHA256:-}"   # set to the upstream checksum to enable verification

die() { echo "error: $*" >&2; exit 1; }

# Time, locale, keyboard, hostname.
ln -sf "/usr/share/zoneinfo/$TZ_NAME" /etc/localtime
hwclock --systohc
sed -i 's/^#en_US.UTF-8 UTF-8/en_US.UTF-8 UTF-8/' /etc/locale.gen
locale-gen
echo "LANG=en_US.UTF-8" > /etc/locale.conf
echo "KEYMAP=$KBD" > /etc/vconsole.conf
echo "$HOST" > /etc/hostname
cat > /etc/hosts <<HOSTS
127.0.0.1 localhost
::1       localhost
127.0.1.1 $HOST.localdomain $HOST
HOSTS

# Users and sudo. Root login is locked; the normal user gets sudo through wheel.
useradd -m -G wheel -s /usr/bin/zsh "$USER_NAME"
echo "Set a password for $USER_NAME:"
passwd "$USER_NAME"
passwd -l root >/dev/null
sed -i 's/^# %wheel ALL=(ALL:ALL) ALL/%wheel ALL=(ALL:ALL) ALL/' /etc/sudoers
visudo -c >/dev/null

# Services.
systemctl enable NetworkManager

# VirtualBox guest tools (clipboard, auto-resize) only when running inside VirtualBox.
if [ "$(systemd-detect-virt 2>/dev/null || true)" = oracle ]; then
	pacman -S --needed --noconfirm virtualbox-guest-utils
	systemctl enable vboxservice.service
fi

# Bootloader.
if [ "$MODE" = uefi ]; then
	grub-install --target=x86_64-efi --efi-directory=/boot --bootloader-id=reddwm
else
	grub-install --target=i386-pc "$DISK"
fi
grub-mkconfig -o /boot/grub/grub.cfg

# Build and install dwm from source with the reddwm config.h.
BUILD_DIR="$(mktemp -d)"
trap 'rm -rf "$BUILD_DIR"' EXIT
curl -fsSL -o "$BUILD_DIR/dwm.tar.gz" "$DWM_URL" || die "could not download $DWM_URL"
if [ -n "$DWM_SHA256" ]; then
	echo "$DWM_SHA256  $BUILD_DIR/dwm.tar.gz" | sha256sum -c - || die "checksum mismatch"
fi
tar -xzf "$BUILD_DIR/dwm.tar.gz" -C "$BUILD_DIR"
SRC="$BUILD_DIR/dwm-$DWM_VERSION"
cp "$REPO_DIR/dwm/config.h" "$SRC/config.h"
make -C "$SRC" clean install PREFIX=/usr/local

# Session files for the user.
HOME_DIR="/home/$USER_NAME"
cp -r "$REPO_DIR/home/." "$HOME_DIR/"
chmod 755 "$HOME_DIR/.xinitrc"
sed -i "s/REDDWM_KBD:-pl/REDDWM_KBD:-$KBD/" "$HOME_DIR/.xinitrc"
chown -R "$USER_NAME:$USER_NAME" "$HOME_DIR"

echo "chroot setup finished."
