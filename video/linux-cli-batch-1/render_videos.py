#!/usr/bin/env python3
"""Render silent vertical (1080x1920) terminal-style guide videos.

Each video is a list of actions on a timeline:
  C(text)        on-screen caption (persists until the next C)
  S(name, p, d)  scene: "term" (shell log), "tiles" (window layout), "nvim", "end"
  TY(text)       type a command at the current prompt
  OUT(lines)     print output lines
  P(text)        set the shell prompt
  CLR()          clear the shell log
  W(sec)         hold still
"""
import subprocess
import sys

from PIL import Image, ImageDraw, ImageFont

W, H, FPS = 1080, 1920, 30
CPS = 22.0  # typing speed, characters per second

FD = "/usr/share/fonts/truetype/dejavu/"
MONO32 = ImageFont.truetype(FD + "DejaVuSansMono.ttf", 32)
MONO26 = ImageFont.truetype(FD + "DejaVuSansMono.ttf", 26)
SANS_CAP = ImageFont.truetype(FD + "DejaVuSans-Bold.ttf", 58)
SANS_LABEL = ImageFont.truetype(FD + "DejaVuSans-Bold.ttf", 34)
SANS_BOLD26 = ImageFont.truetype(FD + "DejaVuSans-Bold.ttf", 26)
SANS_FOOT = ImageFont.truetype(FD + "DejaVuSans.ttf", 40)

BG = (11, 15, 22)
WIN = (22, 26, 36)
BAR = (36, 41, 54)
FG = (230, 237, 243)
GREEN = (126, 231, 135)
BLUE = (121, 192, 255)
GREY = (139, 148, 158)
ACCENT = (88, 166, 255)
TILE = (30, 36, 48)
TILE_EDGE = (70, 78, 96)
STATUS_BG = (38, 110, 70)
NVIM_STATUS = (58, 70, 94)
LH = 44  # terminal line height

BRAND_WM = "redas23.com  ·  @reddas24"


# ---------- timeline helpers ----------

def C(text):
    return {"k": "cap", "text": text}


def S(name, p=None, d=0.0):
    return {"k": "scene", "name": name, "p": p or {}, "d": d}


def TILES(title, tiles, status=None, d=3.0):
    return S("tiles", {"title": title, "tiles": tiles, "status": status}, d)


def CLR():
    return {"k": "clear"}


def P(text):
    return {"k": "prompt", "text": text}


def TY(text):
    return [{"k": "type", "text": text, "d": len(text) / CPS}]


def OUT(lines, step=0.3):
    return {"k": "out", "lines": lines, "step": step, "d": len(lines) * step + 0.2}


def PAUSE(d):
    return {"k": "wait", "d": d}


def tile(fx, fy, fw, fh, name, lines, active=False):
    return dict(fx=fx, fy=fy, fw=fw, fh=fh, name=name, lines=lines, active=active)


# ---------- drawing ----------

def win(d, box, title):
    x0, y0, x1, y1 = box
    d.rounded_rectangle(box, radius=28, fill=WIN)
    d.rounded_rectangle((x0, y0, x1, y0 + 56), radius=28, fill=BAR)
    d.rectangle((x0, y0 + 30, x1, y0 + 56), fill=BAR)
    for i, c in enumerate(((255, 95, 86), (255, 189, 46), (39, 201, 63))):
        cx, cy = x0 + 30 + i * 30, y0 + 28
        d.ellipse((cx - 9, cy - 9, cx + 9, cy + 9), fill=c)
    d.text((x0 + 130, y0 + 15), title, font=MONO26, fill=GREY)


