"""Generate the bronze sentinel. Run from lingxiao with tmp/blender/bin/python tools/mech-forge.py.
Blender source has named rigid parts, editable armature with one weight per part, and two UV sets.
The GLB keeps moving pivots as a rigid hierarchy and batches geometry per pivot. No texture fetches.
"""
from pathlib import Path
from math import sin,cos,pi,sqrt,atan2
import json,struct,bpy,bmesh
from mathutils import Vector,Matrix
base=Path(__file__).resolve().parents[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
ctx=bpy.context
scene=ctx.scene
scene.name='偃师擂台 · 负山'
scene.unit_settings.system='METRIC'
scene.render.fps=30
scene.frame_end=72
scene.world=bpy.data.worlds.new('藏青')
scene.world.color=(.07,.11,.15)
bpy.context.preferences.filepaths.save_version=0
TAU=2*pi
def blender(p):return Vector((p[0],-p[2],p[1]))
def game(p):return (p[0],p[2],-p[1])
rigdata=bpy.data.armatures.new('负山 · 枢轴')
rig=bpy.data.objects.new('负山 · 机身控制',rigdata)
scene.collection.objects.link(rig);ctx.view_layer.objects.active=rig
rig.show_in_front=False
rigdata.display_type='STICK'
ctx.view_layer.objects.active=rig
bpy.ops.object.mode_set(mode='EDIT')
pivots={};groups={}
def pivot(key,point,parent,end):
 b=rigdata.edit_bones.new(key);b.head=blender(point);b.tail=blender(end)
 if parent:b.parent=rigdata.edit_bones[parent]
 pivots[key]=(point,parent)
 group=groups[key]=bpy.data.collections.new(key)
 (groups[parent] if parent else scene.collection).children.link(group)
pivot('Base',(0,.915,0),None,(0,1,0))
pivot('Spine',(0,1.013,0),'Base',(0,1.504,0))
pivot('Mask',(0,1.487,-.02),'Spine',(0,1.786,-.02))
pivot('Rotor',(0,1.316,-.164),'Spine',(0,1.316,-.237))
pivot('Crest',(0,1.813,.026),'Mask',(0,1.882,.134))
for d,s in [(-1,'L'),(1,'R')]:
 pivot('Arm'+s,(.278*d,1.406,0),'Spine',(.278*d,1.086,0))
 pivot('Elbow'+s,(.278*d,1.086,0),'Arm'+s,(.278*d,.781,0))
 pivot('Fist'+s,(.278*d,.781,0),'Elbow'+s,(.278*d,.617,0))
 pivot('Thigh'+s,(.135*d,.916,0),'Base',(.135*d,.506,0))
 pivot('Knee'+s,(.135*d,.506,0),'Thigh'+s,(.135*d,.114,0))
 pivot('Boot'+s,(.135*d,.114,0),'Knee'+s,(.135*d,.114,-.198))
 pivot('Tassel'+s,(.159*d,1.603,.033),'Mask',(.159*d,1.415,.033))
bpy.ops.object.mode_set(mode='OBJECT')
spec={
 '黑钢':('344052',.8,.32),'乌木':('4b2630',.13,.51),'榆木':('b96535',.09,.48),
 '铜':('b05e38',.72,.36),'鎏金':('f6bc62',.69,.29),'缃牙':('ffdeb0',.36,.37),
 '苍漆':('1d6a6d',.46,.26),'青铜':('3e8477',.7,.3),'暗铆':('171728',.64,.36),
 '朱漆':('b82823',.18,.34),'绯丝':('e04827',.15,.44),'炉心':('57fff0',.12,.17),'炽金':('ffbc46',.15,.3)}
mats={}
def linear(c):return (c/12.92 if c<=.04045 else ((c+.055)/1.055)**2.4)
for k,(hexcode,metal,rough) in spec.items():
 color=tuple(linear(c/255) for c in bytes.fromhex(hexcode))+(1,)
 m=mats[k]=bpy.data.materials.new(k);m.diffuse_color=color;m.use_nodes=True
 nt=m.node_tree;bs=nt.nodes.get("Principled BSDF");inp=bs.inputs
 inp['Base Color'].default_value=color;inp['Metallic'].default_value=metal;inp['Roughness'].default_value=rough
 if k in ('炉心','炽金'):
  inp['Emission Color'].default_value=color;inp['Emission Strength'].default_value=2.25
 else:
  tex=nt.nodes.new('ShaderNodeTexNoise');tex.location=(-620,-160);tex.inputs['Scale'].default_value=32
  bump=nt.nodes.new('ShaderNodeBump');bump.location=(-310,-240)
  bump.inputs['Strength'].default_value=.14;bump.inputs['Distance'].default_value=.001
  nt.links.new(tex.outputs['Fac'],bump.inputs['Height']);nt.links.new(bump.outputs['Normal'],inp['Normal'])
  if k in ('榆木','乌木'):
   mapping=nt.nodes.new('ShaderNodeMapping');mapping.location=(-930,-160);mapping.inputs['Scale'].default_value=(2.5,2.5,.24)
   co=nt.nodes.new('ShaderNodeTexCoord');co.location=(-1180,-160)
   nt.links.new(co.outputs['Generated'],mapping.inputs['Vector']);nt.links.new(mapping.outputs['Vector'],tex.inputs['Vector'])
   ramp=nt.nodes.new('ShaderNodeValToRGB');ramp.location=(-320,100)
   ramp.color_ramp.elements[0].color=tuple(c*.42 for c in color[:3])+(1,)
   ramp.color_ramp.elements[1].color=tuple(c*1.46 for c in color[:3])+(1,)
   nt.links.new(tex.outputs['Fac'],ramp.inputs['Fac']);nt.links.new(ramp.outputs['Color'],inp['Base Color'])
parts=[]
def shape(name,verts,faces,mat,smooth=False):
 geo=bpy.data.meshes.new(name)
 origin=blender(pivots[joint][0])
 geo.from_pydata([blender(p)-origin for p in verts],[],faces)
 bm=bmesh.new();bm.from_mesh(geo);bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:]);bm.to_mesh(geo);bm.free()
 geo.update()
 for p in geo.polygons:p.use_smooth=smooth and len(p.vertices)<5
 obj=bpy.data.objects.new(name,geo);groups[joint].objects.link(obj);obj.location=origin;geo.materials.append(mats[mat])
 obj.parent=rig;obj['pivot']=joint
 group=obj.vertex_groups.new(name=joint);group.add(list(range(len(geo.vertices))),1,'REPLACE')
 a=obj.modifiers.new('刚性骨骼','ARMATURE');a.object=rig
 parts.append((joint,obj,mat))
