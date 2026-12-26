"""Studio lighting, framing, timeline, and editable notes."""
def aim(o,point):o.rotation_euler=(Vector(point)-o.location).to_track_quat('-Z','Y').to_euler()
def cam(name,location,target,mm):
    data=bpy.data.cameras.new(name)
    data.lens=mm;data.clip_start=.02;data.clip_end=80
    data.passepartout_alpha=1.
    obj=bpy.data.objects.new(name,data)
    cols[9].objects.link(obj)
    obj.location=location
    aim(obj,target)
    return obj
def light(name,loc,watts,size,color):
    data=bpy.data.lights.new(name,'AREA')
    data.shape='DISK';data.size=size;data.energy=watts;data.color=color
    obj=bpy.data.objects.new(name,data)
    cols[9].objects.link(obj)
    obj.location=loc;aim(obj,(0,0,1.13))
    return obj
head=meta['body']['headY']
scene.camera=cam('01 · 全身',(0,-4.68,1.06),(0,0,.906),79)
# Keep the whole wing span inside the portrait frame during the flight section.
lens=scene.camera.data
shot=channels(lens,'全身与展翼取景')
def smooth(t):
    t=min(1.,max(0.,t))
    return t*t*(3.-2.*t)
curve(shot,'lens',[79-48*smooth((f-266)/27)*smooth((412-f)/19) for f in range(1,len(frames)+1)])
cam('02 · 面容',(0,-1.025,head+.025),(0,-.04,head+.019),91)
cam('03 · 展翼',(2.95,-7.75,1.42),(0,0,1.04),55)
cam('04 · 背影',(-.71,4.8,1.19),(0,0,.934),80)
light('主光 · 暖白',(-2.45,-3.03,3.6),250,3.12,(1.,.855,.754))
light('补光 · 月白',(2.39,-2.41,2.02),137,2.88,(.753,.862,1.))
light('轮廓 · 暖金',(1.34,1.73,2.71),218,1.68,(1.,.825,.626))
light('顶光 · 天青',(-1.82,.92,3.28),103,1.8,(.68,.84,1.))
world=bpy.data.worlds.new('影棚 · 青黛')
world.use_nodes=True
tree=world.node_tree;tree.nodes.clear()
out=tree.nodes.new('ShaderNodeOutputWorld');out.location=(570,0)
mix=tree.nodes.new('ShaderNodeMixShader');mix.location=(300,0)
path=tree.nodes.new('ShaderNodeLightPath');path.location=(-240,300)
tree.links.new(path.outputs['Is Camera Ray'],mix.inputs[0])
for idx,c,power in [(1,(.79,.846,1.,1),.33),(2,(.079,.129,.156,1),.79)]:
    n=tree.nodes.new('ShaderNodeBackground')
    n.location=(-69,60-idx*160)
    n.inputs['Color'].default_value=c
    n.inputs['Strength'].default_value=power
    tree.links.new(n.outputs[0],mix.inputs[idx])
tree.links.new(mix.outputs[0],out.inputs['Surface'])
scene.world=world
scene.render.engine='CYCLES'
scene.cycles.samples=48
scene.cycles.max_bounces=5
scene.cycles.transparent_max_bounces=20
scene.cycles.use_denoising=True
scene.render.resolution_x=1080;scene.render.resolution_y=1440
scene.render.resolution_percentage=100
scene.render.image_settings.file_format='PNG'
scene.view_settings.view_transform='Standard'
scene.view_settings.exposure=0
for k,v in [(1,'静立'),(40,'奔行'),(120,'格挡'),(147,'出拳'),(175,'踢击'),(208,'闪避'),(235,'突刺'),(266,'挥斩'),(285,'起飞'),(323,'空中左斩'),(353,'空中突刺'),(389,'落地'),(415,'收势')]:
    scene.timeline_markers.new(v,frame=k)
for a in ctx.screen.areas if ctx.screen else []:
    if a.type=='VIEW_3D':
        s=a.spaces.active
        s.clip_start=.005
        s.clip_end=100.
        s.region_3d.view_location=(0,0,.913)
        s.region_3d.view_rotation=(Vector((0,0,.905))-Vector((.52,-4.,1.08))).to_track_quat('-Z','Y')
        s.region_3d.view_distance=2.34
        s.shading.type='MATERIAL'
        s.shading.use_scene_lights=True
        s.shading.use_scene_world=True
        s.shading.studiolight_background_alpha=0.
        s.overlay.show_overlays=False
        s.show_gizmo=True
scene['人物']=title+' · '+meta['role']
scene['版本']='凌霄 5.6.0 / '+code
scene['导览']='空格播放，鼠标中键环绕。选中骨架后打开叠加层并进入姿态模式。三维物体的 UVMap 为实机图集，BakeAtlas 为二次展开。'
text=bpy.data.texts.new('使用说明 · '+title)
text.write(f"""凌霄 5.6.0    {title}    {code}    {meta['role']}

空格播放 1–432 帧，30 帧每秒。时间线已标注动作区间。鼠标中键环绕，数字键盘 0 查看摄影机。
摄影棚内有全身、面容、展翼与背影四台相机，选择所需相机后按 Ctrl + 数字键盘 0 切换。
骨架默认选中。按 Shift + Alt + Z 或使用右上角开关显示叠加层，再切换到姿态模式。
面骨、眼部拥有表情形态键，眨眼在眼部的「合眼」。合眼时眼周肤色、眼角遮光和眼睑边缘法线自动跟随。
头发、重裳、披帛的随动已制成相对形态键。
这些随动曲线对应本片段。改变动作时可静音对应的形态键动画，或从实机动作重新取样。
衣饰为独立三维服装部分，内部不含完整裸模。手部为原有多骨权重，其余随原枢轴变形。
实机绘制用 UVMap。BakeAtlas 是额外为本角色整体展开的独立 UV，可作二次烘焙。
全部图像已打包进工程，无需额外贴图目录、脚本或插件。
""")
