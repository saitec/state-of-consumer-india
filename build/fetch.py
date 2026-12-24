import math,os,concurrent.futures as cf,urllib.request as u
D=os.path.join(os.path.dirname(__file__),'..','data')
LON0,LON1,M0,M1=64.5,101.5,4.5,41.5   # mercator square, degrees
def rng(z):
    n=2**z; f=n/360
    return range(int((LON0+180)*f),int((LON1+180)*f)+1),range(int((180-M1)*f),int((180-M0)*f)+1)
jobs=[]
def add(name,z,url,ext,keep=lambda x,y:True):
    os.makedirs(f'{D}/{name}',exist_ok=True)
    X,Y=rng(z)
    for x in X:
        for y in Y:
            if keep(x,y): jobs.append((url.format(z=z,x=x,y=y),f'{D}/{name}/{z}_{x}_{y}.{ext}'))
add('dem',7,'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png','png')
add('col',8,'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/BlueMarble_NextGeneration/default/2004-12-01/GoogleMapsCompatible_Level8/{z}/{y}/{x}.jpeg','jpg')
add('night',7,'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/VIIRS_Black_Marble/default/2016-01-01/GoogleMapsCompatible_Level8/{z}/{y}/{x}.png','png',
    lambda x,y: 68<=(x+1)*360/128-180 and x*360/128-180<=97.6)
R='https://raw.githubusercontent.com/'
for e in('shp','shx','dbf'): jobs.append((R+f'datameet/maps/master/States/Admin2.{e}',f'{D}/Admin2.{e}'))
for f in('ne_10m_rivers_lake_centerlines','ne_10m_populated_places_simple'): jobs.append((R+f'nvkelso/natural-earth-vector/master/geojson/{f}.geojson',f'{D}/{f}.geojson'))
def get(j):
    url,p=j
    if os.path.exists(p) and os.path.getsize(p): return 0
    for k in range(4):
        try:
            b=u.urlopen(u.Request(url,headers={'User-Agent':'map-build/1.0'}),timeout=40).read(); open(p,'wb').write(b); return len(b)
        except Exception as e: err=e
    print('FAIL',url,err); return 0
with cf.ThreadPoolExecutor(32) as ex: tot=sum(ex.map(get,jobs))
print(len(jobs),'files',round(tot/1e6,1),'MB')
