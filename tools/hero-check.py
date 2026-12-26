"""Reload the compressed file. Check animation against independent scene samples."""
from pathlib import Path
import bpy,sys,json,math,os
import numpy as np
from mathutils import Matrix
root=Path(__file__).resolve().parents[1]
code=sys.argv[1]
tmp=root/'tmp'/('hero-'+code)
load=lambda p:json.loads((tmp/p).read_text())
meta=load('meta.json')
frames=load('frames.json')
name=meta['name']
file=root/'gallery'/f'{name}-可编辑人形-v5.6.0.blend'
if os.environ.get('HERO_PREVIEW')=='1':file=tmp/'candidate.blend'
bpy.ops.wm.open_mainfile(filepath=str(file))
scene=bpy.context.scene
rig=next(o for o in scene.objects if o.type=='ARMATURE')
objs={o['采样编号']:o for o in scene.objects if o.type=='MESH'}
images=[im for im in bpy.data.images if im.source=='FILE' and im.type=='IMAGE']
assert len(images)==len(meta['textures']) and all(im.packed_file for im in images)
assert len(objs)==len(meta['objects'])
assert len(rig.data.bones)==len(meta['joints'])
assert scene.frame_end==len(frames) and scene.render.fps==30
maxweight=0.
for i,o in objs.items():
    m=o.data
    assert len(m.uv_layers)==2 and m.uv_layers.active.name=='UVMap'
    assert len(m.polygons)*3==meta['objects'][i]['index'][1]
    assert len(m.vertices)*3==meta['objects'][i]['attributes']['position']['data'][1]
    assert o.modifiers[0].object==rig and o.parent==rig
    assert len(m.materials)>0 and all(a.use_nodes for a in m.materials)
    uv=np.empty(len(m.loops)*2,dtype='f')
    m.uv_layers['BakeAtlas'].data.foreach_get('uv',uv)
    assert np.min(uv)>=0.0 and np.max(uv)<=1.0
    masks={md.vertex_group for md in o.modifiers if md.type=='DATA_TRANSFER'}
    assert all(vg.name in rig.pose.bones or vg.name in masks for vg in o.vertex_groups)
    bones={vg.index for vg in o.vertex_groups if vg.name in rig.pose.bones}
    maxweight=max(maxweight,max(abs(sum(g.weight for g in v.groups if g.group in bones)-1) for v in m.vertices))
assert maxweight<1.e-5
eye=next(o for o in objs.values() if o['源节点'].startswith('眼神'))
driver_label='跟随形态键 · 合眼'
tints=[m for m in bpy.data.materials if m.use_nodes and any(n.label==driver_label for n in m.node_tree.nodes)]
assert len(tints)==3
blink_max=0.
assert all(driver.is_valid for m in tints for driver in m.node_tree.animation_data.drivers)
moving=[o for o in meta['objects'] if o['moving']]
ncols=sum(o['attributes']['position']['data'][1] for o in moving)
motion=np.memmap(tmp/'motion.bin',dtype='<f4',mode='r',shape=(len(frames),ncols))
metrics={}
errors={}
motion_errors={o['id']:[0.,0.,0] for o in moving}
convert=lambda arr:np.asarray(arr,dtype='d').reshape(4,4).T
C=np.array([[-1,0,0,0],[0,0,1,0],[0,1,0,0],[0,0,0,1]],dtype='d')
count=0
bone_max=0.
def coords(o,graph):
    evaluated=o.evaluated_get(graph)
    co=np.empty(len(evaluated.data.vertices)*3,dtype='f')
    evaluated.data.vertices.foreach_get('co',co)
    return co.reshape(-1,3)
