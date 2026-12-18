import os, pathlib, subprocess, tempfile, shutil, time, urllib.request, urllib.error, urllib.parse, http.cookiejar,json,re,uuid
root=pathlib.Path(__file__).resolve().parents[1]
runtime=pathlib.Path('/tmp/vertice-runtime')
web=pathlib.Path(tempfile.mkdtemp(prefix='vertice-http-'))/'app'
shutil.copytree(root/'Vertice-public_html',web)
env=os.environ.copy();env['LD_LIBRARY_PATH']=str(runtime/'root/usr/lib/x86_64-linux-gnu');env['VERTICE_TEST_ROOT']=str(web)
php=[str(runtime/'root/usr/bin/php8.3'),'-c',str(runtime/'php.ini')]
log=open(runtime/'test-servers.log','w')
mysql=subprocess.Popen([str(runtime/'root/usr/sbin/mariadbd'),'--no-defaults','--user=root','--datadir='+str(runtime/'db'),'--basedir='+str(runtime/'root/usr'),'--bind-address=127.0.0.1','--port=33079','--socket=','--pid-file='+str(runtime/'mysql.pid'),'--log-error='+str(runtime/'mysql.log'),'--skip-grant-tables'],env=env,stdout=log,stderr=log)
server=subprocess.Popen(php+['-S','127.0.0.1:18761',str(root/'tests/router.php')],env=env,stdout=log,stderr=log)
base='http://127.0.0.1:18761/app/'
class Client:
 def __init__(self):self.opener=urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()));self.csrf=''
 def req(self,path='',data=None,raw=None,token=True):
  headers={};body=None
  if data is not None:body=json.dumps(data).encode();headers['Content-Type']='application/json'
  if raw is not None:body=raw;headers['Content-Type']='application/dxf'
  if body is not None and token:headers['X-CSRF-Token']=self.csrf
  try:r=self.opener.open(urllib.request.Request(base+path,data=body,headers=headers),timeout=10)
  except urllib.error.HTTPError as e:r=e
  b=r.read();return r.code,b
 def form(self,path,data):
  try:r=self.opener.open(base+path,urllib.parse.urlencode(data).encode(),timeout=10)
  except urllib.error.HTTPError as e:r=e
  return r.code,r.read()
 def token(self,path):
  code,b=self.req(path);m=re.search(rb'name="csrf" value="([^"]+)"',b);assert m,(code,b[:300]);return m[1].decode()
 def auth(self):
  c,b=self.req('api/auth');assert c==200,(c,b);self.csrf=json.loads(b)['csrf'];return json.loads(b)
 def login(self,email,password):
  token=self.token('login.php');code,b=self.form('login.php',dict(csrf=token,email=email,password=password));assert code==200 and b'Carregando' in b,(code,b[:800]);self.auth()
def expect(result,status):
 assert result[0]==status,(result[0],result[1][:600]);return json.loads(result[1]) if result[1] else None
