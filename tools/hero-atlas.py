"""A second, shared, non-tiling UV sheet. Retain vertex order and source UVs."""
from pathlib import Path
import json,sys
import numpy as np
root=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root/'tmp'/'hero-deps'))
import xatlas

temp=root/'tmp'/('hero-'+sys.argv[1])
meta=json.loads((temp/'meta.json').read_text())
atlas=xatlas.Atlas()
faces=[]
for o in meta['objects']:
    file=temp/(str(o['id'])+'.bin')
    a,n=o['attributes']['position']['data']
    pos=np.fromfile(file,dtype='<f4',count=n,offset=a).reshape(-1,3)
    if o['moving']:
        pos=np.load(temp/f"shapes-{o['id']}.npz")['base']
    m=np.asarray(o['local'],dtype='f').reshape(4,4).T[:3,:3]
    pos=np.ascontiguousarray(pos@m.T)
    if o['bone']=='耳坠摆动':pos*=.001
    a,n=o['index']
    tri=np.fromfile(file,dtype='<u4',count=n,offset=a).reshape(-1,3)
    atlas.add_mesh(pos,tri)
    faces.append(tri)
c=xatlas.ChartOptions()
c.max_iterations=1
p=xatlas.PackOptions()
p.resolution=4096
p.padding=3
p.rotate_charts=True
p.bilinear=True
print('展开图集',flush=True)
atlas.generate(chart_options=c,pack_options=p)
print('UV',atlas.width,atlas.height,atlas.chart_count,atlas.utilization,flush=True)
if atlas.atlas_count!=1:raise RuntimeError('请调整图集大小')
out=[]
for i,tri in enumerate(faces):
    vm,ix,uv=atlas[i]
    if not np.array_equal(vm[ix],tri):raise RuntimeError('三角面次序变化')
    arr=np.ascontiguousarray(uv[ix],dtype='f')
    area=np.abs(np.cross(arr[:,1]-arr[:,0],arr[:,2]-arr[:,0]))
    out.append((arr,np.flatnonzero(area<1.e-13)))
# Some game surfaces end in poles or zero-area triangles. xatlas ignores those.
# Reserve a very small strip so the bake layer still gives each a unique UV.
invalid=sum(len(k) for _,k in out)
h=np.ceil(invalid/512)/512
ofs=0
for idx,(arr,bad) in enumerate(out):
    arr[:,:,1]*=1-h
    tiles=np.arange(ofs,ofs+len(bad))
    origin=np.stack([tiles%512,tiles//512],axis=1)/512
    arr[bad]=origin[:,None,:]+[0,1-h]+np.asarray([[.16,.16],[.84,.16],[.16,.84]])/512
    ofs+=len(bad)
    arr.tofile(temp/f'uv-{idx}.bin')
report=dict(width=atlas.width,height=atlas.height,charts=atlas.chart_count,usage=float(atlas.utilization)*(1-h),pole_faces=invalid)
print(report)
(temp/'atlas.json').write_text(json.dumps(report,indent=2))
