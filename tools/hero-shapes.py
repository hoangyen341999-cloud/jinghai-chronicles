"""Compress the live 30 Hz vertex trajectories as ordinary relative shape keys."""
import json,sys
from pathlib import Path
import numpy as np

root=Path(__file__).resolve().parents[1]
temp=root/'tmp'/('hero-'+sys.argv[1])
meta=json.loads((temp/'meta.json').read_text())
frames=json.loads((temp/'frames.json').read_text())
sources=[obj for obj in meta['objects'] if obj['moving']]
count=lambda o:o['attributes']['position']['data'][1]
motion=np.memmap(temp/'motion.bin',dtype='<f4',mode='r',shape=(len(frames),sum(map(count,sources))))
offset=0
report={}
for o in sources:
    idx=o['id']
    n=count(o)
    source=motion[:,offset:offset+n]
    offset+=n
    a,b=o['attributes']['position']['data']
    base=np.fromfile(temp/f'{idx}.bin',dtype='<f4',count=b,offset=a)
    # Keep the first animated shape as neutral for direct editing.
    # Restrict the decomposition to the actually moving components.
    delta=np.asarray(source-source[0],dtype='f')
    active=np.flatnonzero(np.abs(delta).max(axis=0)>1e-6)
    data=np.ascontiguousarray(delta[:,active])
    del delta
    gram=np.zeros((len(frames),)*2,dtype='d')
    for start in range(0,len(active),4096):
        block=data[:,start:start+4096].astype('d')
        gram+=block@block.T
    eig,temporal=np.linalg.eigh(gram)
    eig,temporal=eig[::-1],temporal[:,::-1]
    # Spatial tolerance in the source object's own units. Hair is in mm.
    unit=1 if '发丝' in o['name'] else 1000
    rank=int(np.count_nonzero(eig>1e-9*eig[0]))
    keep=min(76,rank)
    for k in range(1,keep+1):
        rms=np.sqrt(np.clip(eig[k:],0,None).sum()/(n/3)/len(frames))*unit
        if rms<0.047:
            keep=k
            break
    weights=np.ascontiguousarray(temporal[:,:keep],dtype='f')
    peak=np.abs(weights).max(axis=0)
    keys=np.zeros((keep,n),dtype='f')
    keys[:,active]=(weights.T@data)*peak[:,None]
    weights/=peak
    maximum=total=0.
    for start in range(0,len(frames),12):
        error=(source[start:start+12]-source[0])-weights[start:start+12]@keys
        squared=np.sum(error.reshape(-1,3)**2,axis=1,dtype='d')
        maximum=max(maximum,float(squared.max()))
        total+=squared.sum()
    d={'name':o['name'],'keys':keep,'max_mm':float(np.sqrt(maximum)*unit),'rms_mm':float(np.sqrt(total/(n/3)/len(frames))*unit)}
    report[str(idx)]=d
    np.savez(temp/f'shapes-{idx}.npz',base=source[0].reshape(-1,3),deltas=keys.reshape(keep,-1,3),weights=weights)
    print(idx,d,flush=True)
(temp/'shapes.json').write_text(json.dumps(report,ensure_ascii=False,indent=2))
