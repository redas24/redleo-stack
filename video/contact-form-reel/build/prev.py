import subprocess,re,sys
src=open("build.py").read()
ns={}
exec(src.split("# ---- layers")[0].replace("import json, subprocess, sys","import sys"),ns)
SHOTS=ns["SHOTS"]; box=ns["box"]
pics=[]
for n,vs,ve,ss,c in SHOTS:
    w,h,x,y=box(c); d=ve-vs
    for tag,t in (("a",ss),("m",ss+d/2),("b",ss+d-0.05)):
        f=f"frames/p_{n}{tag}.png"; pics.append(f)
        subprocess.run(["ffmpeg","-v","error","-y","-ss",f"{t:.2f}","-i","stab.mp4","-frames:v","1","-vf",f"crop={w}:{h}:{x}:{y},scale=400:304,drawtext=text='{n}{tag} {t:.1f}':x=4:y=4:fontsize=22:fontcolor=yellow:box=1",f],check=True)
inp=sum([["-i",p] for p in pics],[])
N=len(pics); lay="|".join(f"{(i%6)*400}_{(i//6)*304}" for i in range(N))
subprocess.run(["ffmpeg","-v","error","-y",*inp,"-filter_complex","".join(f"[{i}:v]" for i in range(N))+f"xstack=inputs={N}:layout={lay}","-frames:v","1","frames/prev.jpg"],check=True)
