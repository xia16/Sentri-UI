# python3 newfiles.py <old>/project <new>/project <list.json> : what differs between two canvas builds (new, changed, gone), as the list of files to send
import sys,os,hashlib,json
a,b=sys.argv[1:3]; H=lambda p:hashlib.sha256(open(p,'rb').read()).hexdigest()
A,B=set(os.listdir(a)),set(os.listdir(b))
new=sorted(B-A); ch=sorted(f for f in A&B if H(a+'/'+f)!=H(b+'/'+f)); gone=sorted(A-B)
print(len(new),'new',len(ch),'changed',len(gone),'gone',sum(os.path.getsize(b+'/'+f) for f in new+ch)//1024,'KiB'); print('changed',ch[:20]); print('gone',gone[:20])
json.dump([{'as':'project/'+f,'path':b+'/'+f} for f in new+ch],open(sys.argv[3],'w'))
