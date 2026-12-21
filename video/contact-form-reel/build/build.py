import json, subprocess, sys
from PIL import Image, ImageDraw, ImageFont
FPS=30; TOTAL=12.0
CX,CY,CW,CH=64,440,952,723
PAPER="#F3EFE6"; INK="#14161A"
FONT="/opt/android-studio/jbr/lib/fonts/Inter-SemiBold.otf"
AR=CH/CW
# name, voice_start, voice_end, src_start, (cx,cy,w)
SHOTS=[("S1",0.0,2.0,1.0,(1730,1100,2200)),
 ("S2",2.0,3.0,3.5,(1780,1050,1800)),
 ("S3",3.0,4.0,8.0,(1660,1050,1700)),
 ("S4",4.0,4.5,17.0,(2045,1400,1900)),
 ("S5",4.5,5.833,18.3,(1600,1800,1300)),
 ("S6",5.833,7.0,22.0,(1330,1750,1300)),
 ("S7",7.0,9.0,24.5,(1700,950,1900)),
 ("S8",9.0,12.0,28.0,(1650,1050,2300))]
def box(c):
    cx,cy,w=c; h=round(w*AR); x=min(max(cx-w//2,0),3840-w); y=min(max(cy-h//2,0),2160-h); return w,h,x,y
def tocard(c,px,py):  # 4K point -> canvas coords
    w,h,x,y=box(c); s=CW/w; return CX+(px-x)*s, CY+(py-y)*s, s
# ---- layers
def rr(d,xy,r,fill=None,outline=None,width=0): d.rounded_rectangle(xy,r,fill=fill,outline=outline,width=width)
under=Image.new("RGBA",(1080,1920),(0,0,0,0)); d=ImageDraw.Draw(under)
d.rectangle([CX+10,CY+10,CX+CW+9,CY+CH+9],fill=INK)
under.save("L_under.png")
over=Image.new("RGBA",(1080,1920),(0,0,0,0)); d=ImageDraw.Draw(over)
d.rectangle([CX-3,CY-3,CX+CW+2,CY+CH+2],outline=INK,width=3)
f=ImageFont.truetype(FONT,40); txt="TEST YOUR CONTACT FORM"; tw=d.textlength(txt,font=f)
bw,bh=tw+56,40+28+10; bx=(1080-bw)/2
rr(d,[bx,330,bx+bw,330+bh],14,fill=PAPER,outline=INK,width=3)
d.text((540,330+bh/2),txt,font=f,fill=INK,anchor="mm")
d.rectangle([64,1860,1016,1867],fill=(20,22,26,51))
over.save("L_over.png")
# ---- subtitles ASS
words=json.load(open("vo_words.json"))
script="Does your contact form actually work? Test it. Add your name, your email, and a message. Cloudflare checks you're human. Hit send. And there it is: message sent. Simple as that.".split()
assert len(words)==len(script),(len(words),len(script))
chunks=[[0,1],[2,3],[4,5],[6,7],[8,9,10],[11,12],[13,14,15],[16],[17,18,19],[20,21],[22,23,24,25],[26,27],[28,29,30]] if False else None
# explicit chunking by word index
chunks=[(0,2),(2,4),(4,6),(6,8),(8,11),(11,13),(13,16),(16,17),(17,19),(19,20)]  # placeholder, replaced below
idx_groups=[["Does","your"],["contact","form"],["actually","work?"],["Test","it."],["Add","your","name,"],["your","email,"],["and","a","message."],["Cloudflare","checks"],["you're","human."],["Hit","send."],["And","there","it","is:"],["message","sent."],["Simple","as","that."]]
flat=[w for g in idx_groups for w in g]; assert flat==script,(flat,script)
def ts(t):
    t=max(t,0); cs=round(t*100); h=cs//360000; m=cs//6000%60; s=cs//100%60; return f"{h}:{m:02d}:{s:02d}.{cs%100:02d}"
FR=1/FPS
ev=[]; k=0
for g in idx_groups:
    ws=words[k:k+len(g)]; k+=len(g)
    end=ws[-1]["e"]+2*FR
    if k<len(words): end=min(end,words[k]["s"])
    for j,w in enumerate(ws):
        st=ws[j]["s"] if j>0 else ws[0]["s"]
        en=ws[j+1]["s"] if j<len(ws)-1 else end
        parts=[]
        for i,tok in enumerate(g):
            if i==j: parts.append("{\\c&H3FD2FF&}"+tok.upper()+"{\\c&HFFFFFF&}")
            else: parts.append(tok)
        text=" ".join(parts)
        if len("".join([t for t in g])) + len(g)-1 > 16: # break into two lines
            text=" ".join(parts[:1])+"\\N"+" ".join(parts[1:]) if len(g)==2 else text
        anim="{\\fscx85\\fscy85\\alpha&HFF&\\t(0,100,\\fscx100\\fscy100\\alpha&H00&)}" if j==0 else ""
        ev.append(f"Dialogue: 0,{ts(st)},{ts(en)},Sub,,0,0,0,,{{\\pos(540,1330)}}{anim}{text}")
# circles
def ellipse(cx,cy,rx,ry,st,en,draw=0.267):
    k=0.5523; a=lambda v:f"{v:.1f}"
    p=f"m 0 {a(ry)} b 0 {a(ry*(1-k))} {a(rx*(1-k))} 0 {a(rx)} 0 b {a(rx*(1+k))} 0 {a(2*rx)} {a(ry*(1-k))} {a(2*rx)} {a(ry)} b {a(2*rx)} {a(ry*(1+k))} {a(rx*(1+k))} {a(2*ry)} {a(rx)} {a(2*ry)} b {a(rx*(1-k))} {a(2*ry)} 0 {a(ry*(1+k))} 0 {a(ry)}"
    x0,y0=cx-rx,cy-ry
    clip0=f"\\clip({x0-10:.0f},{y0-10:.0f},{x0-10:.0f},{y0+2*ry+10:.0f})"
    clip1=f"\\clip({x0-10:.0f},{y0-10:.0f},{x0+2*rx+10:.0f},{y0+2*ry+10:.0f})"
    return (f"Dialogue: 1,{ts(st)},{ts(en)},Circ,,0,0,0,,{{\\an7\\pos({x0:.0f},{y0:.0f}){clip0}\\t(0,{int(draw*1000)},{clip1})\\p1}}{p}")
# S5 badge circle (src ~19.0 badge center at 4K ~ (1584,1728)); S6 send button
sh={n:(vs,ve,ss,c) for n,vs,ve,ss,c in SHOTS}
bx_,by_,s5=tocard(sh["S5"][3],1583,1660)
ev.append(ellipse(bx_,by_,0.5*857*s5*1.0+30,0.5*230*s5+40,4.75,5.8))
sx_,sy_,s6=tocard(sh["S6"][3],1310,1814)
ev.append(ellipse(sx_,sy_,0.5*500*s6+30,0.5*170*s6+36,6.1,7.0))
# progress bar fill
bar=f"Dialogue: 2,{ts(0)},{ts(TOTAL)},Bar,,0,0,0,,{{\\an7\\pos(64,1860)\\clip(64,1860,64,1868)\\t(0,{int(TOTAL*1000)},\\clip(64,1860,1016,1868))\\p1}}m 0 0 l 952 0 952 8 0 8"
hdr=f"""[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 2
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name,Fontname,Fontsize,PrimaryColour,SecondaryColour,OutlineColour,BackColour,Bold,Italic,Underline,StrikeOut,ScaleX,ScaleY,Spacing,Angle,BorderStyle,Outline,Shadow,Alignment,MarginL,MarginR,MarginV,Encoding
Style: Sub,Inter SemiBold,76,&H00FFFFFF,&H00FFFFFF,&H001A1614,&H8C1A1614,0,0,0,0,100,100,-0.8,0,1,6,6,2,64,64,0,1
Style: Circ,Inter SemiBold,40,&HFFFFFFFF,&HFFFFFFFF,&H00FF6B2D,&H00000000,0,0,0,0,100,100,0,0,1,6,0,7,0,0,0,1
Style: Bar,Inter SemiBold,40,&H001F5AFF,&H001F5AFF,&H001F5AFF,&H00000000,0,0,0,0,100,100,0,0,1,0,0,7,0,0,0,1

[Events]
Format: Layer,Start,End,Style,Name,MarginL,MarginR,MarginV,Effect,Text
"""
open("sub.ass","w").write(hdr+"\n".join(ev+[bar])+"\n")
# ---- ffmpeg graph
inputs=["-i","stab.mp4","-i","L_under.png","-i","L_over.png","-f","lavfi","-i",f"color=c={PAPER}:s=1080x1920:r={FPS}:d={TOTAL}","-i","vo_raw.wav"]
fc=[f"[0:v]split={len(SHOTS)}"+"".join(f"[i{i}]" for i in range(len(SHOTS)))]; names=[]
grade="eq=contrast=1.08:saturation=1.06,curves=all='0/0.047 1/0.9'"
for si,(n,vs,ve,ss,c) in enumerate(SHOTS):
    w,h,x,y=box(c); dur=ve-vs
    if n=="S8":
        fc.append(f"[i{si}]trim=start={ss}:end={ss+0.05},setpts=PTS-STARTPTS,crop={w}:{h}:{x}:{y},scale={CW}:{CH}:flags=lanczos,fps={FPS},{grade},tpad=stop_mode=clone:stop_duration={dur},trim=duration={dur},setpts=PTS-STARTPTS[{n}]")
    else:
        fc.append(f"[i{si}]trim=start={ss}:duration={dur+0.1},setpts=PTS-STARTPTS,crop={w}:{h}:{x}:{y},scale={CW}:{CH}:flags=lanczos,fps={FPS},{grade},trim=duration={dur},setpts=PTS-STARTPTS[{n}]")
    names.append(f"[{n}]")
fc.append("".join(names)+f"concat=n={len(SHOTS)}:v=1:a=0[cards]")
fc.append(f"[3:v][1:v]overlay=0:0[b1];[b1][cards]overlay={CX}:{CY}[b2];[b2][2:v]overlay=0:0[b3]")
fc.append("[b3]drawbox=x=0:y=0:w=iw:h=ih:color=white@0.35:t=fill:enable='between(t,2.0,2.034)+between(t,3.0,3.034)',ass=sub.ass:fontsdir=/opt/android-studio/jbr/lib/fonts[v]")
fc.append(f"[4:a]aresample=48000,pan=stereo|c0=c0|c1=c0,volume=-3.7dB,alimiter=limit=0.89:attack=5:release=50,apad=whole_dur={TOTAL},atrim=duration={TOTAL}[a]")
out=sys.argv[1]
cmd=["ffmpeg","-v","error","-y",*inputs,"-filter_complex",";".join(fc),"-map","[v]","-map","[a]","-r",str(FPS),"-c:v","libx264","-profile:v","high","-preset","slow","-crf","16","-maxrate","14M","-bufsize","28M","-pix_fmt","yuv420p","-colorspace","bt709","-color_primaries","bt709","-color_trc","bt709","-c:a","aac","-b:a","192k","-ar","48000","-movflags","+faststart","-t",str(TOTAL),out]
subprocess.run(cmd,check=True)
print("ok",out)
