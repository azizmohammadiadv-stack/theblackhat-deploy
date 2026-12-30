"""Real POSIX integration tests; isolated /tmp fixtures, never the hosting path."""
from pathlib import Path
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
from urllib.parse import urlsplit,unquote
import unittest,tempfile,threading,hashlib,json,subprocess,os,signal,time,shutil
TOOLS=Path(__file__).resolve().parent;ROOT=TOOLS.parents[1];SHA='a'*40
digest=lambda b:hashlib.sha256(b).hexdigest()
class TransactionTests(unittest.TestCase):
 def setUp(self):
  self.tmp=Path(tempfile.mkdtemp(prefix='blackhat-09h-'));self.addCleanup(shutil.rmtree,self.tmp)
  self.target=self.tmp/'target';self.release=self.tmp/'release';self.state=self.tmp/'state'
  self.target.mkdir(mode=0o750);self.state.mkdir(mode=0o700);(self.state/'.blackhat-sandbox').write_text('test')
  self.rows=json.loads((ROOT/'release-files.json').read_text())['files'];self.assets=json.loads((ROOT/'host-required-assets.json').read_text())['files'];self.old={};checks=[]
  for row in self.rows:
   name=row['path'];before=('BASE '+name).encode();after=('NEXT '+name).encode() if name in ['index.html','en/index.html','assets/static/phase09c-home.css'] else before
   for base,data in [(self.target,before),(self.release/'public',after)]:
    p=base/name;p.parent.mkdir(parents=True,exist_ok=True);p.write_bytes(data);p.chmod(0o644)
   self.old[name]=before;checks.append(digest(after)+'  '+name+'\n')
  (self.release/'release-files.sha256').write_text(''.join(checks))
  media=[]
  for row in self.assets:
   p=self.target/row['path'];p.parent.mkdir(parents=True,exist_ok=True);data=('TEST ASSET '+row['path']).encode();p.write_bytes(data);media.append(digest(data)+'  '+row['path']+'\n')
  (self.release/'host-required-assets.sha256').write_text(''.join(media))
  for name in ['.htaccess','en/.htaccess','.user.ini']:(self.target/name).write_text('PRIVATE HOST CONFIG '+name)
  (self.target/'unknown-host-file.txt').write_text('KEEP')
  for p in self.target.rglob('*'):
   if p.is_dir():p.chmod(0o750)
  self.fail_new=False;test=self
  class Handler(BaseHTTPRequestHandler):
   def do_GET(handler):
    path=unquote(urlsplit(handler.path).path).lstrip('/');path=(path+'index.html') if path=='' or path.endswith('/') else path;p=test.target/path
    if not p.is_file():handler.send_error(404);return
    data=p.read_bytes()
    if test.fail_new and data.startswith(b'NEXT'):handler.send_error(500);return
    handler.send_response(200);handler.send_header('Content-Length',str(len(data)));handler.end_headers();handler.wfile.write(data)
   def log_message(self,*a):pass
  self.server=ThreadingHTTPServer(('127.0.0.1',0),Handler);threading.Thread(target=self.server.serve_forever,daemon=True).start();self.addCleanup(self.server.shutdown);self.base='http://127.0.0.1:'+str(self.server.server_port)
 def command(self,action='apply'):
  return ['/bin/sh',str(TOOLS/'transaction.sh'),'--sandbox',action,str(self.release),SHA,str(self.target),str(self.state),self.base]
 def run_tx(self,**extra):return subprocess.run(self.command(),env={**os.environ,**extra},capture_output=True,text=True,timeout=180)
 def unchanged(self):
  for name,data in self.old.items():self.assertEqual((self.target/name).read_bytes(),data)
  self.assertEqual((self.target/'unknown-host-file.txt').read_text(),'KEEP')
  self.assertEqual((self.target/'.htaccess').read_text(),'PRIVATE HOST CONFIG .htaccess')
  self.assertEqual((self.target/'en/.htaccess').read_text(),'PRIVATE HOST CONFIG en/.htaccess')
  self.assertEqual(self.target.stat().st_mode&0o777,0o750)
 def test_success_and_explicit_rollback(self):
  r=self.run_tx();self.assertEqual(r.returncode,0,r.stdout+r.stderr);self.assertIn('DEPLOY_PASS',r.stdout);self.assertEqual((self.state/'current.sha').read_text().strip(),SHA)
  self.assertEqual((self.target/'assets').stat().st_mode&0o777,0o750);self.assertEqual((self.target/'index.html').stat().st_mode&0o777,0o644)
  r=subprocess.run(self.command('rollback'),capture_output=True,text=True,timeout=180);self.assertEqual(r.returncode,0,r.stdout+r.stderr);self.unchanged()
 def test_missing_asset_writes_nothing(self):
  (self.target/self.assets[0]['path']).unlink();r=self.run_tx();self.assertNotEqual(r.returncode,0);self.unchanged();self.assertFalse((self.state/'pending.sha').exists())
 def test_bad_source_hash_writes_nothing(self):
  (self.release/'public/index.html').write_text('CORRUPTED');r=self.run_tx();self.assertNotEqual(r.returncode,0);self.unchanged()
 def test_mid_copy_failure_rolls_back(self):
  r=self.run_tx(BLACKHAT_TEST_FAIL_AFTER='2');self.assertNotEqual(r.returncode,0);self.assertIn('ROLLBACK_PASS',r.stdout);self.unchanged()
 def test_failed_live_health_rolls_back(self):
  self.fail_new=True;r=self.run_tx();self.assertNotEqual(r.returncode,0);self.assertIn('HEALTH_HTTP_FAIL',r.stdout);self.assertIn('ROLLBACK_PASS',r.stdout);self.unchanged()
 def test_symlink_refused(self):
  p=self.target/'index.html';p.unlink();p.symlink_to(self.target/'about.html');r=self.run_tx();self.assertNotEqual(r.returncode,0);self.assertTrue(p.is_symlink())
 def test_hard_interruption_can_recover(self):
  p=subprocess.Popen(self.command(),env={**os.environ,'BLACKHAT_TEST_PAUSE_AFTER':'2'},stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL,start_new_session=True)
  deadline=time.monotonic()+150;touched=self.state/'backups'/SHA/'touched'
  while time.monotonic()<deadline:
   if touched.exists() and len(touched.read_text().splitlines())>=2:break
   if p.poll() is not None:self.fail('Transaction ended before injected pause')
   time.sleep(.05)
  else:os.killpg(p.pid,signal.SIGKILL);self.fail('No pause reached')
  os.killpg(p.pid,signal.SIGKILL);p.wait();self.assertTrue((self.state/'pending.sha').exists())
  r=subprocess.run(self.command('rollback'),capture_output=True,text=True,timeout=180);self.assertEqual(r.returncode,0,r.stdout+r.stderr);self.unchanged()
 def test_marker_rejects_non_main(self):
  env={**os.environ,'GITHUB_REPOSITORY':'azizmohammadiadv-stack/theblackhat-deploy','GITHUB_REF':'refs/heads/ci/test','GITHUB_EVENT_NAME':'push','GITHUB_SHA':SHA}
  r=subprocess.run(['python3',str(TOOLS/'ci_ready.py')],env=env,capture_output=True,text=True);self.assertNotEqual(r.returncode,0)