def scene_term(d, box, title, log, typing, blink):
    win(d, box, title)
    x0, y0, x1, y1 = box
    bx, by = x0 + 36, y0 + 56 + 24
    rows = (y1 - 24 - by) // LH
    vis = list(log) + ([typing] if typing else [])
    vis = vis[-rows:]
    y = by
    for segs in vis:
        x = bx
        for text, color in segs:
            d.text((x, y), text, font=MONO32, fill=color)
            x += MONO32.getlength(text)
        y += LH
    if typing and blink:
        last_x = bx + sum(MONO32.getlength(t) for t, _ in typing)
        ly = y - LH
        d.rectangle((last_x + 2, ly + 6, last_x + MONO32.getlength("M") + 2, ly + LH - 8), fill=FG)


def scene_tiles(d, box, title, tiles, status):
    win(d, box, title)
    x0, y0, x1, y1 = box
    sb = 64 if status else 0
    ix0, iy0 = x0 + 24, y0 + 56 + 24
    ix1, iy1 = x1 - 24, y1 - 24 - sb
    iw, ih = ix1 - ix0, iy1 - iy0
    for t in tiles:
        tx0 = ix0 + t["fx"] * iw + 8
        ty0 = iy0 + t["fy"] * ih + 8
        tx1 = ix0 + (t["fx"] + t["fw"]) * iw - 8
        ty1 = iy0 + (t["fy"] + t["fh"]) * ih - 8
        d.rounded_rectangle(
            (tx0, ty0, tx1, ty1), radius=18, fill=TILE,
            outline=ACCENT if t["active"] else TILE_EDGE,
            width=5 if t["active"] else 2,
        )
        y = ty0 + 18
        if t["name"]:
            d.text((tx0 + 20, ty0 + 14), t["name"], font=SANS_BOLD26,
                   fill=ACCENT if t["active"] else GREY)
            y = ty0 + 52
        for ln in t["lines"]:
            if y > ty1 - 30:
                break
            d.text((tx0 + 20, y), ln, font=MONO26, fill=FG)
            y += 36
    if status:
        sy0, sy1 = y1 - 24 - 52, y1 - 24
        d.rectangle((x0 + 24, sy0, x1 - 24, sy1), fill=STATUS_BG)
        d.text((x0 + 40, sy0 + 12), status, font=MONO26, fill=(255, 255, 255))


def scene_nvim(d, box, title, lines, status, cmd):
    win(d, box, title)
    x0, y0, x1, y1 = box
    bx, by = x0 + 24, y0 + 56 + 14
    rows = (y1 - 14 - by) // LH
    for r in range(rows - 2):
        y = by + r * LH
        if r < len(lines):
            text, color = lines[r]
            d.text((bx + 8, y), text, font=MONO32, fill=color)
        else:
            d.text((bx + 8, y), "~", font=MONO32, fill=BLUE)
    sy = by + (rows - 2) * LH
    d.rectangle((x0 + 1, sy, x1 - 1, sy + LH - 6), fill=NVIM_STATUS)
    d.text((bx + 8, sy + 4), status, font=MONO26, fill=FG)
    d.text((bx + 8, sy + LH), cmd, font=MONO32, fill=FG)


def scene_end(d, sub):
    f1 = ImageFont.truetype(FD + "DejaVuSans-Bold.ttf", 120)
    f2 = ImageFont.truetype(FD + "DejaVuSans-Bold.ttf", 76)
    f3 = ImageFont.truetype(FD + "DejaVuSans.ttf", 44)
    f0 = ImageFont.truetype(FD + "DejaVuSans-Bold.ttf", 40)

    def center(y, s, f, c):
        w = d.textlength(s, font=f)
        d.text(((W - w) / 2, y), s, font=f, fill=c)

    center(620, "REDLEO LAB", f0, ACCENT)
    center(740, "redas23.com", f1, FG)
    center(920, "@reddas24", f2, ACCENT)
    center(1060, sub, f3, GREY)


def wrap(text, fnt, maxw):
    lines, cur = [], ""
    for w in text.split():
        cand = w if not cur else cur + " " + w
        if fnt.getlength(cand) <= maxw:
            cur = cand
        else:
            lines.append(cur)
            cur = w
    if cur:
        lines.append(cur)
    return lines


