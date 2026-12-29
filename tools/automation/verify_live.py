"""A green build is insufficient: wait for the real HTTPS site's exact bytes."""
from pathlib import Path
from urllib.request import Request,urlopen
from concurrent.futures import ThreadPoolExecutor
import json,hashlib,time,os,subprocess,sys
ROOT=Path(__file__).resolve().parents[2];BASE='https://theblackhat.ir'
def main():
 sha=os.environ['GITHUB_SHA'];assert os.environ.get('GITHUB_REF')=='refs/heads/main'
 rows=json.loads((ROOT/'release-files.json').read_text('utf-8'))['files']
 try:old={r['path']:r['sha256'] for r in json.loads(subprocess.check_output(['git','show','HEAD^:release-files.json'],cwd=ROOT))['files']}
 except Exception:old={}
 changed=[r for r in rows if old.get(r['path'])!=r['sha256']];probes=(changed or rows)[:3]
 def check(r):
  path={'index.html':'','en/index.html':'en/'}.get(r['path'],r['path']);url=BASE+'/'+path+'?blackhat_release='+sha
  try:
   with urlopen(Request(url,headers={'Cache-Control':'no-cache','Pragma':'no-cache','User-Agent':'BlackHat-Release-Verification'}),timeout=15) as response:
    return response.status==200 and response.url.startswith(BASE+'/') and hashlib.sha256(response.read()).hexdigest()==r['sha256']
  except Exception:return False
 deadline=time.monotonic()+900
 while time.monotonic()<deadline:
  if all(map(check,probes)):
   with ThreadPoolExecutor(max_workers=4) as pool:healthy=all(pool.map(check,rows))
   if healthy:
    print('ACTUAL_PRODUCTION_VERIFIED sha='+sha+' files=195 domain=theblackhat.ir')
    summary=os.environ.get('GITHUB_STEP_SUMMARY')
    if summary:
     with open(summary,'a') as f:f.write('## Production verified\n195 actual HTTPS file hashes match `'+sha+'`.\n')
    return
  print('WAITING_FOR_ACTUAL_PRODUCTION sha='+sha,flush=True);time.sleep(20)
 raise SystemExit('PRODUCTION_NOT_VERIFIED: host not configured, blocked, failed, or rolled back; inspect private host log. CI validation alone is not deployment success.')
if __name__=='__main__':main()
