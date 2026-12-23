import duckdb,shapely,numpy as np,json,pickle
from pyproj import Transformer
from shapely import wkb
T=Transformer.from_crs(4326,26915,always_xy=True)
X0,Y0,C,NX,NY=446000,4964800,3200,16,9
W,H=NX*C,NY*C
box=shapely.box(0,0,W,H)
c=duckdb.connect()
def load(k):
    r=c.execute(f"select * from '../data/{k}.parquet'").fetchnumpy() if 0 else c.execute(f"select * from '../data/{k}.parquet'").fetchall()
    cols=[d[0] for d in c.description]
    d={n:[x[i] for x in r] for i,n in enumerate(cols)}
    g=shapely.from_wkb(np.array([bytes(b) for b in d['g']],object))
    g=shapely.transform(g,lambda a:np.stack(T.transform(a[:,0],a[:,1]),1)-[X0,Y0])
    d['g']=g
    return d
out={}
for k in ['landuse','land','water','infra','roads','parts','buildings']:
    out[k]=load(k);print(k,len(out[k]['g']),flush=True)
pickle.dump(out,open('../data/geo.pkl','wb'))