def shell(name,center,rows,mat,n=16,axis='y',twist=0,smooth=True):
 # rows: longitudinal position, radii in two axes, optional transverse shifts
 verts=[];faces=[]
 for j,row in enumerate(rows):
  t,rx,rz,*shift=row
  for i in range(n):
   a=TAU*i/n+twist
   u=rx*cos(a)+(shift[0] if shift else 0);v=rz*sin(a)+(shift[1] if shift else 0)
   p=(u,t,v) if axis=='y' else (t,u,v) if axis=='x' else (u,v,t)
   verts.append(tuple(c+x for c,x in zip(center,p)))
   if j:
    f=(j-1)*n+i;g=(j-1)*n+(i+1)%n;faces.append([f,g,g+n,f+n])
 faces.append(list(range(n)));faces.append(list(range(len(verts)-1,len(verts)-n-1,-1)))
 shape(name,verts,faces,mat,smooth)
def disc(name,center,r,h,mat,axis='y',n=16):
 c=min(r*.13,h*.17)
 shell(name,center,[(-h/2,r-c,r-c),(-h/2+c,r,r),(h/2-c,r,r),(h/2,r-c,r-c)],mat,n,axis)
def ball(name,center,r,mat,n=14,m=8):
 x,y,z=r if type(r)==tuple else (r,r,r)
 shell(name,center,[(y*sin(a),x*cos(a),z*cos(a)) for a in [pi*(j/m-.5)*.975 for j in range(m+1)]],mat,n)
