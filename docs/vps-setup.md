# VPS setup runbook: `redleo-vps` on Oracle Cloud Free Tier

Built on 2026-12-11. This file records what was done, so the server can be rebuilt
from scratch. **No IP addresses, OCIDs, keys or passwords go in this repo.**

## What it is

| Item | Value |
|---|---|
| Provider | Oracle Cloud Infrastructure (OCI), Always Free tier |
| Region | UK South (London) |
| Instance name | `redleo-vps` |
| OS | Oracle Linux 9 (aarch64) — chosen over Ubuntu |
| Shape | Ampere `VM.Standard.A1.Flex` (Always Free: up to 4 OCPU / 24 GB in total) |
| Boot volume | 100 GB (Always Free allows 200 GB total block storage) |
| Network | VCN `redleo-vcn`, subnet `redleo-public-subnet` |
| Public IP | Ephemeral public IPv4 (added after creation) |
| Login user | `opc` (SSH key only) |
| Tailscale name | `redleo-vnic` |

## 1. SSH key (on redlab)

```bash
ssh-keygen -t ed25519 -C "redlab" -f ~/.ssh/oracle_vps
cat ~/.ssh/oracle_vps.pub   # paste this into Oracle when creating the instance
```

## 2. Create the instance (Oracle console)

Compute → Instances → Create instance:
- Name `redleo-vps`, image **Oracle Linux 9**, shape **Ampere VM.Standard.A1.Flex**
- New VCN + public subnet, public IPv4 on
- Paste the public key from step 1

Gotcha: London often says **"Out of host capacity"** for Ampere. Retry later or
try another availability domain (AD-2 failed first, then it worked).

## 3. First login and updates

```bash
ssh -i ~/.ssh/oracle_vps opc@<PUBLIC_IP>
sudo dnf update -y
```

## 4. Tailscale

```bash
curl -fsSL https://tailscale.com/install.sh | sh
sudo tailscale up            # open the printed link and approve the device
sudo firewall-cmd --permanent --zone=trusted --add-interface=tailscale0
sudo firewall-cmd --reload
```

## 5. Docker CE + compose plugin

```bash
sudo dnf config-manager --add-repo https://download.docker.com/linux/rhel/docker-ce.repo
sudo dnf install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
sudo systemctl enable --now docker
sudo usermod -aG docker opc   # log out and back in afterwards
docker run --rm hello-world
```

## 6. Close public SSH

In the Oracle console: Networking → VCN `redleo-vcn` → Default Security List →
**removed the ingress rule for port 22 from 0.0.0.0/0**. SSH now only works over
Tailscale.

On redlab, `~/.ssh/config`:

```
Host vps
    HostName redleo-vnic
    User opc
    IdentityFile ~/.ssh/oracle_vps
```

Connect with `ssh vps`.

## If Tailscale breaks

Public SSH is closed, so use the Oracle console's **Cloud Shell / instance console
connection**, or temporarily add the port 22 ingress rule back (only from your
home IP), fix Tailscale, then remove the rule again.

## Still to do
- [ ] fail2ban / automatic security updates (`dnf-automatic`)
- [ ] Backups of service data
- [x] First service or agent on the VPS (content agent 2026-12-11, website 2026-12-12: see [website.md](website.md))
