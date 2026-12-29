"""CI validation only. The host needs neither Python nor Node."""
from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urlsplit,unquote
import json,hashlib,subprocess,re,posixpath
ROOT=Path(__file__).resolve().parents[2]
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def main():
 rows=json.loads((ROOT/'release-files.json').read_text('utf-8'))['files'];assets=json.loads((ROOT/'host-required-assets.json').read_text('utf-8'))['files']
 assert len(rows)==195 and len(assets)==111
 names={r['path'] for r in rows};media={r['path'] for r in assets};assert len(names)==195 and len(media)==111
 assert {p.relative_to(ROOT/'public').as_posix() for p in (ROOT/'public').rglob('*') if p.is_file()}==names
 for r in rows:assert sha(ROOT/'public'/r['path'])==r['sha256']
 for name in ['release-files','host-required-assets']:
  data=json.loads((ROOT/(name+'.json')).read_text('utf-8'))['files'];expected=''.join(f"{r['sha256']}  {r['path']}\n" for r in data)
  assert (ROOT/(name+'.sha256')).read_bytes()==expected.encode()
 class Page(HTMLParser):
  def __init__(self,s):super().__init__();self.nodes=[];self.ids=[];self.feed(s)
  def handle_starttag(self,t,a):
   a=dict(a);self.nodes.append((t,a))
   if a.get('id'):self.ids.append(a['id'])
 pages={n:Page((ROOT/'public'/n).read_text('utf-8')) for n in names if n.endswith('.html')};assert len(pages)==96
 refs=0
 for n,p in pages.items():
  assert len(p.ids)==len(set(p.ids))
  for tag,a in p.nodes:
   if tag not in ['a','link','script','img']:continue
   u=urlsplit(a.get('src' if tag in ['script','img'] else 'href',''))
   if u.scheme in ['mailto','tel','data','javascript'] or u.netloc and u.netloc!='theblackhat.ir':continue
   path=u.path.lstrip('/') if u.path.startswith('/') else posixpath.normpath(posixpath.join(posixpath.dirname(n),u.path)) if u.path else n
   if path in ['', '.'] or path.endswith('/'):path=('' if path=='.' else path)+'index.html'
   path=unquote(path);assert path in names|media,(n,path)
   if u.fragment and path in pages:assert unquote(u.fragment) in pages[path].ids,(n,u.fragment)
   refs+=1
 for p in (ROOT/'public').rglob('*'):
  assert not p.is_symlink()
  if p.is_file():
   s=p.read_text('utf-8');assert 'thblackhat.ir' not in s and 'C:/Users' not in s and '127.0.0.1' not in s and 'localhost' not in s
   if p.suffix=='.js':subprocess.run(['node','--check',str(p)],check=True,capture_output=True)
 for p in ROOT.rglob('*'):
  if '.git' in p.parts or any(x in p.parts for x in ['build','local','review','__pycache__']):continue
  if p.is_file():assert p.suffix.lower() not in ['.png','.jpg','.jpeg','.webp','.svg','.ttf','.otf','.woff','.woff2','.zip','.pem','.key'] and p.name not in ['.htaccess','.env','.htpasswd','php.ini','.user.ini'],p
 subprocess.run(['/bin/sh','tools/build.sh'],cwd=ROOT,check=True)
 print(json.dumps({'status':'CI_VALIDATE_PASS','pages':96,'references':refs,'payload_files':195,'host_only_assets':111}))
if __name__=='__main__':main()