def bar(name,a,b,r,s,mat,n=8):
 A,B=Vector(a),Vector(b);W=(B-A).normalized()
 U=W.cross(Vector((0,0,1)) if abs(W.z)<.99 else Vector((1,0,0))).normalized();V=W.cross(U)
 verts=[pt+rad*(U*cos(TAU*i/n)+V*sin(TAU*i/n)) for pt,rad in [(A,r),(B,s)] for i in range(n)]
 shape(name,verts,[list(range(n)),list(range(n,n*2))]+[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)],mat,True)
def plate(name,c,profile,depth,mat,axis='z',bevel=.1):
 verts=[];faces=[];n=len(profile)
 cy=sum(y for x,y in profile)/n;cx=sum(x for x,y in profile)/n
 for j,(z,k) in enumerate([(-.5,1-bevel),(-.34,1),(.34,1),(.5,1-bevel)]):
  for i,(x,y) in enumerate(profile):
   u,v=cx+(x-cx)*k,cy+(y-cy)*k
   p=(u,v,z*depth) if axis=='z' else (z*depth,v,u)
   verts.append(tuple(x+y for x,y in zip(c,p)))
   if j:
    a=(j-1)*n+i;b=(j-1)*n+(i+1)%n;faces.append((a,b,b+n,a+n))
 faces.extend([list(range(n)),list(range(n*3,n*4))]);shape(name,verts,faces,mat)
def ridge(name,points,r,mat,n=7):
 for a,b in zip(points,points[1:]):bar(name,a,b,r,r,mat,n)
def gear(name,c,r,thick,teeth,mat):
 p=[]
 for i in range(teeth):
  for k,rad in [(0,.8),(.22,1),(.63,1),(.81,.8)]:
   a=(i+k)*TAU/teeth;p.append((cos(a)*rad*r,sin(a)*rad*r))
 plate(name,c,p,thick,mat,'z',.035)
def stud(c,r=.009,mat='鎏金'):ball('铆钉',c,r,mat,7,4)
joint='Base'
shell('腰枋',(0,0,0),[(.829,.158,.107),(.851,.201,.123),(.954,.209,.135),(.988,.175,.107)],'乌木')
shell('缉金束腰',(0,0,0),[(.899,.207,.14),(.931,.216,.149),(.982,.196,.137)],'朱漆')
for y in [.905,.97]:shell('腰箍',(0,0,0),[(y,.211,.145),(y+.012,.21,.144)],'鎏金')
for z,r,m in [(-.145,.066,'鎏金'),(-.154,.053,'青铜'),(-.163,.036,'暗铆'),(-.172,.027,'炉心')]:disc('含章扣',(0,.938,z),r,.018,m,'z',8)
for d in [-1,1]:
 for j in range(3):
  plate('腰甲鱼鳞',(.122*d,.903-j*.049,-.121-j*.007),[(-.064,.016),(.064,.016),(.073,-.038),(0,-.063),(-.073,-.038)],.035,'苍漆' if j%2==0 else '青铜')
  ridge('腰甲包边',[(.122*d-.067,.866-j*.049,-.14-j*.007),(.122*d,.844-j*.049,-.14-j*.007),(.122*d+.067,.866-j*.049,-.14-j*.007)],.005,'鎏金')
joint='Spine'
disc('中柱',(0,1.214,0),.094,.435,'黑钢')
for i in range(4):
 h=1.005+.045*i
 shell('腹节',(0,h,0),[(0,.138+i*.006,.106),(.029,.158+i*.006,.119),(.043,.162+i*.006,.122)],'铜' if i%2 else '榆木')
 shell('腹节铜箍',(0,h,0),[(.028,.159+i*.006,.122),(.039,.164+i*.006,.125)],'鎏金')
