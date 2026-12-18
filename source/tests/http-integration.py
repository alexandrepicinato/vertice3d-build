"""Isolated HTTP integration suite. Runtime paths configured via environment."""
import os,pathlib,subprocess,tempfile,shutil,time,urllib.request,urllib.error,urllib.parse,http.cookiejar,json,re,uuid
root=pathlib.Path(__file__).resolve().parents[2];runtime=pathlib.Path(os.environ.get('VERTICE_RUNTIME','/tmp/vertice-runtime'));basebin=runtime/'root/usr';env=os.environ.copy();env['LD_LIBRARY_PATH']=str(basebin/'lib/x86_64-linux-gnu');php=str(runtime/'bin/php')
work=pathlib.Path(tempfile.mkdtemp(prefix='vertice-qa-'));web=work/'app';shutil.copytree(root,web,ignore=shutil.ignore_patterns('node_modules','config.php','setup.lock','package.json'))
log=open(work/'servers.log','w');dbpath=work/'db';subprocess.run([str(basebin/'bin/mariadb-install-db'),'--no-defaults','--basedir='+str(basebin),'--datadir='+str(dbpath),'--auth-root-authentication-method=normal','--skip-test-db'],env=env,stdout=log,stderr=log,check=True)
mysql=subprocess.Popen([str(basebin/'sbin/mariadbd'),'--no-defaults','--basedir='+str(basebin),'--datadir='+str(dbpath),'--bind-address=127.0.0.1','--port=33079','--socket=','--pid-file='+str(work/'mysql.pid'),'--log-error='+str(work/'mysql.log')],env=env,stdout=log,stderr=log)
router=work/'router.php';router.write_text('''<?php
$root=getenv('VERTICE_TEST_ROOT');$path=parse_url($_SERVER['REQUEST_URI'],PHP_URL_PATH);if(!str_starts_with($path,'/qa/')){http_response_code(404);return;}$path=substr($path,3);if(str_contains(rawurldecode($path),'..')||preg_match('~^/(private|source|docs)(/|$)|/\\.~',$path)){http_response_code(403);echo 'Forbidden';return;}if(preg_match('~^/api/([^/]+)$~',$path,$m)){$_GET['route']=$m[1];require $root.'/api.php';return;}if($path==='/')$path='/index.php';if(is_file($root.$path)){if(str_ends_with($path,'.php'))require $root.$path;else readfile($root.$path);return;}http_response_code(404);
''');env['VERTICE_TEST_ROOT']=str(web)
base='http://127.0.0.1:18761/qa/';checks=0
class Client:
 def __init__(self):self.opener=urllib.request.build_opener(urllib.request.ProxyHandler({}),urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()));self.csrf=''
 def req(self,path='',data=None,raw=None,token=True,content=None):
  headers={};body=None
  if data is not None:body=json.dumps(data).encode();headers['Content-Type']='application/json'
  if raw is not None:body=raw;headers['Content-Type']=content or 'application/dxf'
  if body is not None and token:headers['X-CSRF-Token']=self.csrf
  try:r=self.opener.open(urllib.request.Request(base+path,data=body,headers=headers),timeout=20)
  except urllib.error.HTTPError as e:r=e
  return r.code,r.read()
 def form(self,path,data):
  try:r=self.opener.open(base+path,urllib.parse.urlencode(data).encode(),timeout=20)
  except urllib.error.HTTPError as e:r=e
  return r.code,r.read()
 def token(self,path):
  code,b=self.req(path);m=re.search(rb'name="csrf" value="([^"]+)"',b);assert m,(code,b[:400]);return m[1].decode()
 def auth(self):
  d=expect(self.req('api/auth'),200);self.csrf=d['csrf'];return d
 def login(self,email,password):
  code,b=self.form('login.php',dict(csrf=self.token('login.php'),email=email,password=password));assert code==200 and b'Carregando' in b,(code,b[:900]);self.auth()
def expect(r,status):
 global checks
 assert r[0]==status,(r[0],r[1][:1600]);checks+=1
 try:return json.loads(r[1])
 except:return r[1]
def ok(v,msg):
 global checks
 assert v,msg;checks+=1
