import requests,rasterio,numpy as np,os,sys,time
from concurrent.futures import ProcessPoolExecutor
from rasterio.vrt import WarpedVRT
from rasterio.enums import Resampling
from rasterio.transform import from_origin
from pyproj import Transformer
X0,Y0,C,NX,NY=446000,4964800,3200,16,9
T=Transformer.from_crs(26915,4326,always_xy=True)
P=20
def items():
    r=requests.post('https://planetarycomputer.microsoft.com/api/stac/v1/search',json={"collections":["naip"],"bbox":[-93.74,44.82,-93.02,45.11],"datetime":"2025-01-01/2026-12-01","limit":200},timeout=60).json()
    return [(f['bbox'],f['assets']['image']['href']) for f in r['features']]
def qk(lon,lat,z=9):
    import math
    x=int((lon+180)/360*2**z);y=int((1-math.asinh(math.tan(math.radians(lat)))/math.pi)/2*2**z)
    return ''.join(str(((x>>i)&1)+2*((y>>i)&1)) for i in range(z-1,-1,-1))
def one(a):
    i,j,it,tok=a
    x,y=X0+i*C,Y0+j*C
    f=f'../data/img/{i}_{j}.npy'
    n=C+2*P;tr=from_origin(x-P,y+C+P,1,1)
    cs=[T.transform(x+dx,y+dy) for dx in(-P,C+P) for dy in(-P,C+P)]
    lo=[c[0] for c in cs];la=[c[1] for c in cs]
    with rasterio.Env(AWS_NO_SIGN_REQUEST='YES',GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR',GDAL_HTTP_MAX_RETRY=5,GDAL_HTTP_RETRY_DELAY=2,GDAL_HTTP_MERGE_CONSECUTIVE_RANGES='YES'):
        if not os.path.exists(f):
            out=np.zeros((4,n,n),'u1')
            for b,u in it:
                if b[0]>max(lo) or b[2]<min(lo) or b[1]>max(la) or b[3]<min(la): continue
                if (out[0]>0).mean()>.9999: break
                with rasterio.open(u+'?'+tok) as d, WarpedVRT(d,crs='EPSG:26915',transform=tr,width=n,height=n,resampling=Resampling.average,nodata=0) as v:
                    q=v.read([1,2,3,4]); m=out.max(0)==0; out[:,m]=q[:,m]
            np.save(f,out)
        g=f'../data/chm/{i}_{j}.npy'
        if not os.path.exists(g):
            m=n; o=np.zeros((m,m),'u1')
            for k in {qk(a,b) for a in lo for b in la}:
                with rasterio.open(f'https://dataforgood-fb-data.s3.amazonaws.com/forests/v1/alsgedi_global_v6_float/chm/{k}.tif') as d, WarpedVRT(d,crs='EPSG:26915',transform=tr,width=m,height=m,resampling=Resampling.nearest,nodata=255) as v:
                    q=v.read(1); q[q==255]=0; o=np.maximum(o,q)
            np.save(g,o)
    return i,j
if __name__=='__main__':
    it=items();print(len(it),flush=True)
    tok=requests.get('https://planetarycomputer.microsoft.com/api/sas/v1/token/naip',timeout=30).json()['token']
    first=[(14,3),(10,4),(4,4)]
    J=first+[(i,j) for j in range(NY) for i in range(NX) if (i,j) not in first]
    with ProcessPoolExecutor(10) as ex:
        t=time.time()
        fs=[ex.submit(one,(i,j,it,tok)) for i,j in J]
        for k,f in enumerate(fs):
            try: f.result()
            except Exception as e: print(J[k],repr(e)[:200],flush=True)
            if k%12==0: print(k,round(time.time()-t),flush=True)
    print('DONE')