# ---------- timeline evaluation ----------

def state_at(actions, t):
    st = dict(cap="", scene=("term", {}), log=[], typing=None, prompt="$ ")
    t0 = 0.0
    for a in actions:
        if t < t0:
            break
        d = a.get("d", 0.0)
        end = t0 + d
        k = a["k"]
        if k == "cap":
            st["cap"] = a["text"]
        elif k == "scene":
            st["scene"] = (a["name"], a.get("p", {}))
        elif k == "prompt":
            st["prompt"] = a["text"]
        elif k == "clear":
            st["log"] = []
        elif k == "type":
            if t >= end:
                st["log"].append([(st["prompt"], GREEN), (a["text"], FG)])
            else:
                n = int(len(a["text"]) * (t - t0) / d) if d > 0 else 0
                st["typing"] = [(st["prompt"], GREEN), (a["text"][:n], FG)]
        elif k == "out":
            step = a.get("step", 0.3)
            for i, ln in enumerate(a["lines"]):
                if t >= t0 + i * step:
                    st["log"].append([(ln, FG)])
        t0 = end
    return st


def render_frame(actions, t, total, label):
    st = state_at(actions, t)
    img = Image.new("RGB", (W, H), BG)
    d = ImageDraw.Draw(img)
    name, p = st["scene"]
    if name == "end":
        scene_end(d, p["sub"])
        return img

    d.text((60, 56), label, font=SANS_LABEL, fill=ACCENT)
    for i, ln in enumerate(wrap(st["cap"], SANS_CAP, 960)[:3]):
        d.text((60, 120 + i * 76), ln, font=SANS_CAP, fill=FG)

    box = (60, 400, 1020, 1560)
    blink = int(t * 2) % 2 == 0
    if name == "term":
        scene_term(d, box, p.get("title", "bash"), st["log"], st["typing"], blink)
    elif name == "tiles":
        scene_tiles(d, box, p["title"], p["tiles"], p.get("status"))
    elif name == "nvim":
        scene_nvim(d, box, p["title"], p["lines"], p["status"], p["cmd"])

    ww = d.textlength(BRAND_WM, font=SANS_FOOT)
    d.text(((W - ww) / 2, 1790), BRAND_WM, font=SANS_FOOT, fill=GREY)
    prog = min(1.0, t / total)
    d.rectangle((60, 1640, 1020, 1648), fill=(40, 46, 58))
    d.rectangle((60, 1640, 60 + 960 * prog, 1648), fill=ACCENT)
    return img


def check(actions):
    for a in actions:
        if a["k"] == "cap":
            n = len(wrap(a["text"], SANS_CAP, 960))
            if n > 3:
                print("WARN caption too long:", a["text"], file=sys.stderr)
        if a["k"] in ("type", "out"):
            lines = [a["text"]] if a["k"] == "type" else a["lines"]
            for ln in lines:
                if MONO32.getlength(ln) > 880:
                    print("WARN terminal line too wide:", ln, file=sys.stderr)


def build(actions, label, out_path, hold=1.0):
    check(actions)
    for a in actions:
        if a["k"] in ("scene", "wait"):
            a["d"] = a.get("d", 0.0) * hold
    total = sum(a.get("d", 0.0) for a in actions)
    n = round(total * FPS)
    print(f"{out_path}: {total:.1f}s, {n} frames", file=sys.stderr)
    cmd = [
        "ffmpeg", "-y", "-loglevel", "error",
        "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
        "-an", "-c:v", "libx264", "-preset", "medium", "-crf", "20",
        "-pix_fmt", "yuv420p", "-movflags", "+faststart", out_path,
    ]
    proc = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    for i in range(n):
        img = render_frame(actions, i / FPS, total, label)
        proc.stdin.write(img.tobytes())
    proc.stdin.close()
    proc.wait()
    if proc.returncode != 0:
        raise SystemExit("ffmpeg failed")


