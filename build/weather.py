# 16 days of hourly forecast for every stop, plus a coarse sheet of cloud and rain over the whole map. Run any time to refresh.
import json,math,urllib.request,base64,datetime,sys
def get(u): return json.load(urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'weather-map/1.0'}),timeout=60))
F='https://api.open-meteo.com/v1/forecast?timezone=GMT&forecast_days=16&timeformat=unixtime'
S=[s for s in json.load(open('site/playbook.json'))['stops'] if s.get('lon') is not None]
la=','.join(str(s['lat']) for s in S); lo=','.join(str(s['lon']) for s in S)
V=['temperature_2m','weather_code','cloud_cover','precipitation','wind_speed_10m','wind_direction_10m','visibility']
A=get(f'{F}&latitude={la}&longitude={lo}&hourly={",".join(V)}')
Q=get(f'https://air-quality-api.open-meteo.com/v1/air-quality?timezone=GMT&forecast_days=5&timeformat=unixtime&latitude={la}&longitude={lo}&hourly=pm2_5')
t0=A[0]['hourly']['time'][0]; n=len(A[0]['hourly']['time']); out={'t0':t0,'made':int(datetime.datetime.now().timestamp()),'hours':n,'places':[]}
def r(x,k=0): return None if x is None else round(x,k) if k else round(x)
for s,a,q in zip(S,A,Q):
    h=a['hourly']; out['places'].append({'id':s['id'],'lon':s['lon'],'lat':s['lat'],'temp':[r(x) for x in h[V[0]]],'code':h[V[1]],'cloud':h[V[2]],'rain':[r(x,1) for x in h[V[3]]],'wind':[r(x) for x in h[V[4]]],'dir':h[V[5]],'vis':[None if x is None else round(x/1000,1) for x in h[V[6]]],'pm':[r(x) for x in q['hourly']['pm2_5']]})
N=12; pts=[]
for j in range(N):
    for i in range(N):
        m=41.5-(j+.5)/N*37; pts.append((round((math.atan(math.exp(m*math.pi/180))-math.pi/4)*360/math.pi,2),round(64.5+(i+.5)/N*37,2)))
G=[]
for k in range(0,len(pts),72):
    P=pts[k:k+72]; G+=get(f'{F}&latitude={",".join(str(p[0]) for p in P)}&longitude={",".join(str(p[1]) for p in P)}&hourly=cloud_cover,precipitation,weather_code,temperature_2m')
b=bytearray()
for t in range(0,n,3):
    for g in G:
        h=g['hourly']; f=lambda k:(h[k][t] if h[k][t] is not None else 0); b+=bytes([round(f('cloud_cover')*2.55),min(255,round(f('precipitation')*20)),round(f('weather_code')),max(0,min(255,round(f('temperature_2m')+60)))])
out['grid']={'n':N,'step':3,'data':base64.b64encode(bytes(b)).decode()}
json.dump(out,open('site/weather.json','w'),separators=(',',':')); now=int((datetime.datetime.now().timestamp()-t0)//3600)
for p in out['places']: print(p['id'],p['temp'][now],'code',p['code'][now],'cloud',p['cloud'][now],'rain',p['rain'][now],'vis',p['vis'][now],'pm',p['pm'][now],'| rainy hours ahead',sum((x or 0)>.2 for x in p['rain']),'nulls',sum(x is None for k in ('temp','code','cloud','vis') for x in p[k]))
