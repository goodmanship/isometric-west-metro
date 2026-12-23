import pickle,shapely,numpy as np,json,sys,os,time
from shapely import STRtree
from scipy import ndimage as nd
from PIL import Image
from rasterio.features import rasterize
from rasterio.transform import from_origin
from shapely.ops import substring
C,NX,NY,P=3200,16,9,20
G=None
def load():
    global G
    if G: return G
    d=pickle.load(open('../data/geo.pkl','rb'))
    t={k:STRtree(v['g']) for k,v in d.items()}
    G=(d,t); return G
SMALL={'garage','shed','garages','outbuilding','carport','hut','barn','service','greenhouse'}
HOUSE={'house','detached','semidetached_house','residential','bungalow','cabin','farm'}
APT={'apartments','terrace','dormitory','hotel'}
OFFICE={'office','government','civic','public','hospital','university','college'}
IND={'industrial','warehouse','retail','commercial','supermarket','manufacture','hangar','kindergarten','school','library','transportation'}
CH={'church','cathedral','chapel','religious','synagogue','mosque','temple'}
BOWL={'Target Field':34,'Allianz Field':26,'Huntington Bank Stadium':30,'CHS Field':12}
HEIGHTS={'Grand Casino Arena':30,'Wells Fargo Home Mortgage':40,'City Hall Annex':50,'Southdale Shopping Center':12,'Weisman Art Museum':22,'Wells Fargo Operations Center':22}
GLZ={'IDS Center':106,'Capella Tower':806,'Wells Fargo Center':508,'Foshay Tower':308,'US Bank Plaza':506,'Target Plaza':406,'Two22':206,'33 South Sixth':506,'Ameriprise Financial Center':306,'RBC Gateway':506,'Fifth Street Towers':506,'Hennepin County Government Center':707,'First National Bank Building':108,'Minneapolis City Hall':408,'SPS Tower':206,'Guthrie Theater':106,'Weisman Art Museum':806,'Wells Fargo Place':306}
ROAD={'motorway':0,'trunk':1,'primary':1,'secondary':2,'tertiary':3,'residential':4,'unclassified':4,'living_street':4,'unknown':5,'service':5,'track':7,'footway':6,'cycleway':8,'path':7,'bridleway':7,'steps':6,'pedestrian':6}
def ring(r,o,tol=.4):
    g=shapely.simplify(shapely.linearrings(r),tol)
    a=np.round((shapely.get_coordinates(g)-o)*10).astype(int)
    if len(a)>1 and (a[0]==a[-1]).all(): a=a[:-1]
    if len(a)<3: return None
    s=(a[:,0]*np.roll(a[:,1],-1)-np.roll(a[:,0],-1)*a[:,1]).sum()
    if s==0: return None
    if s<0: a=a[::-1]
    d=np.vstack([a[:1],np.diff(a,axis=0)])
    d=d[(np.abs(d).sum(1)>0)|(np.arange(len(d))==0)]
    return d.ravel().tolist() if len(d)>2 else None
def rings(p,o,tol=.4):
    e=ring(shapely.get_coordinates(p.exterior),o,tol)
    if not e: return []
    out=[e]
    for h in p.interiors:
        if shapely.Polygon(h).area>25:
            q=ring(shapely.get_coordinates(h),o,tol)
            if q: out.append(q)
    return out
def polys(g):
    if g is None or g.is_empty: return []
    return [p for p in shapely.get_parts(g) if p.geom_type=='Polygon' and p.area>2] if g.geom_type!='Polygon' else [g]
def lines(g): return [p for p in shapely.get_parts(shapely.line_merge(g) if g.geom_type=='MultiLineString' else g) if p.geom_type=='LineString' and p.length>.5]
def line(l,o,tol=.4):
    a=np.round((shapely.get_coordinates(shapely.simplify(l,tol))-o)*10).astype(int)
    return np.vstack([a[:1],np.diff(a,axis=0)]).ravel().tolist()
