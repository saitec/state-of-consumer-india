import glob,os,json,re,math,numpy as np
from PIL import Image,ImageDraw,ImageFilter
from scipy import ndimage as nd
import shapefile
D='data/';S='site/'; LON0,M1,SP=64.5,41.5,37.0
def mosaic(name,z,out,mode):
    n=2**z; sc=256*n/360; W=round(SP*sc); im=Image.new(mode,(W,W)); ox=(LON0+180)*sc; oy=(180-M1)*sc
    for p in glob.glob(D+name+'/*'):
        z_,x,y=map(int,re.findall(r'\d+',os.path.basename(p))[:3])
        im.paste(Image.open(p).convert(mode),(round(x*256-ox),round(y*256-oy)))
    return im if out is None else im.resize((out,out),Image.LANCZOS)
def merc(lat): return math.degrees(math.log(math.tan(math.pi/4+math.radians(lat)/2)))
def px(lon,lat,N): return ((lon-LON0)/SP*N,(M1-merc(max(-80,min(84,lat))))/SP*N)
N=2048
# height
d=np.asarray(mosaic('dem',7,None,'RGB')).astype('f4'); h=d[...,0]*256+d[...,1]+d[...,2]/256-32768
h=nd.zoom(h,N/h.shape[0],order=1)[:N,:N]
# india from state shapes
M=4096; im=Image.new('L',(M,M)); dr=ImageDraw.Draw(im); ln=Image.new('L',(M,M)); dl=ImageDraw.Draw(ln)
r=shapefile.Reader(D+'Admin2'); print([x[0] for x in r.fields][:6], len(r)); names=[list(x) for x in r.records()]; print(names[:40])
for s in r.shapes():
    pts=np.array(s.points); parts=list(s.parts)+[len(pts)]
    for a,b in zip(parts,parts[1:]):
        q=[px(*p,M) for p in pts[a:b]]
        if len(q)>2: dr.polygon(q,fill=255); dl.line(q+[q[0]],fill=255,width=2)
ind=nd.binary_closing(np.asarray(im)>0,iterations=2); ind=nd.binary_fill_holes(ind)
sd=nd.distance_transform_edt(ind)-nd.distance_transform_edt(~ind)
st=nd.distance_transform_edt(np.asarray(ln)==0)
half=lambda a:a.reshape(N,2,N,2).mean((1,3))
ind2=half(ind.astype('f4'))>.5
land=ind2|(h>0.5); land=nd.binary_opening(land,iterations=1)|ind2
# world height, 1 unit is about 10 km; relief lifted so the Ghats read
hk=np.maximum(h,0)/1000
up=.12+1.55*hk**.82
dn=-.05-np.minimum(1.6,np.maximum(-h,0)/1000*2.2)**.6*.9
H=np.where(land,up,dn); H=np.where(land,H,nd.gaussian_filter(H,1.2)); 
H=nd.gaussian_filter(H,.55)
# sky visibility, two scales
def occ(a,s): return np.clip((nd.gaussian_filter(a,s)-a)/s,0,None)
ao=np.exp(-(occ(up,3)*5+occ(up,10)*7+occ(up,30)*8)); 
q=np.clip((H+4)/16*65535,0,65535).astype('u2')
Image.fromarray(np.dstack([(q>>8).astype('u1'),(q&255).astype('u1'),(ao*255).astype('u1')])).save(S+'height.png',optimize=True)
print('H',H.min(),H.max(),'ao',ao.min())
# rivers
rv=Image.new('L',(M,M)); d2=ImageDraw.Draw(rv)
for f in json.load(open(D+'ne_10m_rivers_lake_centerlines.geojson'))['features']:
    g=f['geometry']
    if not g: continue
    for l in ([g['coordinates']] if g['type']=='LineString' else g['coordinates']):
        q=[px(c[0],c[1],M) for c in l]
        if any(0<=a<M and 0<=b<M for a,b in q): d2.line(q,fill=255,width=2 if f['properties']['scalerank']<6 else 1)
rv=half(np.asarray(rv.filter(ImageFilter.GaussianBlur(.8))).astype('f4'))
R=np.clip(128+half(sd)*3,0,255); G=np.clip(half(st)*10,0,255)
Image.fromarray(np.dstack([R,G,np.clip(rv*1.5,0,255)]).astype('u1')).save(S+'masks.png',optimize=True)
c=mosaic('col',8,M,'RGB'); c.save(S+'color.jpg',quality=86)
nt=mosaic('night',7,N,'RGB'); a=np.asarray(nt).astype('f4'); 
lum=np.clip((a[...,0]*.6+a[...,1]*.4-a[...,2]*.55)*1.9-14,0,255); Image.fromarray(lum.astype('u1')).save(S+'night.jpg',quality=88)
# cities in India
C=[]
for f in json.load(open(D+'ne_10m_populated_places_simple.geojson'))['features']:
    p=f['properties']; lo,la=f['geometry']['coordinates']; x,y=px(lo,la,M)
    if 0<=x<M and 0<=y<M: C.append([p['name'],round(lo,3),round(la,3),int(p['pop_max']),int(p['adm0_a3']=='IND' or sd[int(y),int(x)]>0)])
C.sort(key=lambda c:-c[3]); json.dump(C,open(S+'cities.json','w'),ensure_ascii=False,separators=(',',':')); print(len(C),[c[0] for c in C if c[4]][:80])
pv=Image.new('RGB',(2048,1024)); pv.paste(c.resize((1024,1024)),(0,0)); pv.paste(Image.fromarray(np.dstack([R,G,rv]).astype('u1')).resize((1024,1024)),(1024,0)); pv.save('data/preview.jpg')
pv=Image.new('L',(2048,1024)); pv.paste(Image.fromarray((ao*255).astype('u1')).resize((1024,1024)),(0,0)); pv.paste(Image.fromarray(lum.astype('u1')).resize((1024,1024)),(1024,0)); pv.save('data/preview2.jpg')
