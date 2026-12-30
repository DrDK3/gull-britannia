"""Two measurements on pictures of the cove (agent cove, O-130): how grey the town is from above, and how the white gull
stands against what is behind it. First the pictures, then this (reports/agents/cove.md has the first readings):
  tools/cinema/quiet.sh node tools/cinema/frames.cjs <url> <outdir> balanced . tools/cove/views.json
  python3 tools/cove/measure.py <outdir> above|gull
"""
import sys,glob,os
import numpy as np
from PIL import Image, ImageFilter
def lab(p):
    a=np.asarray(Image.open(p).convert('RGB')).astype(float)/255
    a=np.where(a>.04045,((a+.055)/1.055)**2.4,a/12.92)
    M=np.array([[.4124,.3576,.1805],[.2126,.7152,.0722],[.0193,.1192,.9505]])
    x=a@M.T/np.array([.9505,1,1.089]); f=np.where(x>.008856,np.cbrt(x),7.787*x+16/116)
    return np.stack([116*f[...,1]-16,500*(f[...,0]-f[...,1]),200*(f[...,1]-f[...,2])],-1)
def above(d):
    rows=[]
    for p in sorted(glob.glob(d+'/a*.jpg')):
        q=lab(p); L,a,b=q[...,0],q[...,1],q[...,2]; C=np.hypot(a,b)
        # town only: leave out sky and water (blue-green, b<-2 and smooth) and green ground (a<-6)
        blur=np.asarray(Image.open(p).convert('L').filter(ImageFilter.GaussianBlur(6))).astype(float); g=np.hypot(*np.gradient(blur))
        town=(a>-6)&~((b<-3)&(g<1.2))
        rows.append((os.path.basename(p),town.mean(),L[town].std(),C[town].mean(),np.hypot(a[town].std(),b[town].std()),(C[town]>15).mean()))
    print('frame            town  L-spread  chroma  hue-spread  vivid')
    for r in rows: print(f'{r[0]:18s} {r[1]:.2f}  {r[2]:5.1f}   {r[3]:5.1f}   {r[4]:5.1f}   {r[5]*100:4.1f}%')
    m=np.mean([r[1:] for r in rows],0); print(f'mean               {m[0]:.2f}  {m[1]:5.1f}   {m[2]:5.1f}   {m[3]:5.1f}   {m[4]*100:4.1f}%')
def gull(d):
    print('place               pixels  bird L  behind L  difference  within 10 of its ground')
    for p in sorted(glob.glob(d+'/g*_on.jpg')):
        on,off=lab(p),lab(p.replace('_on','_off')); D=np.sqrt(((on-off)**2).sum(-1))
        H,W=D.shape; m=D>5; m[:int(H*.12)]=False
        big=np.zeros_like(m); big[int(H*.36):int(H*.76),int(W*.38):int(W*.62)]=True; m&=big
        img=Image.fromarray((m*255).astype('uint8')).filter(ImageFilter.MedianFilter(5)); m=np.asarray(img)>0
        ring=(np.asarray(img.filter(ImageFilter.MaxFilter(25)))>0)&~m
        if m.sum()<20: print(os.path.basename(p),'no bird'); continue
        edge=m&~(np.asarray(img.filter(ImageFilter.MinFilter(5)))>0)
        diff=np.abs(on[...,0]-off[...,0])
        print(f'{os.path.basename(p)[:-7]:18s} {m.sum():6d}  {on[...,0][m].mean():5.1f}   {off[...,0][ring].mean():5.1f}    {on[...,0][m].mean()-off[...,0][ring].mean():+5.1f}      {(D[m]<14).mean()*100:3.0f}% of bird, {(diff[edge]<10).mean()*100:3.0f}% of outline')
d=sys.argv[1]
(above if sys.argv[2]=='above' else gull)(d)
