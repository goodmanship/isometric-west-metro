import os,json,shutil,glob,base64
from PIL import Image
from concurrent.futures import ProcessPoolExecutor
O='../docs/tiles';Q={2:64,3:70,4:74,5:78,6:80}
def big(a):
    (X,Y),ks=a; im=Image.new('RGBA',(2048,2048))
    for x,y in ks: im.paste(Image.open(f'../l2/{x}-{y}.png').convert('RGBA'),((x%2)*1024,(y%2)*1024))
    im.save(f'{O}/2/{X}-{Y}.webp',quality=Q[2],method=4); return (X,Y),im.resize((1024,1024),Image.BOX)
if __name__=='__main__':
    shutil.rmtree(O); [os.makedirs(f'{O}/{k}') for k in Q]
    G={}
    for f in glob.glob('../l2/*.png'):
        x,y=map(int,os.path.basename(f)[:-4].split('-')); G.setdefault((x//2,y//2),[]).append((x,y))
    with ProcessPoolExecutor(6) as e: src=dict(e.map(big,G.items()))
    have=[f'2/{x}-{y}' for x,y in src]
    for k in(3,4,5,6,7):
        d={}
        for (x,y),im in src.items(): d.setdefault((x//2,y//2),Image.new('RGBA',(2048,2048))).paste(im,((x%2)*1024,(y%2)*1024))
        if k<7:
            for (x,y),im in d.items(): im.save(f'{O}/{k}/{x}-{y}.webp',quality=Q[k],method=5); have.append(f'{k}/{x}-{y}')
        else: d[(0,0)].crop((0,0,1250,625)).save(f'{O}/overview.webp',quality=85,method=5)
        src={k2:im.resize((1024,1024),Image.BOX) for k2,im in d.items()}
    json.dump(have,open(f'{O}/tiles.json','w')); print(len(have))
    for f in glob.glob('../docs/data/g*.png'):
        c=f.replace('/g','/c').replace('.png','.json'); s=open(c).read(); assert s[0]=='{'
        if '"g":' not in s[:8]: open(c,'w').write('{"g":"data:image/png;base64,'+base64.b64encode(open(f,'rb').read()).decode()+'",'+s[1:])
        os.remove(f)