def bake(ij):
    i,j=ij; t0=time.time(); d,T=load()
    o=np.array([i*C,j*C],float); box=shapely.box(o[0],o[1],o[0]+C,o[1]+C); wide=box.buffer(12,join_style=2)
    I=np.load(f'../data/img/{i}_{j}.npy').astype('f4'); K=np.load(f'../data/chm/{i}_{j}.npy')
    n=C+2*P; tr=from_origin(o[0]-P,o[1]+C+P,1,1)
    q=lambda k,g=box:T[k].query(g,predicate='intersects')
    B=d['buildings']; bi=q('buildings',wide)
    bmask=rasterize([(g,1) for g in B['g'][bi]],out_shape=(n,n),transform=tr,dtype='u1') if len(bi) else np.zeros((n,n),'u1')
    lum=I[:3].mean(0); ndvi=(I[3]-I[0])/(I[3]+I[0]+1)
    # land cover, 2.5 m
    m=1280; z=lambda a:np.asarray(Image.fromarray(a.astype('f4')).resize((m,m),Image.BOX,box=(P,P,P+C,P+C)))
    l,v=z(lum),z(ndvi); red=z(I[0]-I[2]); k=np.zeros((m,m),'u1')
    vv=nd.gaussian_filter(v,1.0); ll=nd.gaussian_filter(l,2.5); gg=nd.gaussian_filter(v,3)
    veg=vv>.12
    k[veg]=4; k[veg&(gg>.24)]=5; k[veg&(gg>.36)]=6; k[veg&(gg>.36)&(ll<80)]=7
    nv=~veg; k[nv]=1; k[nv&(l>125)]=2; k[nv&(red>22)&(l>100)]=3
    k=nd.median_filter(k,3)
    # trees, 5 m
    km=K.astype('f4')*(bmask==0); th=nd.maximum_filter(nd.uniform_filter(km,3),3)
    th=np.asarray(Image.fromarray(th).resize((640,640),Image.BOX,box=(P,P,P+C,P+C)))
    fr=np.asarray(Image.fromarray(((km>2.5)*1.).astype('f4')).resize((640,640),Image.BOX,box=(P,P,P+C,P+C)))
    nb=np.asarray(Image.fromarray((bmask*1.).astype('f4')).resize((640,640),Image.BOX,box=(P,P,P+C,P+C)))
    v5=np.asarray(Image.fromarray(ndvi).resize((640,640),Image.BOX,box=(P,P,P+C,P+C)))
    tree=np.where((fr>.38)&(v5>.08)&(nb<.45),np.clip(np.round(th/1.8),1,15),0).astype('u1')
    raw=np.vstack([k*32,(tree*16).reshape(320,1280)]).astype('u1')
    Image.fromarray(raw,'L').save(f'../docs/data/g{i}-{j}.png',optimize=True)
    raw.tofile(f'../raw/g{i}-{j}.bin')
    R={'a':[],'w':[],'s':[],'r':[],'b':[],'p':[],'q':[]}
    # ground areas
    def area(k,idx,code,tol=.6):
        for x in idx:
            for p in polys(shapely.intersection(shapely.make_valid(d[k]['g'][x]),box)):
                r=rings(p,o,tol)
                if r: R['a'].append([code]+r)
    L=d['landuse']; li=q('landuse')
    A={'fairway':1,'driving_range':1,'green':2,'tee':2,'bunker':3,'pitch':4,'playground':5,'track':6,'pedestrian':8,'dog_park':0}
    for want in ('fairway','driving_range','bunker','green','tee','pitch','track','playground','pedestrian'):
        area('landuse',[x for x in li if L['class'][x]==want],A[want])
    N=d['land']; ni=q('land')
    area('land',[x for x in ni if N['class'][x] in('sand','beach')],3)
    area('land',[x for x in ni if N['class'][x]=='wetland'],9,1.5)
    F=d['infra']; fi=q('infra')
    area('infra',[x for x in fi if F['class'][x]=='parking'],7)
    area('infra',[x for x in fi if F['class'][x] in('apron','helipad')],8)
    Wt=d['water']; wi=q('water')
    for x in wi:
        c=Wt['class'][x]; g=Wt['g'][x]
        if c in('cape','shoal','bay','strait','waterfall'): continue
        if g.geom_type in('Polygon','MultiPolygon'):
            for p in polys(shapely.intersection(shapely.make_valid(g),box)):
                r=rings(p,o,.8 if c!='swimming_pool' else .3)
                if r: R['w'].append([1 if c=='swimming_pool' else 0]+r)
        elif 'Line' in g.geom_type and c in('stream','river','canal','ditch','drain'):
            for l0 in lines(shapely.intersection(g,wide)): R['s'].append([{'river':8,'canal':5,'stream':2.5}.get(c,1.5),line(l0,o)])
    # roads
    S=d['roads']
    def flags(x):
        f=S['flags'][x]; out={}
        if f and f!='null':
            for e in json.loads(f):
                for a in e['values']: out.setdefault(a,[]).append(e['between'])
        return out
    for x in q('roads',wide):
        c=S['class'][x]; g=S['g'][x]; f=flags(x)
        if S['subtype'][x]=='rail': code=10 if c in('light_rail','tram') else 9
        elif S['subtype'][x]!='road': continue
        else: code=ROAD.get(c,5)
        if 'is_indoor' in f: continue
        if 'is_link' in f and code<3: code=11
        cut=[]
        for kind in('is_bridge','is_tunnel'):
            for b in f.get(kind,[]): cut.append((b or [0,1])+[kind])
        cut.sort(); pos=0; seg=[]
        for a,b,kd in cut:
            if a>pos: seg.append((pos,a,0))
            seg.append((max(a,pos),b,kd)); pos=max(pos,b)
        if pos<1: seg.append((pos,1,0))
        for a,b,kd in seg:
            if kd=='is_tunnel' or b-a<1e-6: continue
            s=g if (a,b)==(0,1) else substring(g,a,b,normalized=True)
            if s.geom_type!='LineString' or s.length<1: continue
            if kd=='is_bridge':
                mid=s.interpolate(.5,normalized=True)
                if box.x if 0 else (o[0]<=mid.x<o[0]+C and o[1]<=mid.y<o[1]+C): R['b'].append([code,line(s,o)])
                continue
            for l0 in lines(shapely.intersection(s,wide)): R['r'].append([code,line(l0,o)])
    # piers, runways and point things
    PT={'power_tower':1,'water_tower':2,'silo':3,'storage_tank':4,'lighting':5,'communication_tower':6,'bell_tower':6,'radar':6}
    for x in fi:
        c=F['class'][x]; g=F['g'][x]
        if c=='pier':
            for p in polys(shapely.intersection(shapely.make_valid(g),box)) if 'Poly' in g.geom_type else []:
                r=rings(p,o,.3)
                if r: R['a'].append([10]+r)
            if 'Line' in g.geom_type:
                for l0 in lines(shapely.intersection(g,wide)): R['r'].append([12,line(l0,o)])
        elif c in('runway','taxiway','taxilane') and 'Line' in g.geom_type:
            for l0 in lines(shapely.intersection(g,wide)): R['r'].append([13 if c=='runway' else 14,line(l0,o)])
        elif c=='airport_gate':
            ct=g.centroid
            if not box.contains(ct): continue
            near=np.array([ct.x,ct.y]); loc=shapely.union_all(B['g'][q('buildings',ct.buffer(70))])
            if loc.is_empty: continue
            if loc.contains(ct): near=shapely.get_coordinates(shapely.shortest_line(ct,loc.boundary))[-1]
            an=np.arange(24)*np.pi/12; dd=[min(loc.distance(shapely.Point(near[0]+r_*np.cos(a_),near[1]+r_*np.sin(a_))) for r_ in(25,)) for a_ in an]
            a_=an[int(np.argmax(dd))]
            if max(dd)<17: continue
            v=-np.array([np.cos(a_),np.sin(a_)]); ctr=near-v*26
            if any(abs(e[1]/10+o[0]-ctr[0])+abs(e[2]/10+o[1]-ctr[1])<34 for e in R['p'] if e[0]==7): continue
            R['p'].append([7,round((ctr[0]-o[0])*10),round((ctr[1]-o[1])*10),round(float(np.degrees(np.arctan2(v[1],v[0])))),0])
        elif c in PT:
            ct=g.centroid
            if not box.contains(ct): continue
            rad=(g.area/np.pi)**.5 if g.area>0 else {'water_tower':8,'silo':3,'storage_tank':6}.get(c,1)
            R['p'].append([PT[c],round((ct.x-o[0])*10),round((ct.y-o[1])*10),round(rad*10),round((F['height'][x] or 0)*10)])
    # buildings
    comm=shapely.union_all([shapely.make_valid(L['g'][x]) for x in li if L['class'][x] in('commercial','retail','industrial','works','railway','school')]) if len(li) else shapely.Polygon()
    shapely.prepare(comm)
    cen=shapely.centroid(B['g'][bi]); incomm=shapely.contains(comm,cen)
    cx,cy=shapely.get_x(cen)-o[0],shapely.get_y(cen)-o[1]
    parts={}
    for y,b in enumerate(d['parts']['building_id']): parts.setdefault(b,[]).append(y)
    def color(p):
        ct=p.representative_point(); w=max(1,min(6,p.area**.5*.25))
        a,b=int(n-(ct.y-o[1]+P)),int(ct.x-o[0]+P); w=int(w)
        u=I[:3,max(0,a-w):a+w+1,max(0,b-w):b+w+1]
        if u.size==0: return 16912
        s=np.clip(np.median(u.reshape(3,-1),1)/8,0,31).astype(int)
        return int(s[0]*1024+s[1]*32+s[2])
    def add(p,t,h,mn=0,hs=0):
        r=rings(p,o)
        if r: R['q'].append([t,round(h*10),round(mn*10),color(p)]+r)
    for z_,x in enumerate(bi):
        if not(0<=cx[z_]<C and 0<=cy[z_]<C): continue
        g=B['g'][x]; h=B['height'][x]; c=B['class'][x]; nm=B['name'][x] or ''; fl=B['num_floors'][x]; rs=B['roof_shape'][x]; st=B['subtype'][x]
        ar=g.area
        if ar<8: continue
        base=0
        if B['has_parts'][x]:
            ps=[y for y in parts.get(B['id'][x],[])]
            pa=[(d['parts']['g'][y],d['parts']['height'][y] or (d['parts']['num_floors'][y] or 0)*3.4,d['parts']['min_height'][y] or 0,d['parts']['roof_shape'][y]) for y in ps]
            pa=[e for e in pa if e[1]>0]
            for pg,ph,pm,prs in pa:
                t=11 if prs in('dome','onion') else 15 if prs in('pyramidal',) else 9 if 'Church' in nm or c in CH else 8 if ph>30 and nm in('Foshay Tower','Wells Fargo Center','Minneapolis City Hall','First National Bank Building') else 6 if ph>45 else 7
                if 'Elevator' in nm or 'Mill' in nm: t=12 if 'Elevator' in nm else 5
                if nm=='Minnesota State Capitol' or 'Basilica' in nm: t=(111 if nm[0]=='M' else 211) if prs in('dome','onion') else 307
                if t in(6,7,8) and nm in GLZ: t=GLZ[nm]
                for p in polys(pg): add(p,t,ph,pm)
            if pa:
                if sum(e[0].area for e in pa)>.7*ar: continue
                h=min(min(e[1] for e in pa),h or 14)
        if nm in HEIGHTS: h=max(h or 0,HEIGHTS[nm])
        if fl and fl>3 and (h or 0)<fl*2.6: h=fl*3.3
        if nm in BOWL: t=10; h=BOWL[nm]
        elif c in SMALL or (c is None and ar<48): t=0
        elif c in CH: t=9
        elif c=='roof' or c=='carport': t=14
        elif c=='parking': t=13
        elif 'Elevator' in nm: t=12
        elif c in HOUSE: t=1
        elif c in APT: t=5
        elif c in OFFICE: t=6 if (h or 0)>28 else 7
        elif c in IND: t=4 if ar>1500 or c in('industrial','warehouse','hangar') else 3
        elif c=='stadium': t=4
        elif ar<430 and not incomm[z_]: t=1
        elif ar<900: t=3 if incomm[z_] else 1 if (h or 5)<9 and ar<650 else 5
        else: t=(4 if (h or 6)<14 else 7) if incomm[z_] else 5 if (h or 6)>8.5 else 4
        if t in(4,3) and (h or 0)>16: t=6 if (h or 0)>40 else 7
        if t==1 and (h or 0)>13: t=5
        if not h: h={0:3.2,1:5.8,3:5.2,4:8,5:10,6:30,7:12,9:9,13:10,14:4.5,12:30}.get(t,8)
        if nm=='US Bank Stadium': t=16
        if nm in GLZ and t in(5,6,7,8): t=GLZ[nm]
        if nm=='Cathedral of Saint Paul': t=609
        if nm=='Basilica of Saint Mary': t=309
        if nm=='Minnesota State Capitol': t=307
        if t==1: h=max(5.2,min(h*1.1,10.5))
        if t==0: h=max(3.2,min(h,6.5))
        if t%100==9 and ar>150: h=max(h,8.5)
        for p in polys(g): add(p,t,h)
        if nm=='Cathedral of Saint Paul':
            q0=g.centroid
            add(q0.buffer(16),607,40,0); add(q0.buffer(15),211,60,40); add(q0.buffer(2.6),215,82,57)
        if nm=='Basilica of Saint Mary':
            q0=g.centroid
            add(q0.buffer(11),211,46,24)
    R['q'].sort(key=lambda e:e[4][1])
    s=json.dumps(R,separators=(',',':'))
    open(f'../docs/data/c{i}-{j}.json','w').write(s)
    return i,j,len(s),len(R['q']),int((tree>0).sum()),max([e[1] for e in R['q']],default=0)/10,round(time.time()-t0,1)
if __name__=='__main__':
    todo=[tuple(map(int,a.split('_'))) for a in sys.argv[1:]] or [(i,j) for j in range(NY) for i in range(NX)]
    from multiprocessing import get_context
    if len(todo)<3: print([bake(x) for x in todo]); sys.exit()
    load(); 
    with get_context('fork').Pool(6) as p:
        rs=list(p.imap_unordered(bake,todo,chunksize=4))
    json.dump(rs,open('../data/stats.json','w'))
    print(len(rs),sum(r[2] for r in rs)/1e6,'MB json',sum(r[3] for r in rs),'bldg',sum(r[4] for r in rs),'trees',max(r[2] for r in rs))
