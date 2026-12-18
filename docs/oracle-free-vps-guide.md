# How I built a free VPS on Oracle Cloud (beginner guide)

A short guide to the server that runs my website [redas23.com](https://redas23.com)
and my AI agents. It costs nothing on Oracle's **Always Free** tier. I built it in
December 2026 coming back into networking after my HND, so every step says
**what** to do and **why**.

My exact build notes are in [vps-setup.md](vps-setup.md). This page is the
friendly version for anyone who wants to do the same.

> Free tier limits change. Check Oracle's "Always Free" page before you start.
> When I built mine, Ampere (ARM) servers allowed up to 4 CPU cores and 24 GB RAM
> in total, plus 200 GB of disk.

## What you end up with

```
Your PC ──Tailscale (private VPN)──► VPS: Oracle Linux 9 + Docker
                                        │
Visitors ──► Cloudflare ◄──tunnel───────┘  (website, no open ports)
```

- A Linux server that is always on, in a data centre near you.
- **No open ports to the internet.** You log in over a private VPN, and the
  website goes out through a Cloudflare Tunnel. Bots scanning the internet find
  nothing to attack.

## What you need

- An Oracle Cloud account (a card is needed to verify you; Always Free resources
  are not charged).
- A Linux or macOS computer, or Windows with WSL, to log in from.
- A free [Tailscale](https://tailscale.com) account.
- Optional, for a website: a domain on Cloudflare (free plan).

## Step 1: Make an SSH key

```bash
ssh-keygen -t ed25519 -C "my-pc" -f ~/.ssh/oracle_vps
cat ~/.ssh/oracle_vps.pub
```

**Why:** an SSH key is like a password that never leaves your computer. The
`.pub` file is the public half: you give it to Oracle. The other file is the
private half: never share it. `ed25519` is a modern, short and strong key type.

## Step 2: Create the server

In the Oracle console: **Compute → Instances → Create instance**.

1. **Name:** anything, for example `my-vps`.
2. **Image:** Oracle Linux 9 (I prefer it over Ubuntu; it is Red Hat style and
   uses `dnf`).
3. **Shape:** Ampere `VM.Standard.A1.Flex`. Pick how many cores and RAM, within
   the free limit.
4. **Networking:** create a new **VCN** (your private network in the cloud) and a
   **public subnet**, and tick **assign a public IPv4 address**. You need the
   public IP only for the first login.
5. **SSH keys:** paste the `.pub` key from step 1.
6. **Boot volume:** I used 100 GB.

**Common problem: "Out of host capacity".** Free ARM servers are popular, so the
region can be full. Try another availability domain (AD), or try again later.
Mine failed in one AD and worked in another.

## Step 3: First login and updates

```bash
ssh -i ~/.ssh/oracle_vps opc@<PUBLIC_IP>
sudo dnf update -y
```

**Why:** `opc` is the default user on Oracle Linux. `-i` tells SSH which key to
use. `dnf update` installs every security fix released since the image was made.
Do this first, before you install anything else.

## Step 4: Install Tailscale (private VPN)

```bash
curl -fsSL https://tailscale.com/install.sh | sh
sudo tailscale up
sudo firewall-cmd --permanent --zone=trusted --add-interface=tailscale0
sudo firewall-cmd --reload
```

**Why:** Tailscale puts your PC and the VPS on one private network, even though
they are in different places. `tailscale up` prints a link: open it and approve
the server. The two `firewall-cmd` lines tell the server's firewall
(`firewalld`) to trust traffic that arrives through Tailscale, so SSH keeps
working once the public port is closed in step 6.

Install Tailscale on your own PC too, and check the server's Tailscale name in
the Tailscale admin page.

## Step 5: Install Docker

```bash
sudo dnf config-manager --add-repo https://download.docker.com/linux/rhel/docker-ce.repo
sudo dnf install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
sudo systemctl enable --now docker
sudo usermod -aG docker opc
```

Log out and back in, then test:

```bash
docker run --rm hello-world
```

**Why:** Docker runs each app in its own box (a container), so apps don't mess up
the server or each other. The first line adds Docker's official package source.
`enable --now` starts Docker and makes it start after a reboot. `usermod` lets
`opc` use Docker without `sudo`; it only takes effect after you log in again.

## Step 6: Close public SSH

First check you can log in over Tailscale:

```bash
ssh -i ~/.ssh/oracle_vps opc@<TAILSCALE_NAME>
```

Then in the Oracle console: **Networking → your VCN → Security Lists → Default
Security List** and **remove the ingress rule for port 22 from 0.0.0.0/0**.

**Why:** `0.0.0.0/0` means "the whole internet". Bots try to log in to every
public port 22 all day. With the rule gone, SSH only works through Tailscale.
Oracle's Security List is a cloud firewall that sits in front of the server, on
top of `firewalld` on the server itself.

Make logging in shorter with `~/.ssh/config` on your PC:

```
Host vps
    HostName <TAILSCALE_NAME>
    User opc
    IdentityFile ~/.ssh/oracle_vps
```

Now `ssh vps` is all you type.

**Locked out?** If Tailscale stops working, use the Oracle console's **Cloud
Shell** or the instance's **console connection**, or add port 22 back for your
home IP only, fix it, then remove the rule again.

## Step 7 (optional): A website with no open ports

I run my site with two Docker containers: **Caddy** serves the HTML, and
**cloudflared** opens a tunnel *out* to Cloudflare. Visitors reach Cloudflare,
and Cloudflare sends the traffic down the tunnel. No web port is opened on the
server.

In short:
1. Move your domain's DNS to Cloudflare.
2. In Cloudflare Zero Trust, create a tunnel and copy its token.
3. Point the tunnel's public hostname at the web container (`http://web:80`).
4. Put the token in a `.env` file next to `compose.yaml` on the VPS and run
   `docker compose up -d`.

My full setup and the errors I hit are in [website.md](website.md), and the
files are in [../site/](../site/).

## Golden rules

- Never share or commit your private key, tokens, `.env` files, IP addresses or
  Oracle OCIDs.
- Keep everything updated: `sudo dnf update -y` now and then.
- Keep notes as you go. Writing this runbook is how I learn.

## What's next on my server

- `fail2ban` and automatic security updates (`dnf-automatic`)
- Backups of service data
