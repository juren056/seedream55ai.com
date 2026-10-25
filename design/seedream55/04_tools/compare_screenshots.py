#!/usr/bin/env python3
"""Compare a Codex render with the target screenshot, without forcing page heights to match.

Usage: python compare_screenshots.py --reference target.png --actual codex.png --outdir report
"""
import argparse
from pathlib import Path
from PIL import Image, ImageChops, ImageEnhance, ImageDraw
import numpy as np
p=argparse.ArgumentParser();p.add_argument('--reference',required=True);p.add_argument('--actual',required=True);p.add_argument('--outdir',required=True);a=p.parse_args()
out=Path(a.outdir);out.mkdir(parents=True,exist_ok=True)
r=Image.open(a.reference).convert('RGB'); im=Image.open(a.actual).convert('RGB')
# Normalize WIDTH only. Do not compress/extend the page height: that would conceal layout errors.
scaled_h=round(im.height * r.width/im.width)
im=im.resize((r.width,scaled_h),Image.Resampling.LANCZOS)
height=max(r.height,im.height)
def pad(x):
 z=Image.new('RGB',(r.width,height),'#061324');z.paste(x,(0,0));return z
r2,i2=pad(r),pad(im)
combined=Image.new('RGB',(r.width*2,height));combined.paste(r2,(0,0));combined.paste(i2,(r.width,0));combined.save(out/'side_by_side.png')
Image.blend(r2,i2,.5).save(out/'overlay.png')
diff=ImageChops.difference(r2,i2); ImageEnhance.Contrast(diff).enhance(2.8).save(out/'difference.png')
a1=np.array(r2).astype('float32');a2=np.array(i2).astype('float32');
mae=float(np.abs(a1-a2).mean()); print(f'reference {r.size} / render (normalized) {(im.width,im.height)} | MAE={mae:.2f}; note: fonts/photos strongly affect this metric')
print('Saved:',out/'side_by_side.png',out/'overlay.png',out/'difference.png')
