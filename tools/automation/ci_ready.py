"""Publish an immutable validation marker; no host credential or deployment API."""
import os,json,urllib.request,urllib.error
REPO='azizmohammadiadv-stack/theblackhat-deploy'
def main():
 assert os.environ.get('GITHUB_REPOSITORY')==REPO
 assert os.environ.get('GITHUB_REF')=='refs/heads/main'
 assert os.environ.get('GITHUB_EVENT_NAME')=='push'
 sha=os.environ['GITHUB_SHA'];assert len(sha)==40 and all(c in '0123456789abcdef' for c in sha)
 token=os.environ['GITHUB_TOKEN']
 def api(path,body=None):
  req=urllib.request.Request('https://api.github.com/repos/'+REPO+path,data=None if body is None else json.dumps(body).encode(),headers={'Authorization':'Bearer '+token,'Accept':'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28','Content-Type':'application/json'})
  with urllib.request.urlopen(req,timeout=30) as r:return json.load(r)
 if api('/git/ref/heads/main')['object']['sha']!=sha:
  print('STALE_MAIN_SKIPPED');return
 tag='blackhat-ci-'+sha
 try:existing=api('/git/ref/tags/'+tag)
 except urllib.error.HTTPError as e:
  if e.code!=404:raise RuntimeError('Marker lookup failed; no secret values logged') from None
  existing=api('/git/refs',{'ref':'refs/tags/'+tag,'sha':sha})
 assert existing['object']['sha']==sha
 print('MAIN_VALIDATION_MARKER_READY sha='+sha)
if __name__=='__main__':main()