# ---------- layouts ----------

def lay1(a=0):
    return [tile(0, 0, 1, 1, "kitty", ["$ "], a == 0)]


def lay2(a=0):
    return [
        tile(0, 0, .5, 1, "kitty", ["$ "], a == 0),
        tile(.5, 0, .5, 1, "nvim", ["~", "~"], a == 1),
    ]


def lay3(a=0):
    return [
        tile(0, 0, .5, 1, "kitty", ["$ "], a == 0),
        tile(.5, 0, .5, .5, "nvim", ["~", "~"], a == 1),
        tile(.5, .5, .5, .5, "htop", ["CPU [|||||      41%]", "MEM [||         18%]"], a == 2),
    ]


def tmux1():
    return [tile(0, 0, 1, 1, "", ["[opc@vps ~]$ "], True)]


def tmux2():
    return [
        tile(0, 0, .5, 1, "", ["[opc@vps ~]$ docker ps"], True),
        tile(.5, 0, .5, 1, "", ["[opc@vps ~]$ "], False),
    ]


def tmux3(a=0):
    return [
        tile(0, 0, .5, 1, "", ["[opc@vps ~]$ htop", "CPU [|||||      41%]"], a == 0),
        tile(.5, 0, .5, .5, "", ["[opc@vps ~]$ "], a == 1),
        tile(.5, .5, .5, .5, "", ["[opc@vps ~]$ ranger"], a == 2),
    ]


def ranger(sel=0):
    names = ["html/", "README.md", "compose.yaml"]
    left = [("> " if i == sel else "  ") + n for i, n in enumerate(names)]
    if sel == 2:
        right = ["services:", "  web:", "    image: caddy:2", "    restart: unless-stopped"]
    else:
        right = ["  index.html", "  style.css"]
    return [tile(0, 0, .42, 1, "", left, True), tile(.42, 0, .58, 1, "", right, False)]


# ---------- videos ----------

BIND_LINES = [
    "bind = $mainMod, Q, exec, kitty",
    "bind = $mainMod, C, killactive,",
    "bind = $mainMod, V, togglefloating,",
    "bind = $mainMod, J, togglesplit,",
    "bind = $mainMod, 1, workspace, 1",
]

TMUX_STATUS = '[lab] 0:bash*   "redleo-vps"'

NV_BEFORE = [("services:", FG), ("  web:", FG), ("    image: caddy:2", FG)]
NV_AFTER = NV_BEFORE + [("    restart: unless-stopped", FG)]


def video_hyprland():
    a = []
    a += [C("Mouse-free desktop: windows tile themselves"), TILES("Hyprland", lay1(), d=3)]
    a += [C("Hyprland: a tiling window manager for Wayland"), S("term", {"title": "bash"}), CLR(), P("$ ")]
    a += TY("grep ^bind ~/.config/hypr/hyprland.conf")
    a += [OUT(BIND_LINES, 0.3), C("Keys are plain text. Edit them, reload, done."), PAUSE(1.5)]
    a += [C("Super + Q opens a terminal. Open another, it splits."), TILES("Hyprland", lay2(1), d=3)]
    a += [C("Third window. Nothing to resize, nothing to drag."), TILES("Hyprland", lay3(2), d=2.5)]
    a += [C("Super + arrow keys move focus between windows."), TILES("Hyprland", lay3(0), d=2),
          TILES("Hyprland", lay3(1), d=2)]
    a += [C("Super + V floats a window. Super + C closes it."), TILES("Hyprland", lay2(0), d=3)]
    a += [C("Workspaces: Super + 1, 2, 3 are separate desktops."),
          TILES("Hyprland", lay1(), status="[1] 2  3  4", d=3)]
    a += [C("No wasted space. Everything from the keyboard."), TILES("Hyprland", lay3(1), d=3)]
    a += [S("end", {"sub": "Linux CLI series · part 1 of 3"}, d=3)]
    return a