try:
 init=subprocess.run([php,'-r',"for($i=0;$i<60;$i++){try{$p=new PDO('mysql:host=127.0.0.1;port=33079','root','');$p->exec('CREATE DATABASE vertice_test CHARACTER SET utf8mb4');exit;}catch(Throwable $e){usleep(100000);}}fwrite(STDERR,$e->getMessage());exit(1);"],env=env,capture_output=True);assert init.returncode==0,init.stderr
 server=subprocess.Popen([php,'-S','127.0.0.1:18761',str(router)],env=env,stdout=log,stderr=log)
 for i in range(50):
  try:c=Client();c.req('install.php');break
  except:time.sleep(.1)
 fixture=json.loads((root/'source/tests/build-fixture.json').read_text());study=fixture['study'];key=re.search("return '([^']+)'",(web/'private/install-key.php').read_text())[1];password='Test-Only-Password-2026'
 code,b=c.form('install.php',dict(csrf=c.token('install.php'),install_key=key,url=base,host='127.0.0.1',port=33079,database='vertice_test',username='root',dbpassword='',name='QA Admin',email='qa@example.test',password=password,mail_from=''));ok(b'conclu' in b,(code,b[:1800]));expect(c.req('install.php'),403);print('PASS installer in subdirectory; reinstallation blocked',flush=True)
 c.login('qa@example.test',password);ws=expect(c.req('api/workspaces'),200);company=ws['workspaces'][0]['id'];data=dict(company=company,study=study,revision=0);expect(c.req('api/studies',data,token=False),403);expect(c.req('api/studies',data),200);expect(c.req('api/studies',data),409)
 study['name']='QA persistência';expect(c.req('api/studies',dict(data,revision=1)),200);r=expect(c.req('api/studies?company='+company+'&id='+study['id']),200);ok(r['revision']==2 and r['study']['name']==study['name'],'Reopen');ok(len(expect(c.req('api/studies?company='+company+'&id='+study['id']+'&history=1'),200))==2,'History')
 bad=json.loads(json.dumps(study));bad['scenarios'][0]['building']['floors']=-3;expect(c.req('api/studies',dict(data,study=bad,revision=2)),400)
 token=c.token('users.php');_,b=c.form('users.php',dict(csrf=token,company=company,name='QA Reader',email='reader@example.test',password=password,role='viewer'));ok(b'criado' in b,'Create reader');viewer=Client();viewer.login('reader@example.test',password);expect(viewer.req('api/studies?company='+company),200);expect(viewer.req('api/studies',dict(data,revision=2)),403);other=expect(c.req('api/workspaces',dict(action='create',name='QA empresa B')),200);expect(viewer.req('api/studies?company='+other['id']),403);expect(c.req('api/studies?company='+other['id']+'&id='+study['id']),404);print('PASS authentication, CSRF, validation, revisions, viewer and tenant isolation',flush=True)
 s=study['scenarios'][0];suffix='&company='+company+'&study='+study['id']+'&scenario='+s['id'];report=expect(c.req('api.php?route=calculate'+suffix),200)['report'];ok(abs(report['calculation']['vgv']-fixture['expected']['vgv'])<.001,'Backend calculation');expect(viewer.req('api.php?route=calculate'+suffix),200)
 studio=json.loads(s['studio']);studio['design']['name']='Motor independente QA';sd=dict(company=company,studyId=study['id'],scenarioId=s['id'],revision=2,raw=json.dumps(studio),action='save');r=expect(c.req('api.php?route=studio',sd),200);ok(r['revision']==3,'Studio revision');expect(c.req('api.php?route=studio',sd),409);expect(viewer.req('api.php?route=studio',dict(sd,revision=3)),403);r=expect(c.req('api.php?route=studio',dict(sd,revision=3,action='apply')),200);ok(r['revision']==4 and r['study']['scenarios'][0]['building']['floors']==6,'Apply massing');expect(c.req('api.php?route=studio',dict(sd,revision=4,raw='{}')),400);print('PASS independent motor save/apply, topology validation and concurrent edits',flush=True)
 p=dict(company=company,studyId=study['id'],scenarioId=s['id'],revision=0,plan={'startDate':'2026-11-01','tasks':[{'id':'a','name':'Fundação','duration':10,'cost':1000},{'id':'b','name':'Estrutura','duration':20,'cost':2000,'dependencies':['a']}]});r=expect(c.req('api.php?route=planning',p),200);ok(r['plan']['duration']==30,'CPM');expect(c.req('api.php?route=planning',p),409);expect(viewer.req('api.php?route=planning',dict(p,revision=1)),403);expect(c.req('api.php?route=planning'+suffix.replace(company,other['id'])),404)
 boundary='VerticeQA';blob=('--'+boundary+'\r\nContent-Disposition: form-data; name="file"; filename="evidencia.txt"\r\nContent-Type: text/plain\r\n\r\nEvidencia de teste\r\n--'+boundary+'--\r\n').encode();d=expect(c.req('api.php?route=documents'+suffix,raw=blob,content='multipart/form-data; boundary='+boundary),200);expect(viewer.req('api.php?route=documents'+suffix,raw=blob,content='multipart/form-data; boundary='+boundary),403);docs=expect(c.req('api.php?route=documents'+suffix),200);ok(len(docs)==1,'Document list');b=expect(c.req('api.php?route=documents'+suffix+'&id='+d['id']),200);ok(b==b'Evidencia de teste','Document bytes');expect(c.req('api.php?route=documents'+suffix.replace(company,other['id'])+'&id='+d['id']),404);badblob=blob.replace(b'evidencia.txt',b'evidencia.php');expect(c.req('api.php?route=documents'+suffix,raw=badblob,content='multipart/form-data; boundary='+boundary),400);print('PASS planning persistence and private validated document upload/download',flush=True)
 for path in ['private/config.php','source/package.json','../private/config.php']:expect(c.req(path),403)
 anon=Client();expect(anon.req('api/studies?company='+company),401);expect(anon.req('api.php?route=studio'+suffix),401)
 token=c.token('update.php');_,b=c.form('update.php',dict(csrf=token));ok(b'atualizado' in b,'Idempotent update');expect(viewer.req('update.php'),403);r=expect(c.req('api/studies?company='+company+'&id='+study['id']),200);ok(r['revision']==4,'Update preserves study');events=expect(c.req('api.php?route=audit'+suffix),200);ok(len(events)>=6,'Audit trail');expect(c.req('logout.php'),200);c.login('qa@example.test',password);r=expect(c.req('api/studies?company='+company+'&id='+study['id']),200);ok(r['revision']==4,'New session preserves data');print('PASS additive update, audit, logout/login and persistence',flush=True)
 env['VERTICE_UPGRADE_DSN']='mysql:host=127.0.0.1;port=33079;charset=utf8mb4'
 subprocess.run([php,str(root/'source/tests/upgrade.php'),str(web)],env=env,check=True)
 print(f'ALL PASS: {checks} HTTP assertions, PHP 8.4 / MariaDB 11.8.6',flush=True)
finally:
 if 'server' in locals():server.terminate();server.wait(timeout=10)
 mysql.terminate();mysql.wait(timeout=20);log.close();print('Runtime evidence:',work)
