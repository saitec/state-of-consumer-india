import json,sys
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
from fontTools.pens.recordingPen import DecomposingRecordingPen
f=TTFont('../wrapped-2026/assets/fontsrc/archivo.ttf'); print([(a.axisTag,a.minValue,a.maxValue) for a in f['fvar'].axes])
f=instancer.instantiateVariableFont(f,{'wght':780,'wdth':112}); cm=f.getBestCmap(); gs=f.getGlyphSet(); u=f['head'].unitsPerEm; o={}
for ch in ''.join(map(chr,range(32,127)))+'₹×–—’·é+−':
    if ord(ch) not in cm: print('missing',ch); continue
    p=DecomposingRecordingPen(gs); g=gs[cm[ord(ch)]]; g.draw(p); s=''
    for op,a in p.value:
        if op=='qCurveTo':
            a=list(a)
            for i in range(len(a)-1):
                c=a[i]; e=a[i+1] if i==len(a)-2 else ((a[i][0]+a[i+1][0])/2,(a[i][1]+a[i+1][1])/2); s+=f'Q{c[0]:g} {c[1]:g} {e[0]:g} {e[1]:g} '
        elif op=='curveTo': s+='C'+' '.join(f'{x:g} {y:g}' for x,y in a)+' '
        elif op in('moveTo','lineTo'): s+=('M' if op=='moveTo' else 'L')+f'{a[0][0]:g} {a[0][1]:g} '
        else: s+='Z '
    o[ch]=[round(g.width),s.strip()]
json.dump({'upm':u,'cap':f['OS/2'].sCapHeight,'g':o},open('site/glyphs.json','w'),ensure_ascii=False,separators=(',',':')); print(len(o),u)