def video_tmux():
    a = []
    a += [C("Close SSH and your work keeps running"), S("term", {"title": "vps"}), CLR(), P("$ ")]
    a += TY("ssh vps") + [PAUSE(0.5), P("[opc@vps ~]$ ")]
    a += [C("Start a tmux session on my server")]
    a += TY("tmux new -s lab") + [PAUSE(0.5)]
    a += [TILES("tmux", tmux1(), status=TMUX_STATUS, d=2.5)]
    a += [C("Ctrl+b, then %: split left and right"), TILES("tmux", tmux2(), status=TMUX_STATUS, d=3)]
    a += [C('Ctrl+b, then ": split top and bottom'), TILES("tmux", tmux3(0), status=TMUX_STATUS, d=2.5)]
    a += [C("Ctrl+b, then arrow keys: move between panes"),
          TILES("tmux", tmux3(1), status=TMUX_STATUS, d=2),
          TILES("tmux", tmux3(2), status=TMUX_STATUS, d=2)]
    a += [C("Ctrl+b, then d: detach. The session keeps running"),
          S("term", {"title": "vps"}), CLR(), P("[opc@vps ~]$ "),
          OUT(["[detached (from session lab)]"], 0.3), PAUSE(1.0)]
    a += TY("exit") + [OUT(["logout", "Connection to vps closed."], 0.4), PAUSE(0.8), P("$ ")]
    a += [C("Disconnect, reconnect, same screen")]
    a += TY("ssh -t vps 'tmux attach -t lab'") + [PAUSE(0.6)]
    a += [TILES("tmux", tmux3(0), status=TMUX_STATUS, d=3)]
    a += [S("end", {"sub": "Linux CLI series · part 2 of 3"}, d=3)]
    return a


def video_nvim():
    a = []
    a += [C("Edit files on the server. No GUI, no mouse"),
          TILES("opc@vps: ~/site", ranger(0), d=3)]
    a += [C("ranger: a file manager that runs in the terminal"), TILES("opc@vps: ~/site", ranger(1), d=1.5),
          TILES("opc@vps: ~/site", ranger(2), d=1.5)]
    a += [C("Press e in ranger to open the file in Neovim"),
          S("nvim", {"title": "nvim compose.yaml", "lines": NV_BEFORE,
                     "status": " compose.yaml", "cmd": ""}, d=2.5)]
    a += [C("i = insert mode. Esc = back to normal mode"),
          S("nvim", {"title": "nvim compose.yaml", "lines": NV_AFTER,
                     "status": " compose.yaml  [+]", "cmd": "-- INSERT --"}, d=3)]
    a += [C(":wq saves and quits"),
          S("nvim", {"title": "nvim compose.yaml", "lines": NV_AFTER,
                     "status": " compose.yaml", "cmd": ":wq"}, d=2)]
    a += [C("Check the file before you run it"), S("term", {"title": "vps"}), CLR(), P("[opc@vps site]$ ")]
    a += TY("docker compose config -q") + [PAUSE(1.0)]
    a += [C("Quiet means the file is valid"), PAUSE(2.5)]
    a += [S("end", {"sub": "Linux CLI series · part 3 of 3"}, d=3)]
    return a


if __name__ == "__main__":
    out_dir = sys.argv[1]
    build(video_hyprland(), "PART 1/3 · TILING WM", f"{out_dir}/linux-tiling-wm-hyprland.mp4", hold=1.2)
    build(video_tmux(), "PART 2/3 · TMUX", f"{out_dir}/linux-tmux-survive-disconnect.mp4", hold=1.4)
    build(video_nvim(), "PART 3/3 · NEOVIM + RANGER", f"{out_dir}/linux-neovim-ranger-server.mp4", hold=1.65)