shell('整木胸腔',(0,0,0),[(1.123,.159,.108),(1.182,.198,.125),(1.308,.251,.164),(1.411,.261,.148),(1.472,.144,.096)],'榆木',20)
shell('背铠',(0,0,.073),[(1.138,.153,.064),(1.257,.249,.11),(1.421,.255,.11),(1.471,.14,.075)],'苍漆')
for d in [-1,1]:
 for off,mat in [(0,'鎏金'),(.007,'苍漆')]:
  plate('云肩护心',(.014*d,1.316,-.132-off),[(x*d*(.96 if off else 1),y*(.9 if off else 1)) for x,y in [(.01,.088),(.146,.144),(.229,.102),(.195,.018),(.17,-.06),(.066,-.125),(.02,-.08)]],.045,mat)
 for j in range(3):
  ridge('回云纹',[(.117*d,1.344-j*.033,-.166),(.185*d,1.385-j*.037,-.165),(.211*d,1.399-j*.036,-.154)],.005,'鎏金')
 for x,y in [(.164,1.424),(.195,1.402),(.171,1.276)]:stud((d*x,y,-.164))
 bar('腹撑',(.081*d,1.005,.062),(.176*d,1.26,.076),.021,.02,'黑钢')
 bar('背簧',(.134*d,1.169,.132),(.2*d,1.419,.119),.017,.022,'铜')
disc('背轮',(0,1.31,.187),.118,.038,'鎏金','z')
gear('背面飞轮',(0,1.31,.207),.107,.025,10,'黑钢')
disc('后栓',(0,1.31,.23),.055,.026,'铜','z',8)
for y,r,h,m in [(1.464,.141,.044,'朱漆'),(1.493,.103,.027,'鎏金'),(1.52,.081,.078,'黑钢')]:disc('领节',(0,y,0),r,h,m)
disc('轮座',(0,1.316,-.166),.126,.038,'暗铆','z',24)
joint='Rotor'
gear('十二齿飞轮',(0,1.316,-.19),.12,.022,12,'鎏金')
for z,r,m in [(-.201,.082,'铜'),(-.212,.074,'黑钢'),(-.217,.063,'炉心'),(-.225,.046,'青铜'),(-.233,.034,'炽金')]:disc('灵枢',(0,1.316,z),r,.015,m,'z',16)
for i in range(6):stud((cos(i*pi/3)*.082,1.316+sin(i*pi/3)*.082,-.211),.006,'炽金')
joint='Mask'
ball('漆木颅',(0,1.646,.004),(.141,.147,.135),'乌木',18)
shell('狮盔',(0,0,.011),[(1.627,.143,.126),(1.69,.169,.145),(1.735,.153,.143),(1.799,.094,.092),(1.823,.035,.036)],'苍漆',18)
shell('金盔檐',(0,0,.005),[(1.674,.163,.151),(1.69,.176,.163),(1.702,.162,.148)],'鎏金',20)
plate('傩面',(0,1.62,-.114),[(-.119,.071),(0,.092),(.119,.071),(.124,-.008),(.064,-.092),(0,-.111),(-.064,-.092),(-.124,-.008)],.076,'铜')
plate('下颌',(0,1.548,-.122),[(-.076,.026),(.076,.026),(.05,-.034),(0,-.051),(-.05,-.034)],.078,'黑钢')
for i in range(5):bar('口栅',((i-2)*.019,1.523+abs(i-2)*.005,-.164),((i-2)*.022,1.562,-.163),.004,.004,'鎏金')
plate('鼻梁',(0,1.62,-.157),[(0,.063),(.025,-.026),(0,-.043),(-.025,-.026)],.065,'鎏金')
for d in [-1,1]:
 for x,r,m in [(.134,.064,'鎏金'),(.149,.051,'暗铆'),(.16,.036,'青铜'),(.168,.019,'炽金')]:disc('耳轴',(x*d,1.633,.012),r,.021,m,'x',12)
 for z,scale,m in [(-.157,1,'暗铆'),(-.169,.71,'炉心')]:
  plate('青瞳',(.063*d,1.633,z),[(x*d*scale,y*scale) for x,y in [(-.049,.002),(.049,.027),(.04,-.005),(-.014,-.016)]],.019,m)
 plate('剑眉',(.065*d,1.67,-.161),[(d*x,y) for x,y in [(-.06,.013),(.018,.043),(.103,.06),(.074,.025),(-.038,-.019)]],.025,'鎏金')
 plate('护颊',(.098*d,1.592,-.134),[(d*x,y) for x,y in [(-.06,-.026),(.02,.028),(.05,.024),(.028,-.017),(-.02,-.043)]],.049,'苍漆')
 bar('獠牙',(.084*d,1.595,-.157),(.062*d,1.539,-.177),.016,.003,'缃牙')
 ridge('盔脊',[(.043*d,1.802,.042),(.079*d,1.763,-.054),(.113*d,1.696,-.112)],.009,'鎏金')
 bar('翘翎',(.109*d,1.689,.007),(.198*d,1.778,.043),.031,.024,'铜')
 bar('翘翎尖',(.195*d,1.776,.043),(.227*d,1.888,.081),.026,.002,'鎏金')
 for j in range(3):
  plate('护耳鳞',(.117*d,1.619-j*.048,.076),[(-.047,.017),(.044,.025),(.066,-.023),(.019,-.039),(-.036,-.021)],.046,'青铜','x')