for num,f in enumerate(frames):
    scene.frame_set(num+1)
    graph=bpy.context.evaluated_depsgraph_get()
    values=[next(n for n in m.evaluated_get(graph).node_tree.nodes if n.label==driver_label).outputs[0].default_value for m in tints]
    values.append(eye.evaluated_get(graph).modifiers[-1].mix_factor)
    blink_max=max(blink_max,max(abs(v-f['blink']) for v in values))
    assert blink_max<1e-5,(num+1,values,f['blink'])
    W={None:C}
    for j,flat in zip(meta['joints'],f['bones']):
        n=j['name'];W[n]=W[j['parent']]@convert(flat)
        e=np.linalg.norm(W[n][:3,3]-np.asarray(rig.pose.bones[n].head))
        bone_max=max(bone_max,e)
    for i,visible in enumerate(f['visible']):
        if objs[i].hide_render==visible or objs[i].hide_viewport==visible:raise RuntimeError((num,i,'visibility'))
    start=0
    for o in moving:
        size=o['attributes']['position']['data'][1]
        source=motion[num,start:start+size].reshape(-1,3)
        start+=size
        points=coords(objs[o['id']],graph)
        world=W[o['bone']]@convert(o['local'])
        expected=source@world[:3,:3].T+world[:3,3]
        e2=np.sum((expected-points)**2,axis=1)
        vals=motion_errors[o['id']]
        vals[0]+=len(e2);vals[1]+=float(e2.sum());vals[2]=max(vals[2],float(e2.max()))
    if not f.get('probes'):continue
    bounds=[]
    for i,o in objs.items():
        if o.hide_render:continue
        pos=coords(o,graph)
        assert np.isfinite(pos).all()
        bounds.append([pos.min(axis=0),pos.max(axis=0)])
        for k,x,y,z in f['probes'].get(str(i),[]):
            error=np.linalg.norm(pos[k]-[-x,z,y])
            errors[i]=max(errors.get(i,0.),float(error))
            count+=1
    lo=np.asarray(bounds)[:,0].min(axis=0);hi=np.asarray(bounds)[:,1].max(axis=0)
    metrics[num+1]=dict(visible=sum(f['visible']),triangles=sum(len(o.data.polygons) for o in objs.values() if not o.hide_render),vertices=sum(len(o.data.vertices) for o in objs.values() if not o.hide_render),bounds=np.around([lo,hi],5).tolist())
    print(num+1,'骨骼',bone_max,'静态点及蒙皮误差',max(errors.values()),'尺寸',np.around(hi-lo,4),flush=True)
print('静态点按物件最大误差',errors)
motion_stats={str(i):dict(name=objs[i].name,rms_mm=math.sqrt(v[1]/v[0])*1000,max_mm=math.sqrt(v[2])*1000,count=v[0]) for i,v in motion_errors.items()}
report=dict(name=name,code=code,bytes=file.stat().st_size,meshes=len(objs),bones=len(rig.pose.bones),source_bones=sum(j['source'] for j in meta['joints']),
    visible=metrics,frames=len(frames),materials=len(bpy.data.materials),packed=len(images),atlas=load('atlas.json'),max_weight_error=maxweight,
    blink_drivers=len(tints)+1,blink_max_error=blink_max,
    shape_keys=sum(len(o.data.shape_keys.key_blocks)-1 for o in objs.values() if o.data.shape_keys),
    curves=sum(len(a.fcurves) for a in bpy.data.actions),keys=sum(len(f.keyframe_points) for a in bpy.data.actions for f in a.fcurves),
    all_triangles=sum(len(o.data.polygons) for o in objs.values()),all_vertices=sum(len(o.data.vertices) for o in objs.values()),
    bone_max_mm=bone_max*1000,samples=count,static_max_mm=max(errors.values())*1000,motion=motion_stats)
print(json.dumps({k:v for k,v in report.items() if k!='visible'},ensure_ascii=False,indent=2))
(tmp/'verified.json').write_text(json.dumps(report,ensure_ascii=False,indent=2))
assert bone_max<.00001 and max(errors.values())<.00001
assert max(row['rms_mm'] for row in motion_stats.values())<.75