class DanaMigrationTests(unittest.TestCase):
 setUp=TransactionTests.setUp
 command=TransactionTests.command
 run_tx=TransactionTests.run_tx
 unchanged=TransactionTests.unchanged
 def test_missing_private_font_writes_nothing(self):
  row=next(r for r in self.assets if r['path'].endswith('dana-500.ttf'))
  (self.target/row['path']).unlink();r=self.run_tx();self.assertNotEqual(r.returncode,0);self.unchanged()
 def test_bad_private_font_hash_writes_nothing(self):
  row=next(r for r in self.assets if r['path'].endswith('dana-800.ttf'))
  (self.target/row['path']).write_bytes(b'WRONG FONT');r=self.run_tx();self.assertNotEqual(r.returncode,0);self.unchanged()
 def test_new_css_missing_before_is_created_then_rollback_removes_only_it(self):
  name='assets/static/dana-fa.css';(self.target/name).unlink()
  r=self.run_tx();self.assertEqual(r.returncode,0,r.stdout+r.stderr)
  r=subprocess.run(self.command('rollback'),capture_output=True,text=True,timeout=180)
  self.assertEqual(r.returncode,0,r.stdout+r.stderr);self.assertFalse((self.target/name).exists())
  self.old.pop(name);self.unchanged()
 def test_font_symlink_refused(self):
  row=next(r for r in self.assets if r['path'].endswith('dana-700.ttf'));p=self.target/row['path'];p.unlink();p.symlink_to(self.target/'index.html')
  r=self.run_tx();self.assertNotEqual(r.returncode,0);self.unchanged()

if __name__=='__main__':unittest.main(verbosity=2)