plate('额心',(0,1.731,-.141),[(0,.077),(.048,.004),(0,-.066),(-.048,.004)],.03,'鎏金')
plate('朱砂印',(0,1.731,-.161),[(0,.046),(.024,.002),(0,-.046),(-.024,.002)],.015,'朱漆')
disc('盔顶',(0,1.811,.026),.058,.046,'鎏金')
joint='Crest'
for i in range(7):
 x=(i-3)*.008
 p=[(x,1.825,.026),(x*1.7,1.908,.056),(x*1.96,1.938,.139),(x*2.27,1.862,.251),(x*2.36,1.726+abs(x)*2,.29)]
 for j,(a,b) in enumerate(zip(p,p[1:])):bar('朱缨',a,b,.014+.006*(j==1),.002 if j==3 else .024,'朱漆' if i%2 else '绯丝')
for d,s in [(-1,'L'),(1,'R')]:
 joint='Tassel'+s
 bar('流苏结',(.167*d,1.6,.013),(.18*d,1.548,.007),.007,.014,'鎏金')
 bar('流苏',(.18*d,1.548,.007),(.176*d,1.435,.013),.009,.019,'绯丝')
 x=.278*d
 def bearing(y,r=.081):
  ball('轴承',(x,y,0),r,'黑钢')
  for i,(q,m) in enumerate([(.81,'铜'),(.61,'暗铆'),(.42,'鎏金'),(.22,'青铜')]):
   disc('轴封',(x+r*d*(.76+.099*i),y,0),r*q,.026-i*.003,m,'x',12)
 joint='Arm'+s
 bearing(1.406,.097)
 disc('上臂木胎',(x,1.246,0),.065,.251,'榆木')
 for h,m in [(1.315,'铜'),(1.244,'朱漆'),(1.16,'鎏金')]:disc('上臂铜箍',(x,h,0),.07,.029,m)
 shell('肩吞',(x+.029*d,0,0),[(1.304,.105,.112),(1.358,.126,.144),(1.449,.116,.134),(1.502,.084,.094),(1.526,.038,.044)],'苍漆',14)
 for j in range(2):
  shell('吞肩鳞',(x+.032*d,1.318-j*.053,0),[(-.006,.138,.146),(.039,.118,.124),(.059,.114,.121)],'铜' if j else '青铜')
  shell('包边',(x+.032*d,1.318-j*.053,0),[(-.014,.139,.148),(.001,.14,.148)],'鎏金')
 plate('将星',(x+.146*d,1.422,0),[(0,.064),(.057,0),(0,-.073),(-.057,0)],.031,'鎏金','x')
 disc('肩灯',(x+.164*d,1.422,0),.029,.019,'炉心','x',8)
 for j in range(5):
  a=j*.61+.36;stud((x+d*(.031+.12*sin(a)),1.342,.134*cos(a)),.01)
 joint='Elbow'+s
 bearing(1.086,.073)
 shell('木臂笼',(x,0,0),[(.79,.057,.059),(.819,.08,.079),(.965,.099,.096),(1.026,.065,.071)],'榆木')
 for h,r,m in [(.797,.076,'鎏金'),(.829,.087,'苍漆'),(.98,.101,'铜'),(1.005,.089,'鎏金')]:
  disc('腕箍',(x,h,0),r,.026,m)
 for j in range(6):
  a=j*pi/3;bar('臂笼金筋',(x+.078*sin(a),.829,.078*cos(a)),(x+.098*sin(a),.974,.096*cos(a)),.005,.007,'鎏金')
 plate('腕甲',(x+d*.083,.901,0),[(-.062,.068),(.062,.068),(.052,-.039),(0,-.077),(-.052,-.039)],.036,'苍漆','x')
 stud((x+d*.106,.912,0),.015,'炽金')
 joint='Fist'+s
 ball('掌轴',(x,.777,0),.059,'黑钢')
 plate('拳套',(x,.706,0),[(-.073,.042),(-.058,.068),(.058,.068),(.076,.038),(.065,-.059),(-.071,-.057)],.129,'乌木')
 for j in range(4):
  u=x+(j-1.5)*.034
  bar('指骨',(u,.694,-.045),(u,.651,-.051),.021,.022,'鎏金')
  bar('指节',(u,.65,-.05),(u,.648,.027),.021,.018,'铜')
  bar('指尖',(u,.65,.026),(u,.686,.038),.017,.017,'鎏金')
 bar('拇指',(x-.066*d,.739,.012),(x-.085*d,.68,.05),.027,.022,'铜')
 bar('拇指尖',(x-.085*d,.68,.05),(x-.025*d,.663,.063),.023,.022,'鎏金')
 x=.135*d
 joint='Thigh'+s
 bearing(.916,.085)
 disc('股轴',(x,.717,0),.067,.35,'黑钢')
 shell('大腿木胎',(x,0,0),[(.578,.073,.074),(.63,.078,.082),(.811,.098,.097),(.849,.083,.085)],'榆木')
 for h,r,m in [(.608,.083,'铜'),(.686,.09,'朱漆'),(.803,.103,'鎏金')]:disc('股箍',(x,h,0),r,.028,m)
 bar('液杆',(x+d*.075,.573,.041),(x+d*.094,.823,.041),.015,.016,'鎏金')
 joint='Knee'+s
 bearing(.506,.086)
 disc('胫骨轴',(x,.315,0),.054,.327,'黑钢')
 shell('胫骨木胎',(x,0,0),[(.166,.068,.066),(.227,.071,.074),(.372,.092,.087),(.454,.075,.082)],'榆木')
 plate('胫甲',(x,.322,-.073),[(-.068,.128),(.068,.128),(.05,-.098),(0,-.141),(-.05,-.098)],.042,'苍漆')
 for j in [-1,1]:
  ridge('胫甲金边',[(x+j*.065,.45,-.091),(x+j*.045,.23,-.091),(x,.189,-.091)],.006,'鎏金')
  bar('跟腱',(x+j*.037,.15,.052),(x+j*.045,.446,.056),.011,.013,'铜')
 for h,r,m in [(.164,.071,'鎏金'),(.205,.079,'铜'),(.425,.091,'青铜')]:disc('胫箍',(x,h,0),r,.028,m)
 plate('蔽膝',(x,.505,-.081),[(0,.079),(.077,.026),(.055,-.041),(0,-.088),(-.055,-.041),(-.077,.026)],.047,'铜')
 disc('护膝灯',(x,.51,-.11),.029,.025,'炽金','z',8)
 joint='Boot'+s
 bearing(.114,.065)
 plate('屐底',(x,.048,-.041),[(-.162,-.016),(-.124,-.046),(.107,-.046),(.132,-.007),(.111,.026),(-.133,.029)],.154,'黑钢','x')
 plate('铜靴',(x,.079,-.035),[(-.176,.032),(-.14,.012),(-.068,.011),(-.017,.056),(.094,.048),(.125,-.016),(-.131,-.032)],.166,'铜','x')
 for j in range(3):
  plate('靴甲',(x,.097+j*.013,-.143+j*.044),[(-.026,-.002),(0,.019),(.025,.015),(.021,-.014),(-.021,-.012)],.179,'鎏金' if j==0 else '青铜','x')
