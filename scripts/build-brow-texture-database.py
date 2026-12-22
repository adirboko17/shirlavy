#!/usr/bin/env python3
"""Build the brow-simulator texture database from Shir's real AFTER photos.

Sources are the 16 public before/after result images in public/slots/results-*.webp.
Each image's AFTER half is rotated upright, the prominent brow is isolated by
local skin-vs-hair darkness inside a hand-checked brow band, and the real hair
texture is stored as a transparent sprite in an atlas. The JSON database keeps
source, style, median pigment colour and thickness/centre profiles per result.

Requires: pillow, numpy, opencv-python-headless.
Run from the repository root: python3 scripts/build-brow-texture-database.py
"""
import cv2,numpy as np,os,json
from PIL import Image,ImageDraw
root=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
boxes={
'combo-1':(430,135,790,330),'combo-2':(165,190,505,260),'combo-3':(210,185,580,270),'combo-4':(130,85,610,205),
'combo-5':(125,190,545,300),'combo-6':(105,175,575,300),'combo-7':(115,165,505,255),'combo-8':(230,150,590,245),
'micro-1':(100,245,545,330),'micro-2':(225,180,610,290),'micro-3':(150,70,660,330),'micro-4':(145,175,625,270),
'micro-5':(160,90,560,330),'micro-6':(165,205,585,290),'micro-7':(215,40,640,340),'micro-8':(355,30,680,335)}
quality={'combo-1':.82,'combo-2':.78,'combo-3':.95,'combo-4':.8,'combo-5':.95,'combo-6':.95,'combo-7':.85,'combo-8':.82,
'micro-1':.9,'micro-2':.95,'micro-3':.55,'micro-4':.98,'micro-5':.5,'micro-6':.95,'micro-7':.55,'micro-8':.55}
lines={
'combo-1':[(20,45),(180,80),(340,165)],'combo-2':[(10,35),(170,25),(330,35)],'combo-3':[(10,55),(190,25),(360,55)],'combo-4':[(10,75),(240,35),(470,95)],
'combo-5':[(10,75),(210,45),(410,85)],'combo-6':[(10,55),(230,45),(460,105)],'combo-7':[(10,25),(190,30),(380,65)],'combo-8':[(10,55),(180,35),(350,70)],
'micro-1':[(10,55),(220,35),(435,55)],'micro-2':[(10,70),(190,35),(375,85)],'micro-3':[(25,90),(255,95),(485,205)],'micro-4':[(10,55),(240,35),(470,60)],
'micro-5':[(25,75),(200,105),(375,195)],'micro-6':[(10,60),(210,35),(410,60)],'micro-7':[(25,70),(210,110),(400,235)],'micro-8':[(25,55),(160,130),(305,240)]}
flip={'combo-1','micro-8'}
outdir=os.path.join(root,'public/assets/brow-simulator'); os.makedirs(outdir,exist_ok=True); os.makedirs('/tmp/browwork/sprites',exist_ok=True)
meta=[]
for name,(x0,y0,x1,y1) in boxes.items():
 p=os.path.join(root,'public/slots',f'results-{name}.webp')
 im=np.array(Image.open(p).convert('RGB').crop((540,0,1080,1010)).rotate(-90,expand=True))
 crop=im[y0:y1,x0:x1].copy(); h,w=crop.shape[:2]
 lab=cv2.cvtColor(crop,cv2.COLOR_RGB2LAB).astype(np.float32); L=lab[:,:,0]*100/255
 skin=cv2.morphologyEx(L,cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(41,25))); skin=cv2.GaussianBlur(skin,(0,0),8)
 diff=skin-L
 band=np.zeros((h,w),np.uint8); cv2.polylines(band,[np.array(lines[name],np.int32)],False,1,65 if name=='micro-5' else 82,cv2.LINE_AA)
 band=cv2.GaussianBlur(band.astype(np.float32),(0,0),10); band=np.clip(band*1.5,0,1)
 vals=diff[band>0.7]
 lo,hi=np.percentile(vals,[58,94])
 alpha=np.maximum(np.clip((diff-5)/28,0,1),np.clip((60-L)/28,0,1)) if name in {'micro-3','micro-5','micro-7','micro-8','combo-4'} else np.clip((diff-max(3,lo))/(max(18,hi-lo)),0,1)
 r,g,b=[crop[:,:,i].astype(np.float32) for i in range(3)]; alpha*=np.clip(1.18-(r-g)/110,0.35,1)
 alpha*=band
 yy,xx=np.mgrid[0:h,0:w]; edge=np.minimum(np.minimum(xx,w-1-xx)/14,np.minimum(yy,h-1-yy)/10); alpha*=np.clip(edge,0,1)
 alpha=cv2.GaussianBlur(alpha,(0,0),0.9)
 # Clean the sprite: remove the faint skin/shadow rectangle, keep hair + pigment only.
 alpha=np.clip((alpha-0.22)/0.68,0,1)**1.55
 # Column shape mask around the measured brow centre/thickness, feathered.
 col_center=np.full(w,np.nan); col_thick=np.zeros(w)
 for xx2 in range(w):
  ys2=np.where(alpha[:,xx2]>0.22)[0]
  if len(ys2)>=3:
   col_center[xx2]=(ys2.min()+ys2.max())/2; col_thick[xx2]=ys2.max()-ys2.min()+1
 valid=~np.isnan(col_center)
 if valid.sum()>10:
  xs_idx=np.arange(w)
  col_center=np.interp(xs_idx,xs_idx[valid],col_center[valid])
  col_thick=np.interp(xs_idx,xs_idx[valid],col_thick[valid])
  col_center=cv2.GaussianBlur(col_center.reshape(1,-1),(0,0),6).ravel()
  col_thick=cv2.GaussianBlur(col_thick.reshape(1,-1),(0,0),6).ravel()
  dist=np.abs(np.arange(h)[:,None]-col_center[None,:])
  shape=np.clip(1.25-dist/np.maximum(8,col_thick[None,:]*0.72),0,1)
  alpha*=shape
 ys,xs=np.where(alpha>0.08); bx0,bx1,by0,by1=xs.min(),xs.max(),ys.min(),ys.max(); pad=8
 bx0=max(0,bx0-pad); bx1=min(w-1,bx1+pad); by0=max(0,by0-pad); by1=min(h-1,by1+pad)
 sub_rgb=crop[by0:by1+1,bx0:bx1+1]; sub_a=alpha[by0:by1+1,bx0:bx1+1]
 if name in flip: sub_rgb=sub_rgb[:,::-1]; sub_a=sub_a[:,::-1]
 strong=sub_a>0.55; col=np.median(sub_rgb[strong],axis=0) if strong.sum()>20 else np.median(sub_rgb.reshape(-1,3),axis=0)
 # Normalise: straighten the brow centreline to the sprite middle so the
 # renderer can warp it cleanly along any client's detected brow curve.
 rgba=np.dstack([sub_rgb,(sub_a*255).astype(np.uint8)]); sprite=Image.fromarray(rgba,'RGBA')
 scale=min(492/sprite.width,140/sprite.height)
 nw,nh=max(1,int(sprite.width*scale)),max(1,int(sprite.height*scale)); sprite=sprite.resize((nw,nh),Image.LANCZOS)
 arr=np.array(sprite).astype(np.float32)
 # Horizontal end taper (fine tail, softer head) baked into alpha.
 fade=np.ones(nw,np.float32)
 tail_n=max(4,int(nw*.07)); head_n=max(3,int(nw*.04))
 fade[:tail_n]=np.linspace(.12,1,tail_n); fade[-head_n:]=np.linspace(1,.55,head_n)
 arr[:,:,3]*=fade[None,:]
 norm=np.zeros((160,512,4),np.float32); xoff=(512-nw)//2
 centers_raw=np.full(nw,nh/2,np.float32)
 for xx2 in range(nw):
  ys2=np.where(arr[:,xx2,3]>55)[0]
  if len(ys2)>=3: centers_raw[xx2]=(ys2.min()+ys2.max())/2
 centers_raw=cv2.GaussianBlur(centers_raw.reshape(1,-1),(0,0),10).ravel()
 for xx2 in range(nw):
  column=arr[:,xx2]; center=centers_raw[xx2]
  shift=int(round(80-center))
  src_y0=max(0,-shift); dst_y0=max(0,shift); length=min(nh-src_y0,160-dst_y0)
  if length>0: norm[dst_y0:dst_y0+length,xoff+xx2]=column[src_y0:src_y0+length]
 canvas=Image.fromarray(np.clip(norm,0,255).astype(np.uint8),'RGBA')
 canvas.save(f'/tmp/browwork/sprites/{name}.png')
 # Profiles measured on the normalised sprite.
 na=norm[:,:,3]/255; prof=[]; centers=[]
 for xx2 in range(512):
  ys2=np.where(na[:,xx2]>0.22)[0]
  prof.append(((ys2.max()-ys2.min()+1)/160) if len(ys2) else 0)
  centers.append((((ys2.min()+ys2.max())/2)/160) if len(ys2) else np.nan)
 def sample(arr2):
  out=[]
  for u in np.linspace(0,1,9):
   i=int(round(u*(len(arr2)-1))); vals=[arr2[j] for j in range(max(0,i-10),min(len(arr2),i+11)) if not np.isnan(arr2[j])]
   out.append(round(float(np.median(vals)) if vals else 0,3))
  return out
 meta.append({'id':name,'style':'combo' if name.startswith('combo') else 'micro','source':f'/slots/results-{name}.webp','crop':[x0,y0,x1,y1],'flipped':name in flip,
 'color':'#%02x%02x%02x'%tuple(int(v) for v in col),'thicknessProfile':sample(prof),'centerProfile':sample(centers),'aspect':round(float(sub_a.shape[1]/sub_a.shape[0]),2),'alphaCoverage':round(float((sub_a>0.25).mean()),3),'quality':quality[name],'atlasCell':len(meta),'spriteBox':[xoff,10,nw,140]})
 print(name,meta[-1]['color'],meta[-1]['thicknessProfile'],meta[-1]['centerProfile'])
