import glob,os,json,shutil
from PIL import Image
import numpy as np
from concurrent.futures import ProcessPoolExecutor
O='../docs/tiles'
def conv(f):
    n=os.path.basename(f)[:-4]; a=np.frombuffer(open(f,'rb').read(),'u1').reshape(1024,1024,4)
    im=Image.fromarray(a.copy(),'RGBA'); im.save(f'../l2/{n}.png',compress_level=1); im.save(f'{O}/2/{n}.webp',quality=66,method=5); return n
if __name__=='__main__':
    shutil.rmtree(O,ignore_errors=True)
    for k in(2,3,4,5,6): os.makedirs(f'{O}/{k}')
    with ProcessPoolExecutor(8) as e: ns=list(e.map(conv,glob.glob('../l2/*.raw')))
    have=[f'2/{n}' for n in ns]; src={tuple(map(int,n.split('-'))):n for n in ns}
    for k in(3,4,5,6,7):
        dst={}
        for (x,y),im in src.items():
            if isinstance(im,str): im=Image.open(f'../l2/{im}.png').convert('RGBA')
            d=dst.setdefault((x//2,y//2),Image.new('RGBA',(1024,1024))); d.paste(im.resize((512,512),Image.BOX),((x%2)*512,(y%2)*512))
        src=dst
        if k<7:
            for (x,y),im in dst.items(): im.save(f'{O}/{k}/{x}-{y}.webp',quality=74,method=5); have.append(f'{k}/{x}-{y}')
        else:
            c=Image.new('RGBA',(2048,1024))
            for (x,y),im in dst.items(): c.paste(im,(x*1024,y*1024))
            c.crop((0,0,1250,625)).save(f'{O}/overview.webp',quality=85,method=5)
    json.dump(have,open(f'{O}/tiles.json','w')); print(len(have))