try:
 for i in range(40):
  try:
   c=Client();c.req('install.php');break
  except Exception:time.sleep(.15)
 time.sleep(.4)
 fixture=json.loads((root/'fixture.json').read_text());study=fixture['study'];key=(root/'install-key.txt').read_text()
 token=c.token('install.php')
 code,b=c.form('install.php',dict(csrf=token,install_key=key,url=base,host='127.0.0.1',port=33079,database='vertice_test',username='root',dbpassword='',name='Administrador Teste',email='admin@example.test',password='Test-Only-Password-2026',mail_from=''))
 assert b'conclu' in b,(code,b.decode()[:1600])
 assert c.req('install.php')[0]==403
 print('PASS install and reinstallation lock',flush=True)
 c.login('admin@example.test','Test-Only-Password-2026')
 ws=expect(c.req('api/workspaces'),200);company=ws['workspaces'][0]['id']
 data=dict(company=company,study=study,revision=0)
 expect(c.req('api/studies',data,token=False),403)
 expect(c.req('api/studies',data),200)
 expect(c.req('api/studies',data),409)
 study['name']='Persistido em PHP'
 expect(c.req('api/studies',dict(data,revision=1)),200)
 reopened=expect(c.req('api/studies?company='+company+'&id='+study['id']),200)
 assert reopened['study']['name']==study['name'] and reopened['revision']==2
 history=expect(c.req('api/studies?company='+company+'&id='+study['id']+'&history=1'),200);assert len(history)==2
 old=expect(c.req('api/studies?company='+company+'&id='+study['id']+'&revision=1'),200);assert old['study']['name']!=study['name']
 print('PASS login, CSRF, save/reopen, history and optimistic concurrency',flush=True)
 token=c.token('users.php')
 _,b=c.form('users.php',dict(csrf=token,company=company,name='Leitor',email='viewer@example.test',password='Reader-Test-Password-2026',role='viewer'));assert b'criado' in b,b[-600:]
 viewer=Client();viewer.login('viewer@example.test','Reader-Test-Password-2026')
 expect(viewer.req('api/studies?company='+company),200);expect(viewer.req('api/studies',dict(data,revision=2)),403)
 other=expect(c.req('api/workspaces',dict(action='create',name='Empresa isolada')),200)
 expect(viewer.req('api/studies?company='+other['id']),403)
 expect(c.req('api/studies?company='+other['id']+'&id='+study['id']),404)
 print('PASS reader permissions and cross-company isolation',flush=True)
 s=study['scenarios'][0];q=urllib.parse.urlencode(dict(company=company,study=study['id'],scenario=s['id'],kind='floor',tower=s['building']['towers'][0]['id'],floor=1,revision=0,name='teste.dxf'))
 dxf=b'0\nSECTION\n2\nENTITIES\n0\nENDSEC\n0\nEOF\n'
 cad=expect(c.req('api/cad-files?'+q,raw=dxf),200)
 code,b=c.req('api/cad-files?'+urllib.parse.urlencode(dict(company=company,study=study['id'],id=cad['id'])));assert code==200 and b==dxf
 expect(c.req('api/cad-files?'+q,raw=dxf),409)
 print('PASS DXF persistence and revision conflicts',flush=True)
 o=dict(id=str(uuid.uuid4()),title='Oportunidade teste',city='Xaxim',address='',contact='',email='',phone='',stage='Viabilidade',estimatedValue=100000,probability=25,nextAction='',dueDate='',source='',notes='',studyId=study['id'],lat=None,lon=None)
 saved=expect(c.req('api/opportunities',dict(company=company,opportunity=o,revision=0)),200)
 assert abs(saved['snapshot']['vgv']-fixture['expected']['vgv'])<.001
 rows=expect(c.req('api/opportunities?company='+company),200);assert rows['total']==1
 expect(viewer.req('api/opportunities',dict(company=company,opportunity=o,revision=1)),403)
 print('PASS opportunity linkage and server-side financial snapshot',flush=True)
 profile=dict(name='Teste',profession='Engenharia',registration='',phone='',companyName='Escritório')
 expect(c.req('api/profile',profile),200);assert expect(c.req('api/profile'),200)['profile']==profile
 expect(c.req('api/map-tiles?offset=-1&length=10'),400)
 expect(c.req('api/municipal?city=xaxim&action=tile&url=https://invalid.test'),400)
 expect(c.req('api/render',{}),503)
 outsider=Client();expect(outsider.req('api/studies?company='+company),401)
 old_session=Client();old_session.login('admin@example.test','Test-Only-Password-2026')
 token=c.token('password.php');_,b=c.form('password.php',dict(csrf=token,current='Test-Only-Password-2026',password='New-Test-Password-2026'));assert b'alterada' in b
 expect(old_session.req('api/workspaces'),401)
 print('PASS profile, proxy input validation, unauthenticated access and session invalidation',flush=True)
 print('ALL HTTP integration checks passed (PHP 8.3 / MariaDB 10.11).',flush=True)
finally:
 server.terminate();mysql.terminate();server.wait(timeout=10);mysql.wait(timeout=20);shutil.rmtree(web.parent)