db={'version':1,'generatedFrom':'16 real AFTER result photos in /slots/results-*.webp','atlas':'/assets/brow-simulator/brow-texture-atlas.webp','cellWidth':512,'cellHeight':160,'columns':4,'entries':meta}
json.dump(db,open(os.path.join(outdir,'brow-database.json'),'w'),ensure_ascii=False,indent=2)
cols=4; rows=4; sheet=Image.new('RGB',(cols*512,rows*190),(232,196,170)); from PIL import ImageDraw; d=ImageDraw.Draw(sheet)
for i,m in enumerate(meta):
 sp=Image.open(f"/tmp/browwork/sprites/{m['id']}.png"); x=(i%cols)*512; y=(i//cols)*190; sheet.paste(sp,(x,y),sp); d.text((x+8,y+164),m['id']+' '+m['color'],fill=(60,40,25))
atlas=Image.new('RGBA',(2048,640),(0,0,0,0))
for i,m in enumerate(meta):
 sp=Image.open(f"/tmp/browwork/sprites/{m['id']}.png"); atlas.alpha_composite(sp,((i%4)*512,(i//4)*160))
atlas.save(os.path.join(outdir,'brow-texture-atlas.webp'),lossless=False,quality=92,method=6)
sheet.save('/tmp/browwork/sprites-contact.jpg',quality=92); print('atlas',atlas.size,'entries',len(meta))
