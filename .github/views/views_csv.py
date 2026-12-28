# G-FORCE 19013: writes views.csv with the website's views per day (India time).
# It only reads the counters on the three public relays. history.json keeps every day we have seen, so a relay losing its numbers can't lose ours.
import csv,ssl,socket,os,base64,json,time,threading,sys
R={'EMQX':('broker.emqx.io',8084,'/mqtt',None),'HiveMQ':('broker.hivemq.com',8884,'/mqtt',None),'shiftr':('public.cloud.shiftr.io',443,'/',('public','public'))}
def st(s): b=s.encode(); return len(b).to_bytes(2,'big')+b
def vl(n):
    o=b''
    while 1:
        d=n%128;n//=128;o+=bytes([d|128 if n else d])
        if not n:return o
def run(n,h,p,path,au):
    out={};t0=time.time();info={}
    try:
        s=ssl.create_default_context().wrap_socket(socket.create_connection((h,p),8),server_hostname=h)
        s.sendall(f'GET {path} HTTP/1.1\r\nHost: {h}:{p}\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: {base64.b64encode(os.urandom(16)).decode()}\r\nSec-WebSocket-Version: 13\r\nSec-WebSocket-Protocol: mqtt\r\n\r\n'.encode())
        b=b''
        while b'\r\n\r\n' not in b:b+=s.recv(4096)
        info['ws']=b.split(b'\r\n')[0].decode();b=b.split(b'\r\n\r\n',1)[1]
        def send(d):
            m=os.urandom(4);l=len(d);s.sendall(bytes([0x82])+(bytes([128|l]) if l<126 else bytes([254])+l.to_bytes(2,'big'))+m+bytes(c^m[i%4] for i,c in enumerate(d)))
        body=st('MQTT')+bytes([4,2|(0xC0 if au else 0)])+(60).to_bytes(2,'big')+st('gfr'+os.urandom(4).hex())+(st(au[0])+st(au[1]) if au else b'')
        send(b'\x10'+vl(len(body))+body);q=b'\0\1'+st('gforce19013/stats/v1/v/#')+b'\0'
        mq=b'';s.settimeout(1);sub=False
        while time.time()-t0<14:
            try:
                d=s.recv(65536)
                if not d:info['closed']=round(time.time()-t0,1);break
                b+=d
            except TimeoutError:pass
            while len(b)>=2:
                l=b[1]&127;o=2
                if l==126:l=int.from_bytes(b[2:4],'big');o=4
                elif l==127:l=int.from_bytes(b[2:10],'big');o=10
                if len(b)<o+l:break
                if b[0]&15 in(0,1,2):mq+=b[o:o+l]
                b=b[o+l:]
            while len(mq)>=2:
                l=0;k=1;m=1
                while k<len(mq):
                    l+=(mq[k]&127)*m;m*=128;k+=1
                    if not mq[k-1]&128:break
                if len(mq)<k+l:break
                T=mq[0]>>4;P=mq[k:k+l];ret=mq[0]&1;mq=mq[k+l:]
                if T==2:info['connack']=P[1];info['up']=round(time.time()-t0,2);send(b'\x82'+vl(len(q))+q)
                elif T==9:info['suback']=round(time.time()-t0,2)
                elif T==3:
                    i=int.from_bytes(P[:2],'big');t=P[2:2+i].decode();info.setdefault('first',round(time.time()-t0,2));info['last']=round(time.time()-t0,2)
                    try:j=json.loads(P[2+i:]);out[t[23:]]=(j.get('n'),time.strftime('%m-%d %H:%M',time.gmtime(j.get('t',0)/1000+19800)),ret)
                    except Exception:pass
    except Exception as e:info['err']=repr(e)
    res[n]=(info,out)
res={};T=[threading.Thread(target=run,args=(n,*a)) for n,a in R.items()]
[t.start() for t in T];[t.join(20) for t in T]

HERE=os.path.dirname(os.path.abspath(__file__)); HF=os.path.join(HERE,'history.json')
SITES=[('site','Website'),('scorer','Scorer'),('sim','Simulator'),('howto','How To'),('blog','Blog'),('scouter','Scouter')]
BASE={'site':544,'sim':165,'scorer':237,'howto':55,'blog':19,'scouter':65} # counted by 27 December 2026
try: H=json.load(open(HF))
except FileNotFoundError: H={}
up=[n for n,(i,o) in res.items() if o]
for i,o in res.values():
    for k,v in o.items():
        if k.split('/')[0] in BASE and isinstance(v[0],(int,float)): H[k]=max(H.get(k,0),int(v[0]))
if not up: sys.exit('No relay answered, views.csv was not changed.')
json.dump(H,open(HF+'.tmp','w'),indent=0,sort_keys=True); os.replace(HF+'.tmp',HF)
def total(s): return max(H.get(s+'/total',0),BASE[s],sum(v for k,v in H.items() if k.startswith(s+'/d/')),sum(v for k,v in H.items() if k.startswith(s+'/dev/')))
days=sorted({k.split('/d/')[1] for k in H if '/d/' in k}); T=[total(s) for s,_ in SITES]
with open(os.path.join(HERE,'views.csv'),'w',newline='',encoding='utf-8-sig') as f:
    w=csv.writer(f); w.writerow(['Date']+[n for _,n in SITES]+['All pages'])
    for d in days: r=[H.get(f'{s}/d/{d}',0) for s,_ in SITES]; w.writerow([d]+r+[sum(r)])
    w.writerow(['All-time total']+T+[sum(T)]); w.writerow(['Unique visitors']+[H.get(s+'/uniq',0) for s,_ in SITES]+[''])
print('relays:',', '.join(up)); print('all time',sum(T)); print('last days',[(d,sum(H.get(f'{s}/d/{d}',0) for s,_ in SITES)) for d in days[-3:]])
