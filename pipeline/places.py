import pickle,duckdb,json,shapely,re,numpy as np
from pyproj import Transformer
T=Transformer.from_crs(4326,26915,always_xy=True)
X0,Y0,W,H=446000,4964800,51200,28800
d=pickle.load(open('../data/geo.pkl','rb')); c=duckdb.connect()
out={}
def put(n,k,x,y,r):
    if not(0<x<W and 0<y<H) or not n: return
    key=(n,round(x/900),round(y/900))
    if key in out and out[key][4]>=r: return
    out[key]=[n,k,round(x),round(y),r]
def pt(lon,lat): e,n=T.transform(lon,lat); return e-X0,n-Y0
skip={'Shorewood2'}
for n,x,y,p,s,cl in c.execute("select name,x,y,coalesce(population,0),subtype,class from '../data/divisions.parquet'").fetchall():
    if s=='locality' and n not in('Southwest','Longfellow'):
        put(n,'city',*pt(x,y),9 if n in('Minneapolis','Saint Paul') else 7 if p>15000 or n in('Wayzata','Excelsior','Maple Plain','Hopkins','Mound','Long Lake','Orono') else 6 if p>1500 else 4)
    elif s in('neighborhood','macrohood','microhood'): put(n,'hood',*pt(x,y),3)
big={}
w=d['water']
for g,n,s in zip(w['g'],w['name'],w['subtype']):
    if not n or 'Poly' not in g.geom_type or s in('stream','canal','human_made'): 
        if n and s=='physical' and n.endswith('Bay'): q=g.representative_point(); put(n,'water',q.x,q.y,4)
        continue
    if n not in big or g.area>big[n].area: 
        if n in big and g.distance(big[n])>3000 and big[n].area>4e4: q=big[n].representative_point(); put(n,'water',q.x,q.y,3+(big[n].area>4e5)+(big[n].area>3e6))
        big[n]=g
for n,g in big.items():
    if g.area<1.2e4: continue
    q=shapely.maximum_inscribed_circle(g) if hasattr(shapely,'maximum_inscribed_circle') else None
    q=shapely.Point(shapely.get_coordinates(q)[0]) if q is not None else g.representative_point()
    r=3+(g.area>4e5)+(g.area>1.5e6)+(g.area>1e7)
    put(n,'water',q.x,q.y,r)
l=d['landuse']
for g,n,s,k in zip(l['g'],l['name'],l['subtype'],l['class']):
    if n and s in('park','golf','protected','recreation') and g.area>1.5e4 and k not in('pitch','fairway','green','tee','track'): q=g.representative_point(); put(n,'park',q.x,q.y,2+(g.area>5e5)+(g.area>4e6))
    if n and k in('school','college','university','cemetery') and g.area>1.5e4: q=g.representative_point(); put(n,'place',q.x,q.y,2)
b=d['buildings']
STAR=dict([(n,5) for n in ['IDS Center','US Bank Stadium','Target Field','Target Center','Minnesota State Capitol','Cathedral of Saint Paul','Basilica of Saint Mary','Guthrie Theater','Walker Art Center','Foshay Tower','Allianz Field','Grand Casino Arena','Southdale Center','Ridgedale Center','Minneapolis City Hall','Weisman Art Museum','Huntington Bank Stadium','Capella Tower','Wells Fargo Center','Mall of America']])
for g,n,k in zip(b['g'],b['name'],b['class']):
    if n and (g.area>900 or n in STAR): q=g.centroid; put(n,'place',q.x,q.y,STAR.get(n,1+(g.area>12000)))
for n,k,lat,lon,r in [('Minneapolis–St. Paul Airport','place',44.8822,-93.2146,5),('Stone Arch Bridge','place',44.9808,-93.2535,4),('Minnesota State Fairgrounds','place',44.9813,-93.1716,4),('Minnehaha Falls','water',44.9153,-93.2110,3)]: put(n,k,*pt(lon,lat),r)
import sys
P=sorted(out.values(),key=lambda e:-e[4])
json.dump(P,open('../docs/data/places.json','w'),separators=(',',':'),ensure_ascii=False)
print(len(P)); print([p[0] for p in P if p[4]>=5])
for q in sys.argv[1:]: print(q,[p for p in P if re.search(q,p[0],re.I)][:6])