# UV0 uses box projection at a consistent grain direction. UV1 is a second,
# non-repeating atlas of independently padded face charts over the whole suit.
grid=int(sqrt(sum(len(o.data.polygons) for j,o,m in parts)))+1
tile=0
for j,o,m in parts:
 geo=o.data;geo.uv_layers.new(name='Grain');geo.uv_layers.new(name='BakeAtlas')
 a,b=geo.uv_layers
 lo=[min(v.co[d] for v in geo.vertices) for d in range(3)]
 size=[max(v.co[d] for v in geo.vertices)-lo[d] for d in range(3)]
 for face in geo.polygons:
  drop=max(range(3),key=lambda n:abs(face.normal[n]))
  axes=[n for n in range(3) if n!=drop]
  coords=[[geo.vertices[geo.loops[k].vertex_index].co[d] for d in axes] for k in face.loop_indices]
  x,y=zip(*coords);sc=.846/max(max(x)-min(x),max(y)-min(y),.000001)
  for k,(u,v) in zip(face.loop_indices,coords):
   a.data[k].uv=tuple((r-lo[d])/max(size[d],.000001) for r,d in zip((u,v),axes))
   b.data[k].uv=((tile%grid+.077+(u-min(x))*sc)/grid,(tile//grid+.077+(v-min(y))*sc)/grid)
  tile+=1
 geo.uv_layers.active_index=0
# Sample pose, from guard to a straight punch and back. It is optional in the
# source. Runtime angles are solved in JS from the state of each combatant.
for frame in [1,16,30,38,50,72]:
 punch=frame==38;guard=frame in (16,30,38,50)
 for k,b in rig.pose.bones.items():
  angle=0
  if guard:
   if k.startswith('Arm'):angle=1.45 if punch and k=='ArmR' else .42
   if k.startswith('Elbow'):angle=.09 if punch and k=='ElbowR' else 1.8
   if k.startswith('Thigh'):angle=.36 if k=='ThighL' else .19
   if k.startswith('Knee'):angle=-.52
   if k.startswith('Boot'):angle=.16 if k=='BootL' else .33
   if k=='Spine':angle=-.17 if punch else -.05
   if k=='Mask':angle=.1
  ax=b.bone.matrix_local.to_3x3().inverted()@Vector((1,0,0))
  b.rotation_quaternion=Matrix.Rotation(angle,3,ax).to_quaternion()
  b.keyframe_insert('rotation_quaternion',frame=frame)
scene.frame_set(1)
rig.select_set(True)
ctx.view_layer.objects.active=rig
for area in ctx.screen.areas if ctx.screen else []:
 if area.type=='VIEW_3D':
  q=area.spaces.active;q.region_3d.view_distance=3.35
  q.region_3d.view_location=(0,0,.98)
  q.region_3d.view_rotation=(Vector((0,0,1))-Vector((2,5,2))).to_track_quat('-Z','Y')
  q.overlay.show_overlays=False;q.shading.color_type='MATERIAL'
scene['说明']='负山。第 1 帧为直立原姿，第 16 帧抱架，第 38 帧出拳。各零件以刚性权重附着在对应的枢轴上。可直接选择零件编辑或选中机身控制切换姿势模式。'
bpy.ops.wm.save_as_mainfile(filepath=str(base/'gallery/偃师擂台-负山.blend'),compress=True)
# glTF 2.0, keyed pivots, physically grouped primitives, duplicated only at
# discontinuities (flat normals, independent face charts). All positions are
# exported from the same Blender geometry in local metres in the rest pose.
blob=bytearray()
doc=dict(asset=dict(version='2.0',generator='负山 · Blender 4.5 / mech-forge'),scene=0,scenes=[dict(nodes=[0])],nodes=[],meshes=[],bufferViews=[],accessors=[],materials=[dict(name='Inlay',pbrMetallicRoughness=dict(metallicFactor=.31,roughnessFactor=.38))])
def attribute(rows,fmt,ctype,dims,norm=False,bounds=False):
 offset=len(blob)
 for row in rows:blob.extend(struct.pack('<'+fmt,*row))
 view=dict(buffer=0,byteOffset=offset,byteLength=len(blob)-offset)
 if dims=='VEC3' and ctype==5120:view['byteStride']=4
 while len(blob)%4:blob.append(0)
 item=dict(bufferView=len(doc['bufferViews']),componentType=ctype,count=len(rows),type=dims)
 if norm:item['normalized']=True
 if bounds:item.update(min=[min(seq) for seq in zip(*rows)],max=[max(seq) for seq in zip(*rows)])
 doc['bufferViews'].append(view);doc['accessors'].append(item)
 return len(doc['accessors'])-1
def encode(v):return max(0,min(65535,round(v*65535)))
count=0
for key,(loc,parent) in pivots.items():
 basepoint=pivots[parent][0] if parent else (0,0,0)
 children=[i for i,(_,p) in enumerate(pivots.values()) if p==key]
 node=dict(name=key,translation=[a-b for a,b in zip(loc,basepoint)],mesh=len(doc['meshes']))
 if children:node['children']=children
 doc['nodes'].append(node)
 pos=[];nor=[];uv=[];uv1=[];color=[];surface=[];indices=[]
 for j,obj,m in parts:
  if key!=j:continue
  geo=obj.data
  geo.calc_loop_triangles()
  off=len(pos);a,b=geo.uv_layers
  _,metal,rough=spec[m]
  # Bake sRGB bytes for dark walnut, decoded to linear by the runtime material.
  col=tuple(bytes.fromhex(spec[m][0]))+(255,)
  flags=(round(metal*255),round(rough*255),255 if m in ('炉心','炽金') else 0,255 if m in ('榆木','乌木') else 112 if m in ('苍漆','青铜') else 0)
  for i,l in enumerate(geo.loops):
   pos.append(game(geo.vertices[l.vertex_index].co))
   normal=game(geo.corner_normals[i].vector)
   nor.append(tuple(round(x*127) for x in normal)+(0,))
   uv.append(tuple(encode(x) for x in a.data[i].uv))
   uv1.append(tuple(encode(x) for x in b.data[i].uv))
   color.append(col);surface.append(flags)
  for tr in geo.loop_triangles:indices.extend((off+i,) for i in tr.loops)
 assert len(pos)<65536 and len(pos)
 # Standard linear glTF colours ensure the asset also displays in other viewers.
 attrs=dict(POSITION=attribute(pos,'fff',5126,'VEC3',bounds=True),NORMAL=attribute(nor,'bbbb',5120,'VEC3',True),
  TEXCOORD_0=attribute(uv,'HH',5123,'VEC2',True),TEXCOORD_1=attribute(uv1,'HH',5123,'VEC2',True),
  COLOR_0=attribute([tuple(round(linear(v/255)*255) for v in col) for col in color],'BBBB',5121,'VEC4',True),
  _SURFACE=attribute(surface,'BBBB',5121,'VEC4',True))
 prim=dict(attributes=attrs,indices=attribute(indices,'H',5123,'SCALAR'),material=0)
 doc['meshes'].append(dict(name=key+'Parts',primitives=[prim]))
 count+=len(indices)//3
doc['buffers']=[dict(byteLength=len(blob))]
data=json.dumps(doc,ensure_ascii=False,separators=(',',':')).encode()
data+=b' '*((-len(data))%4)
glb=struct.pack('<III',0x46546c67,2,28+len(data)+len(blob))+struct.pack('<II',len(data),0x4e4f534a)+data+struct.pack('<II',len(blob),0x004e4942)+blob
(base/'art/mech-fushan.glb').write_bytes(glb)
print(json.dumps(dict(pivots=len(pivots),parts=len(parts),triangles=count,charts=tile,glb=len(glb))))
