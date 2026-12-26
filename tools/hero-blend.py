"""Build one portable, fully editable 4.5 LTS scene from hero-capture.mjs."""
import bpy,json,sys,math,os
import numpy as np
from mathutils import Vector, Matrix
from pathlib import Path
root=Path(__file__).resolve().parents[1]
code=sys.argv[1]
tmp=root/'tmp'/('hero-'+code)
load=lambda p:json.loads((tmp/p).read_text())
meta=load('meta.json')
frames=load('frames.json')
title=meta['name']
output=root/'gallery'/f'{title}-可编辑人形-v5.6.0.blend'
if os.environ.get('HERO_PREVIEW')=='1':output=tmp/'candidate.blend'
output.parent.mkdir(parents=True,exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
ctx=bpy.context
scene=ctx.scene
scene.name=title+' · '+meta['role']
scene.frame_start=1
scene.frame_end=len(frames)
scene.render.fps=30
scene.unit_settings.system='METRIC'
ctx.preferences.filepaths.save_version=0
bpy.context.preferences.edit.use_global_undo=False
def collection(name):
    c=bpy.data.collections.new(name)
    scene.collection.children.link(c)
    return c
cols=[collection(x) for x in ('00  骨架与动作','01  面容与眼神','02  发丝与头饰','03  腕掌与指节','04  交领与腰封','05  肩披与衣袖','06  轻纱与披帛','07  重裳与云履','08  翼具与随身物','09  摄影棚')]
def channels(owner,name):
    action=bpy.data.actions.new(title+' · '+name)
    slot=action.slots.new(owner.id_type,owner.name)
    bag=action.layers.new(name).strips.new(type='KEYFRAME').channelbag(slot,ensure=True)
    owner.animation_data_create().action=action
    owner.animation_data.action_slot=slot
    return bag
def curve(bag,path,values,index=0,group=None,hold=False):
    v=np.asarray(values,dtype='f')
    if not np.isfinite(v).all():raise ValueError(path)
    keep=np.r_[True,(np.diff(v)!=0),False][:len(v)] | np.r_[np.diff(v)!=0,True]
    co=np.column_stack((np.arange(1,len(v)+1,dtype='f'),v))[keep]
    f=bag.fcurves.new(path,index=index)
    if group:f.group=bag.groups.get(group) or bag.groups.new(group)
    keys=f.keyframe_points
    keys.add(len(co))
    keys.foreach_set('co',co.ravel())
    interp='CONSTANT' if hold else 'LINEAR'
    for k in keys:k.interpolation=interp
    f.update()
    return f
def mat(v):return Matrix(np.asarray(v).reshape(4,4).T.tolist())
def apply(M,v):
    a=np.array(M,dtype='f')
    return v@a[:3,:3].T+a[:3,3]
C=Matrix(((-1,0,0,0),(0,0,1,0),(0,1,0,0),(0,0,0,1)))
identity=Matrix.Identity(4)
def rot(axis,deg):return Matrix.Rotation(math.radians(deg),4,axis)
def sign(n):return -1 if n.startswith('左') else 1
def axis(n):
    if n in ('身架','脊柱','颈椎'):return identity
    if n.endswith(('肩披','肩胛','锁骨','腕关节')):return rot('Z',-90*sign(n))
    if n.endswith(('踝关节','前掌','枕骨')):return rot('X',-90)
    if n in ('翼帆开合','翼根','左手佩剑') or n.endswith('足跟'):return rot('X',90)
    return rot('X',180)
def length(n):
    for s,l in [('身架',.24),('脊柱',.38),('骨盆',.124),('颈椎',.16),('枕骨',.145),('肩关节',.293),('肘关节',.236),('腕关节',.028),('锁骨',.095),('掌根',.059),('髋关节',.395),('膝关节',.397),('踝关节',.142),('指尖',.006),('肩披',.074),('肩胛',.072),('翼根',.087),('翼帆开合',.196),('耳坠摆动',.082),('左手佩剑',.37)]:
        if n.endswith(s):return l
    if '指' in n:
        child=next((q for q in meta['joints'] if q['parent']==n),None)
        return abs(child['local'][13]) if child else .008
    return .032
def category(n):
    if '指' in n or '掌根' in n:return '手指'
    if '翼' in n or '肩胛' in n or '肩披' in n or n in ['耳坠摆动','右手明珠','左手佩剑']:return '饰物'
    if any(p in n for p in ['髋','膝','踝','前掌','足跟']):return '下肢'
    if n.startswith(('左','右')):return '上肢'
    return '中轴'
arm=bpy.data.armatures.new(title+' · 人形')
rig=bpy.data.objects.new('骨架 · '+title,arm)
cols[0].objects.link(rig)
ctx.view_layer.objects.active=rig
rig.select_set(True)
rig.show_in_front=True
arm.display_type='STICK'
parents={j['name']:j['parent'] for j in meta['joints']}
groups={s:arm.collections.new(s) for s in ['中轴','下肢','上肢','手指','饰物']}
bpy.ops.object.mode_set(mode='EDIT')
# Three.js and Blender are right-handed. Map (x,y,z) to (-x,z,y).
# Rest matrices B have unit scale. All animated nonuniform scale stays on its
# original link. T is the full rest transform before the Blender bone axis.
T={None:C}
for j in meta['joints']:
    n=j['name'];p=j['parent']
    t=mat(j['local']).translation
    if n in ['脊柱','骨盆']:t=Vector((0,.898*meta['body']['legs'],0))
    if n.endswith('髋关节'):t=Vector((sign(n)*.096*meta['body']['hip'],.882*meta['body']['legs'],0))
    q=rot('Z',sign(n)*18) if n.endswith('肩关节') else identity
    # Earring mesh vertices are in millimetres. Its helper uses a metre pivot.
    T[n]=T[p]@Matrix.Translation(t)@q
    if n=='耳坠摆动':T[n]=T[n]@Matrix.Scale(.001,4)
    b=arm.edit_bones.new(n)
    if p:b.parent=arm.edit_bones[p]
    b.head=(0,0,0)
    b.tail=(0,.1,0)
    b.matrix=T[n]@axis(n)
    b.length=length(n)
    b.use_connect=False
    b.use_deform=not n.endswith(('指尖','足跟','前掌','肩胛','锁骨'))
    groups[category(n)].assign(b)
bpy.ops.object.mode_set(mode='OBJECT')
B={None:identity,**{n:b.matrix_local.copy() for n,b in arm.bones.items()}}
S={n:T[n].inverted()@B[n] for n in parents}
S[None]=C.inverted()
bag=channels(rig,'起势 · 奔行 · 攻防 · 御风 · 收势')
for i,j in enumerate(meta['joints']):
    n=j['name'];p=j['parent']
    b=rig.pose.bones[n]
    b.rotation_mode='QUATERNION'
    b.bone.color.palette={'中轴':'THEME04','下肢':'THEME03','上肢':'THEME09','手指':'THEME06','饰物':'THEME02'}[category(n)]
    k=B[n].inverted()@B[p]@S[p].inverted()
    # P_n = C * W_n * S_n. Solve the rest-to-pose basis link by link.
    samples=[]
    old=None
    for frame in frames:
        L=mat(frame['bones'][i])
        if L.to_3x3().determinant()==0:
            L=Matrix.Translation(L.translation)@Matrix.Scale(.00001,4)
        pos,quat,scale=(k@L@S[n]).decompose()
        if old and old.dot(quat)<0:quat.negate()
        old=quat
        samples.append([*pos,*quat,*scale])
    values=np.array(samples,dtype='f')
    for prop,start,end in [('location',0,3),('rotation_quaternion',3,7),('scale',7,10)]:
        v=values[:,start:end]
        setattr(b,prop,v[0])
        if np.max(np.ptp(v,axis=0))>1e-6:
            for a in range(end-start):curve(bag,b.path_from_id(prop),v[:,a],a,n)
print('骨架完成',len(arm.bones),flush=True)
# Build shader graphs separately, after the animation hooks are ready.
exec(compile((root/'tools/hero-materials.py').read_text(),'hero-materials.py','exec'))
def classify(o):
    s,b=o['name'],o['bone']
    if '面骨' in s or '眼神' in s or '耳廓' in s or '颈项' in s:return 1,s
    if b in ['枕骨','耳坠摆动']:return 2,s
    if o.get('skin'):return 3,s
    if '披帛' in s or '重纱' in s:
        side=b[0] if b!='脊柱' else ('左' if not any('披帛' in x.name for x in cols[6].objects) else '右')
        return 6,side+' · '+s.split(' · ')[-1]
    if b=='脊柱':
        return 4,('腰封' if abs(o['local'][13])>.05 else '交领上衣')+' · '+s.split(' · ')[-1]
    if b.endswith(('髋关节','膝关节','踝关节')) or b=='骨盆':return 7,(b[0]+' · ' if b!='骨盆' else '')+s.split(' · ')[-1]
    if b.endswith(('肩披','肘关节','肩关节')):
        role='肩披' if b.endswith('肩披') else ('小袖' if '肘' in b else '上袖')
        return 5,b[0]+role+' · '+s.split(' · ')[-1]
    return 8,s
def attr(o):
    data={}
    for name,a in o['attributes'].items():
        offset,n=a['data']
        data[name]=np.fromfile(tmp/f"{o['id']}.bin",dtype='<f4',offset=offset,count=n).reshape(-1,a['size'])
    return data
def set_points(slot,points):slot.data.foreach_set('co',np.ascontiguousarray(points,dtype='f').ravel())
def add_color(mesh,name,data):
    c=mesh.color_attributes.new(name,'FLOAT_COLOR','POINT')
    c.data.foreach_set('color',np.column_stack((data,np.ones(len(data),dtype='f'))).astype('f').ravel())
def shape(obj,name,coords):
    k=obj.shape_key_add(name=name,from_mix=False)
    set_points(k,coords)
    return k
def construct(o):
    i=o['id']
    part,name=classify(o)
    label=f'{i+1:02d}  {name}'
    b=o['bone']
    a=attr(o)
    off,count=o['index']
    tri=np.fromfile(tmp/f'{i}.bin',dtype='<u4',offset=off,count=count).reshape(-1,3)
    M=T[b]@mat(o['local'])
    if o.get('skin'):
        info=o['skin']
        bind=[T[j]@mat(inv)@mat(info['bind']) for j,inv in zip(info['names'],info['inverse'])]
        if max(np.max(np.abs(np.asarray(x)-np.asarray(bind[0]))) for x in bind)>1.e-5:raise ValueError('手掌逆矩阵不一致')
        M=bind[0]
    if o['moving']:
        shapes=np.load(tmp/f'shapes-{i}.npz')
        a['position']=shapes['base']
    pos=apply(M,a['position'])
    mesh=bpy.data.meshes.new(label)
    obj=bpy.data.objects.new(label,mesh)
    cols[part].objects.link(obj)
    obj['源节点']=o['name'];obj['采样编号']=i
    obj.parent=rig
    # The two parametrised eyelid strips are mirrored across the face, with
    # opposite winding again for lower lids. Align just their face corners
    # with the head before interpolating normals, retaining both UV layouts.
    if 'closure' in a:
        _,part,side=a['region'][tri[:,0]].T
        flip=((part==1)&(side>0))|((part==2)&(side<0))
        tri[flip]=tri[flip][:,[0,2,1]]
    mesh.from_pydata(pos.tolist(),[],tri.tolist(),shade_flat=False)
    mesh.update()
    if len(mesh.polygons)!=len(tri):raise ValueError(label)
    flat=tri.ravel()
    uv=a.get('uv')
    baked=np.fromfile(tmp/f'uv-{i}.bin',dtype='<f4').reshape(-1,2)
    if 'closure' in a:
        loops=baked.reshape(-1,3,2)
        loops[flip]=loops[flip][:,[0,2,1]]
    if len(baked)!=len(flat) or not np.isfinite(baked).all():raise ValueError('UV 图集异常')
    main=uv[flat] if uv is not None and np.ptp(uv,axis=0).max()>1.e-6 else baked
    for key,v in [('UVMap',main),('BakeAtlas',baked)]:
        layer=mesh.uv_layers.new(name=key,do_init=False)
        layer.data.foreach_set('uv',np.ascontiguousarray(v,dtype='f').ravel())
    mesh.uv_layers.active_index=0
    mesh.uv_layers[0].active_render=True
    if 'color' in a:add_color(mesh,'Color',a['color'])
    if 'lockMotion' in a:
        for j,n in enumerate(['发色明度','发梢摆幅']):
            av=mesh.attributes.new(n,'FLOAT','POINT')
            av.data.foreach_set('value',a['lockMotion'][:,j].copy())
        av=mesh.attributes.new('发丝切线','FLOAT_VECTOR','POINT')
        tang=a['axis']@np.asarray(M.to_3x3(),dtype='f').T
        tang/=np.maximum(1.e-8,np.linalg.norm(tang,axis=1,keepdims=True))
        av.data.foreach_set('vector',tang.ravel())
    if 'normal' in a and not o['moving'] and 'closure' not in a:
        ns=a['normal']@np.linalg.inv(np.asarray(M.to_3x3(),dtype='f'))
        ns/=np.maximum(1.e-8,np.linalg.norm(ns,axis=1,keepdims=True))
        mesh.normals_split_custom_set_from_vertices(ns.tolist())
    arrange_materials(obj,o,a,tri,part)
    if o.get('skin'):
        for j,n in enumerate(o['skin']['names']):
            vg=obj.vertex_groups.new(name=n)
            weights=np.sum(np.where(a['skinIndex']==j,a['skinWeight'],0),axis=1)
            for w in np.unique(weights[weights>0]):
                vg.add(np.flatnonzero(weights==w).tolist(),float(w),'REPLACE')
    else:obj.vertex_groups.new(name=b).add(list(range(len(pos))),1.,'REPLACE')
    modifier=obj.modifiers.new('骨架变形','ARMATURE')
    modifier.object=rig
    modifier.use_deform_preserve_volume=False
    visible=[f['visible'][i] for f in frames]
    if not all(visible):
        visbag=channels(obj,'收放 · '+name)
        for prop in ['hide_viewport','hide_render']:curve(visbag,prop,[not x for x in visible],hold=True)
    if '面骨' in name or 'closure' in a:
        shape(obj,'基础',pos)
        if 'closure' in a:
            blink=shape(obj,'合眼',apply(M,a['closure']))
            keybag=channels(mesh.shape_keys,'眼睑开合')
            curve(keybag,blink.path_from_id('value'),[f['blink'] for f in frames])
        for tag,key in [('joy','笑意'),('wonder','惊讶')]:
            points=np.fromfile(tmp/f'{tag}-{i}.bin',dtype='<f4').reshape(-1,3)
            if np.max(np.abs(points-a['position']))>1.e-6:shape(obj,key,apply(M,points))
    if o['moving']:
        shape(obj,'基础',pos)
        keybag=channels(mesh.shape_keys,'随动 · '+name)
        deltas=shapes['deltas']
        weights=shapes['weights']
        for k,delta in enumerate(deltas):
            key=shape(obj,f'随动 {k+1:02d}',apply(M,a['position']+delta))
            key.slider_min=-1.
            curve(keybag,key.path_from_id('value'),weights[:,k])
    return obj
objects=[construct(o) for o in meta['objects']]
connect_eyelids(objects)
print('人物完成',len(objects),flush=True)
exec(compile((root/'tools/hero-studio.py').read_text(),'hero-studio.py','exec'))
scene.frame_set(1)
ctx.view_layer.update()
bpy.ops.wm.save_as_mainfile(filepath=str(output),compress=True)
print(output,flush=True)
