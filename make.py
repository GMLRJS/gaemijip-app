"""~/Documents/gaemijip 화면을 앱용 www/ 로 만들기. 인증키·초대 코드·시세는 넣지 않음."""
import os,re,shutil,sys
S=os.path.expanduser('~/Documents/gaemijip');A=os.path.dirname(os.path.abspath(__file__));W=A+'/www';N=A+'/node_modules/@fontsource/'
shutil.rmtree(W,ignore_errors=True);os.makedirs(W+'/fonts');css=''
for p,fs in (('do-hyeon',('korean-400','latin-400')),('ibm-plex-sans-kr',('korean-400','latin-400','korean-500','latin-500','korean-700','latin-700'))):
    for f in fs:
        c=open(N+p+'/'+f+'.css').read();c=re.sub(r",\s*url\([^)]*\.woff\)\s*format\('woff'\)",'',c)
        for u in re.findall(r'url\(\./files/([^)]+)\)',c):
            if os.path.exists(N+p+'/files/'+u): shutil.copy(N+p+'/files/'+u,W+'/fonts/')
        css+=c.replace('./files/','fonts/')
sys.path.insert(0,S)
from build import render_page  # 화면 원본은 서버 저장소의 web/ 에 나뉘어 있어, 합치는 일은 서버 쪽 함수에 맡김
b=render_page()
b=re.sub(r'<link rel="stylesheet" href="https://fonts[^>]*>','',b)
b=b.replace('글꼴을 Google에서 불러와 IP 주소 등 접속 정보가 Google에 전달될 수 있습니다. ','')
open(W+'/index.html','w',encoding='utf-8').write('<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover"><link rel="stylesheet" href="fonts.css"><style>:root{padding-block:env(safe-area-inset-top,0px) env(safe-area-inset-bottom,0px)}html{touch-action:manipulation;-webkit-text-size-adjust:100%}body{margin:0;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent}input{-webkit-user-select:text;user-select:text}[hidden]{display:none!important}</style>'+b.replace('</style>','</style></head><body><script>window.GAEMI_APP=1;window.GAEMI_BASE="https://gaemi.ddlog.kr/";window.GAEMI_API="https://gaemi.ddlog.kr/api"</script>',1)+'</body></html>')
open(W+'/fonts.css','w').write(css);shutil.copy(S+'/match.js',W)
print(sum(os.path.getsize(os.path.join(r,f)) for r,_,fs in os.walk(W) for f in fs)//1024,'KB')
