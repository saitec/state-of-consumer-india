# Draws India in text from the map's own mask, with a letter at each stop.
import json,math,sys
from PIL import Image
im=Image.open('site/masks.png'); W=int(sys.argv[1]) if len(sys.argv)>1 else 64; ch=int(sys.argv[2]) if len(sys.argv)>2 else 0
LON0,LON1,M0,M1=64.5,101.5,4.5,41.5; S=im.size[0]; g=im.split()[ch]
merc=lambda a: math.degrees(math.log(math.tan(math.pi/4+math.radians(a)/2)))
x0,x1=(64.6-LON0)/37*S,(98-LON0)/37*S; y0,y1=(M1-merc(37.6))/37*S,(M1-merc(7.6))/37*S
H=round(W*(y1-y0)/(x1-x0)*.5); cw,rh=(x1-x0)/W,(y1-y0)/H; R=[]
for r in range(H):
    row=''
    for c in range(W):
        b=g.crop((int(x0+c*cw),int(y0+r*rh),int(x0+(c+1)*cw)+1,int(y0+(r+1)*rh)+1)); d=list(b.tobytes()); f=sum(v>127 for v in d)/len(d)
        row+=' ' if f<.3 else ':' if f<.75 else '.'
    R.append(list(row))
for s in json.load(open('site/playbook.json'))['stops']:
    if s.get('lon'):
        c=int(((s['lon']-LON0)/37*S-x0)/cw); r=int(((M1-merc(s['lat']))/37*S-y0)/rh)
        left=s['id'] in ('bengaluru','mumbai','ahmedabad','jaipur'); t=(s['place']+' o') if left else ('o '+s['place']); c-=len(t)-1 if left else 0
        for k,a in enumerate(t):
            if 0<=c+k<W: R[r][c+k]=a
print('\n'.join(''.join(r).rstrip() for r in R))
