"""Download referenced public frontend dependencies. Large media are cached on demand by server.mjs."""
from pathlib import Path
import re, urllib.request, concurrent.futures
ROOT=Path(__file__).resolve().parents[1]/'public'
BASE='https://d3m0q7z5oju837.cloudfront.net'
seen=set()
pattern=re.compile(r'(?:["`\'(]|url\()(?:\./)?([\w-]+\.(?:js|css|woff2?|svg|avif|webp|png|m4a))["`\')?]')
def get(name):
 p=ROOT/'static'/name
 if p.exists():return p
 try:
  with urllib.request.urlopen(BASE+'/static/'+name,timeout=40) as r:data=r.read()
  if len(data)>5000000:return None
  p.write_bytes(data)
  print(name,len(data),flush=True)
  return p
 except Exception as e:print('SKIP',name,str(e),flush=True)
for round in range(8):
 names=set()
 for p in (ROOT/'static').iterdir():
  if p.suffix in ['.js','.css']:
   names.update(pattern.findall(p.read_text()))
 names-=seen
 if not names:break
 seen.update(names)
 with concurrent.futures.ThreadPoolExecutor(max_workers=12) as pool:list(pool.map(get,names))
print('Hydration finished.',flush=True)
