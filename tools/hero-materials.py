"""Executed by hero-blend.py. Reconstruct local materials as editable shader graphs."""
images={}
for tex in meta['textures']:
    image=bpy.data.images.load(str(tmp/tex['file']))
    topic={1024:'面容',624:'锦衣',240:'披帛',768:'重裳',512:'星图'}[tex['w']]
    image.name=title+' · '+topic
    image.colorspace_settings.name='sRGB'
    image.pack()
    image.filepath='//textures/'+code+'-'+topic+'.png'
    images[tex['file']]=image
materials={}
def plug(tree,x,sock):
    if isinstance(x,bpy.types.NodeSocket):tree.links.new(x,sock)
    else:sock.default_value=x
class Graph:
    def __init__(self,name,rough=.55,metal=0,spec=.22):
        self.mat=m=bpy.data.materials.new(title+' · '+name)
        m.use_nodes=True
        m.diffuse_color=(.36,.3,.22,1)
        self.tree=tree=m.node_tree;tree.nodes.clear()
        self.out=self.new('OutputMaterial',540,90)
        self.bsdf=self.new('BsdfPrincipled',170,90)
        self.link(self.bsdf.outputs[0],self.out.inputs['Surface'])
        self.put('Roughness',rough);self.put('Metallic',metal);self.put('Specular IOR Level',spec)
    def new(self,typ,x,y,label=''):
        n=self.tree.nodes.new('ShaderNode'+typ);n.location=(x,y)
        if label:n.label=label
        return n
    def link(self,x,sock):plug(self.tree,x,sock)
    def put(self,k,x):self.link(x,self.bsdf.inputs[k])
    def image(self,file,x=-1120,y=300):
        n=self.new('TexImage',x,y,'实机图集')
        n.image=images[file];n.extension='EXTEND';n.interpolation='Linear'
        uv=self.new('UVMap',x-210,y);uv.uv_map='UVMap'
        self.link(uv.outputs[0],n.inputs[0])
        return n.outputs[0]
    def color(self,x=-1030,y=-180):
        c=self.new('VertexColor',x,y,'线性顶点色');c.layer_name='Color'
        return c.outputs['Color']
    def combine(self,op,a,b,x,y,f=1.,label=''):
        m=self.new('MixRGB',x,y,label)
        m.blend_type=op
        self.link(f,m.inputs[0]);self.link(a,m.inputs[1]);self.link(b,m.inputs[2])
        return m.outputs[0]
    def math(self,op,a,b,x,y):
        n=self.new('Math',x,y)
        n.operation=op
        self.link(a,n.inputs[0]);self.link(b,n.inputs[1])
        return n.outputs[0]
    def vector(self,op,a,b,x,y):
        n=self.new('VectorMath',x,y)
        n.operation=op
        self.link(a,n.inputs[0]);self.link(b,n.inputs[1])
        return n
    def ramp(self,source,points,x,y,label=''):
        n=self.new('ValToRGB',x,y,label)
        self.link(source,n.inputs[0])
        r=n.color_ramp;r.interpolation='EASE'
        r.elements.remove(r.elements[1])
        for i,(p,c) in enumerate(points):
            el=r.elements.new(p) if i else r.elements[0]
            el.position=p;el.color=(*c,1.)
        return n.outputs[0]
    def shade(self,base,emissive=.06):
        self.put('Base Color',base)
        self.put('Emission Color',base)
        self.put('Emission Strength',emissive)
        return self.mat
def iris():
    G=Graph('眼神 · 虹膜与眼白',.24,0,.11)
    n=G.new('Attribute',-1540,220,'以瞳心为原点')
    n.attribute_name='虹膜坐标'
    move=G.vector('ADD',n.outputs['Vector'],(0,0,0),-1320,250)
    move.label='目光偏移'
    glance=np.asarray([f['look'] for f in frames])/np.array([1.,.966])/-meta['eyes']['aperture']
    keybag=channels(G.tree,'目光')
    for k in [0,1]:curve(keybag,move.inputs[1].path_from_id('default_value'),glance[:,k],k)
    p=move.outputs[0]
    r=G.vector('LENGTH',p,(0,0,0),-1100,400).outputs['Value']
    r=G.math('MULTIPLY',r,.75,-875,450)
    inner=tuple(np.array(meta['eyes']['eyeDye'])*.55)
    c=G.ramp(r,[(0,(.004,.003,.005)),(.322,(.006,.004,.007)),(.366,inner),(.52,(.072,.034,.019)),(.627,(.026,.014,.009)),(.69,(.009,.006,.008)),(.80,(.26,.221,.208)),(1.,(.344,.291,.272))],-650,475,'虹膜与瞳孔')
    d=G.vector('DISTANCE',p,(-.296,-.255,0),-1090,120).outputs['Value']
    glint=G.ramp(d,[(0,(.72,.67,.58)),(.17,(0.,0.,0.))],-850,135,'角膜高光')
    n=G.new('Attribute',-1070,-185,'睑缘阴影')
    n.attribute_name='睑缘明暗'
    col=G.combine('MULTIPLY',c,n.outputs['Fac'],-322,400)
    col=G.combine('ADD',col,glint,-114,377)
    rim=G.new('Attribute',-1045,-433,'眼角遮光');rim.attribute_name='眼角遮光'
    blink=blink_control(G,-1050,-620)
    fall=G.math('MULTIPLY',blink,2.75,-808,-594);fall.node.use_clamp=True
    fall=G.math('MULTIPLY',fall,rim.outputs['Fac'],-576,-377)
    col=G.combine('MIX',col,(.049,.017,.016,1),-116,107,fall,'睫缘的投影')
    return G.shade(col,.30)
# The eye patch and underlying head share a closure profile in atlas space.
# A key driver keeps the skin response synchronized when an artist retimes a
# blink. The original UV map, eyelashes, and open-eye shader remain intact.
blink_sockets=[]
def blink_control(G,x,y):
    n=G.new('Value',x,y,'跟随形态键 · 合眼')
    blink_sockets.append(n.outputs[0])
    return n.outputs[0]
def connect_eyelids(objects):
    eye=next(o for o in objects if o['源节点'].startswith('眼神'))
    keys=eye.data.shape_keys
    # Blend split normals toward the underlying cheek and brow around the rim
    # only. A separate mask leaves all facial vertices and rig weights intact.
    region=attr(meta['objects'][eye['采样编号']])['region']
    mask=eye.vertex_groups.new(name='眼睑 · 法线过渡')
    for i,(v,part,side) in enumerate(region):
        if part in (1.,2.):
            weight=.36+.56*(1-eased(.0,.47,v))
            mask.add([i],float(weight),'REPLACE')
    transfer=eye.modifiers.new('合眼 · 衔接面骨明暗','DATA_TRANSFER')
    transfer.object=next(o for o in objects if '面骨' in o['源节点'])
    transfer.use_loop_data=True
    transfer.data_types_loops={'CUSTOM_NORMAL'}
    transfer.loop_mapping='POLYINTERP_NEAREST'
    transfer.vertex_group=mask.name
    transfer.mix_mode='REPLACE'
    for drv in [n.driver_add('default_value').driver for n in blink_sockets]+[transfer.driver_add('mix_factor').driver]:
        drv.type='AVERAGE'
        var=drv.variables.new()
        var.type='SINGLE_PROP';var.name='blink'
        target=var.targets[0];target.id_type='KEY';target.id=keys
        target.data_path=keys.key_blocks['合眼'].path_from_id('value')
def eased(a,b,v):
    p=np.clip((v-a)/(b-a),0.,1.)
    return p*p*(3.-2.*p)
def lid_attributes(mesh,source,file,shell):
    # Use the actor's measured inner/outer corners instead of assuming equal
    # eye widths. Chart units and the actual seal curve are from portrait-eyes.
    eye=source if shell else attr(next(o for o in meta['objects'] if o['name'].startswith('眼神')))
    chart=eye['chart'];region=eye['region']
    x=320*source['uv'][:,0]-160
    y=194-320*source['uv'][:,1]
    tint=np.zeros((len(x),3),dtype='f')
    fade=np.zeros(len(x),dtype='f')
    tc=np.zeros((len(x),3),dtype='f')
    img=images[file]
    w,h=img.size
    pixels=np.empty(w*h*4,dtype='f')
    img.pixels.foreach_get(pixels)
    atlas=pixels.reshape(h,w,4)[:,:,:3]
    # Packed byte images expose sRGB byte values through Image.pixels. Match
    # the linear values of Blender's Image Texture and FLOAT_COLOR layers.
    if not img.is_float and img.colorspace_settings.name=='sRGB':
        atlas=np.where(atlas<.04045,atlas/12.92,((atlas+.055)/1.055)**2.4)
    def sample(X,Y):
        # Filter along the arc, with additional taps across the lid crease.
        c=np.zeros((len(X),3),dtype='f')
        total=0.
        for dx,dy,weight in [(0,0,4),(-1.3,-.7,2),(1.3,.7,2),(-3.3,.4,1),(3.3,-.4,1),(-.6,1.5,1),(.6,-1.5,1)]:
            u=np.clip(((160+X+dx)*w/320).astype(int),0,w-1)
            v=np.clip(((194-Y-dy)*h/320).astype(int),0,h-1)
            c+=weight*atlas[v,u]
            total+=weight
        return c/total
    for d in (-1,1):
        upper=chart[(region[:,2]==d)&(region[:,1]==1)&(region[:,0]==1)]
        lower=chart[(region[:,2]==d)&(region[:,1]==2)&(region[:,0]==1)]
        x0,x1=d*upper[0,0],d*upper[-1,0]
        select=(d*x>x0-22)&(d*x<x1+32)&(np.abs(y)<36)
        X=d*x[select]
        Y=y[select].copy()
        t=np.clip((X-x0)/(x1-x0),0.,1.)
        volume=np.sin(t*np.pi).clip(0.,1.)**.61
        seal=upper[0,1]*(1-t)+upper[-1,1]*t+4.25*np.sin(t*np.pi)
        top=np.interp(X,d*upper[:,0],upper[:,1])
        base=np.interp(X,d*lower[:,0],lower[:,1])
        if shell:
            data=region[select]
            bottom=data[:,1]>1.5
            v=data[:,0]
            exterior=np.where(bottom,base+6.25*volume,top-10.1*volume)
            Y=exterior*(1-v)+(seal+np.where(bottom,-.18,.18))*v
        # Replace both tips of the old flat liner. Blend out well before the
        # brows. Coverage is shared by the skull and its two moving lid rolls.
        horizontal=eased(x0-10,x0-1,X)*(1-eased(x1+7,x1+20,X))
        y0=np.minimum(-2.4,top)
        y1=np.maximum(4.6,base)
        vertical=eased(y0-12.1,y0-4.1,Y)*(1-eased(y1+3.3,y1+11.3,Y))
        fade[select]=horizontal*vertical
        # The original scanned complexion is sampled on opposite sides of the
        # eye. Curved interpolation and subdued crease/rim tones avoid a flat
        # skin patch or a row of repeated pixels across the shut lid.
        above=sample(X*d,np.minimum(-11.5,top-8.8))
        below=sample(X*d,np.maximum(13.,base+9.1))
        blend=eased(-10.5,15.,Y)
        skin=above*(1-blend[:,None])+below*blend[:,None]
        crease=np.exp(-((Y-seal+13.1*volume)/2.67)**2)*volume
        edge=np.exp(-((Y-seal)/2.65)**2)*volume
        cavity=.135*np.exp(-((Y-seal+3.8)/8.9)**2)
        shadow=1.065-.134*crease-.336*edge-cavity-.178*(1-volume)
        warmth=np.array([1.,.945,1.041])[None,:]
        tint[select]=skin*shadow[:,None]*warmth
        tc[select,0]=(160+d*X)/320;tc[select,1]=(194-Y)/320
    add_color(mesh,'合眼肤色',tint)
    mesh.attributes.new('眼周渐变','FLOAT','POINT').data.foreach_set('value',fade)
    mesh.attributes.new('闭合纹理坐标','FLOAT_VECTOR','POINT').data.foreach_set('vector',tc.ravel())
def skin_transition(G,file,shell):
    color=G.image(file,-875,590)
    tint=G.new('Attribute',-1190,45,'沿上下眼睑采样的肤色');tint.attribute_name='合眼肤色'
    mask=G.new('Attribute',-1190,255,'睫线两端与眉下过渡');mask.attribute_name='眼周渐变'
    coord=G.new('Attribute',-1460,-227,'皮肤局部纹理');coord.attribute_name='闭合纹理坐标'
    grain=G.new('TexNoise',-1190,-227,'眼周肌理')
    grain.inputs['Scale'].default_value=338.
    grain.inputs['Detail'].default_value=1.9
    G.link(coord.outputs['Vector'],grain.inputs['Vector'])
    grain=G.ramp(grain.outputs['Fac'],[(.21,(.907,)*3),(.8,(1.091,)*3)],-936,-182,'保留细纹')
    closed=G.combine('MULTIPLY',tint.outputs['Color'],grain,-588,-62)
    blink=blink_control(G,-1450,379)
    local=G.math('MULTIPLY',blink,mask.outputs['Fac'],-593,294)
    c=G.combine('MIX',color,closed,-302,236,local,'从眼妆到合眼')
    return G.shade(c,.265 if shell else .31)
def lids(file):
    return skin_transition(Graph('眼神 · 眼睑',.62,0,.145),file,True)
def ocular(mesh,o,a,tri):
    chart=a['chart'];reg=a['region']
    coord=chart.copy();coord[:,2]=0.
    coord[:,0]-=(51-.63)*reg[:,2]
    coord[:,1]=(coord[:,1]-.083)/.966
    coord/=meta['eyes']['aperture']
    lid_attributes(mesh,a,o['material']['map'],True)
    mesh.attributes.new('虹膜坐标','FLOAT_VECTOR','POINT').data.foreach_set('vector',coord.ravel())
    v=reg[:,0]
    shade=(.245+.71*np.clip((v-.015)/.59,0.,1.))*(1-.36*np.clip((v-.73)/.27,0,1))
    mesh.attributes.new('睑缘明暗','FLOAT','POINT').data.foreach_set('value',shade.astype('f'))
    t=chart[:,2]
    edge=1-eased(.026,.294,np.minimum(t,1-t))
    fold=.69*(1-eased(.0,.21,abs(v-.41)))
    shade=np.maximum(.95*edge,fold)
    mesh.attributes.new('眼角遮光','FLOAT','POINT').data.foreach_set('value',shade.astype('f'))
    mesh.materials.append(iris())
    mesh.materials.append(lids(o['material']['map']))
    mesh.materials.append(Graph('眼神 · 睫毛',.76,0,.09).shade((.015,.007,.008,1)))
    regions=reg[tri[:,0],1]
    mesh.polygons.foreach_set('material_index',np.where(regions<.5,0,np.where(regions<2.5,1,2)).astype(np.int32))
def textile(G,c,alpha):
    uv=G.new('UVMap',-1230,-400);uv.uv_map='UVMap'
    xy=G.new('SeparateXYZ',-1020,-410)
    G.link(uv.outputs[0],xy.inputs[0])
    a=xy.outputs[0];b=xy.outputs[1]
    right=G.math('SUBTRACT',1,a,-828,-330)
    edge=G.math('MINIMUM',a,right,-617,-265)
    edge=G.math('MINIMUM',edge,b,-395,-395)
    line=G.math('LESS_THAN',edge,.009,-194,-471)
    shine=G.combine('MIX',c,(.924,.706,.398,1),-180,290,line,'金线滚边')
    solid=G.math('MULTIPLY_ADD',line,.35,12,-515)
    solid.node.inputs[2].default_value=alpha*.82
    G.put('Alpha',solid);G.put('Sheen Weight',.18)
    G.mat.surface_render_method='DITHERED'
    G.mat.diffuse_color=(.24,.52,.59,.48)
    return shine
def ordinary(o,part):
    m=o['material'];file=m.get('map');name=o['name']
    if part==1 and '面骨' in name:
        G=Graph('面容 · 肤色',.59,0,.145)
        G.mat.diffuse_color=(.52,.295,.23,1)
        return skin_transition(G,file,False)
    if '发丝' in name:
        G=Graph('青丝 · 纵向纤维',.53,.055,.21)
        col=(*m['color'],1.)
        G.mat.diffuse_color=col
        G.put('Anisotropic',.73)
        # UV.x is a continuous, density-scaled cross section from the groom.
        # The texture stretches along the locks and bends with the shape keys.
        uv=G.new('UVMap',-1830,-85);uv.uv_map='UVMap'
        v=G.vector('MULTIPLY',uv.outputs[0],(2.1,5.,1.),-1630,-100)
        noise=G.new('TexNoise',-1390,-100,'发丝细纹')
        noise.inputs['Scale'].default_value=1.23
        noise.inputs['Detail'].default_value=2.27
        noise.inputs['Roughness'].default_value=.55
        G.link(v.outputs[0],noise.inputs['Vector'])
        strand=G.ramp(noise.outputs[0],[(.245,(.17,.16,.18)),(.48,(.74,.71,.73)),(.625,(1.33,1.29,1.21)),(.802,(3.1,2.99,2.82))],-1100,56,'发束深浅')
        a=G.new('Attribute',-1100,364,'发束明度');a.attribute_name='发色明度'
        c=G.combine('MULTIPLY',col,a.outputs['Fac'],-803,333)
        c=G.combine('MULTIPLY',c,strand,-551,325)
        rough=G.ramp(noise.outputs[0],[(.28,(.665,)*3),(.73,(.389,)*3)],-760,-105,'发丝光泽')
        G.put('Roughness',rough)
        tangent=G.new('Tangent',-192,-710,'沿发束横截面')
        tangent.direction_type='UV_MAP';tangent.uv_map='UVMap'
        G.put('Tangent',tangent.outputs[0])
        bump=G.new('Bump',-190,-407,'纵向丝纹')
        bump.inputs['Distance'].default_value=.000154
        bump.inputs['Strength'].default_value=.315
        G.link(noise.outputs[0],bump.inputs['Height']);G.put('Normal',bump.outputs[0])
        edge=G.new('Attribute',-1026,-425,'发根与鬓角过渡');edge.attribute_name='发际渐隐'
        rr=G.math('MULTIPLY',noise.outputs[0],1.3,-793,-609)
        fall=G.math('ADD',edge.outputs['Fac'],rr,-571,-440)
        alpha=G.math('SUBTRACT',fall,.63,-356,-226);alpha.node.use_clamp=True
        G.put('Alpha',alpha)
        G.put('Sheen Weight',.023)
        return G.shade(c,.052)
    if '颈项' in name:
        G=Graph('颈项 · 肌理与颌下阴影',.61,0,.18)
        G.mat.diffuse_color=(.46,.257,.198,1.)
        base=G.color(-1340,350)
        k=G.new('Attribute',-1320,135,'喉结、肌腱与颌下明暗');k.attribute_name='颈项明暗'
        shaded=G.combine('MULTIPLY',base,k.outputs['Color'],-967,350)
        v=G.new('Attribute',-1620,-210,'随骨架运动的局部位置');v.attribute_name='皮肤坐标'
        grain=G.new('TexNoise',-1350,-205,'表皮')
        grain.inputs['Scale'].default_value=695
        grain.inputs['Detail'].default_value=2.
        G.link(v.outputs['Vector'],grain.inputs['Vector'])
        grain2=G.new('TexNoise',-1340,-585,'皮下色泽')
        grain2.inputs['Scale'].default_value=99
        grain2.inputs['Detail'].default_value=3.2
        G.link(v.outputs['Vector'],grain2.inputs['Vector'])
        tint=G.ramp(grain2.outputs[0],[(.222,(.912,.911,.89)),(.783,(1.067,1.076,1.061))],-998,-585,'血色')
        speck=G.ramp(grain.outputs[0],[(.226,(.915,.912,.902)),(.781,(1.076,1.082,1.080))],-969,-188,'毛孔')
        c=G.combine('MULTIPLY',shaded,tint,-681,292)
        c=G.combine('MULTIPLY',c,speck,-412,205)
        bump=G.new('Bump',-246,-373,'表面起伏')
        bump.inputs['Distance'].default_value=.000078
        bump.inputs['Strength'].default_value=.088
        G.link(grain.outputs[0],bump.inputs['Height'])
        G.put('Normal',bump.outputs[0])
        return G.shade(c,.19)
    if name=='掌中明珠':
        G=Graph('明珠 · 珠光',.24,.17,.39)
        rim=G.new('LayerWeight',-812,338)
        c=G.ramp(rim.outputs['Facing'],[(0,(.81,.68,.56)),(.52,(.27,.53,.69)),(1,(.47,.86,.99))],-556,340)
        G.put('Coat Weight',.37)
        return G.shade(c,.39)
    if file:
        G=Graph({6:'轻纱 · 金线',7:'云水下裳',8:'星图翼帆'}.get(part,'交领织锦'),.53,0,.18)
        c=G.image(file)
        if m.get('vertexColors'):c=G.combine('MULTIPLY',c,G.color(),-650,285)
        if part==6:c=textile(G,c,m['opacity'])
        elif part!=8:G.put('Sheen Weight',.083)
        G.mat.diffuse_color=(.055,.173,.21,1) if part!=6 else (.22,.42,.47,.51)
        return G.shade(c,{8:.3,7:.076,6:.224}.get(part,.154))
    if part in [1,3]:
        G=Graph('肌肤 · 颈耳与手',.64,0,.17)
        G.mat.diffuse_color=(.56,.31,.22,1)
        return G.shade(G.color(-410,205),.21)
    gem='花钿' in name or '耳坠' in name
    cloth='绢带' in name
    G=Graph('玉石与珠饰' if gem else '发带' if cloth else '鎏金细工',.33 if not cloth else .6,.18 if gem else .01 if cloth else .53,.37)
    G.mat.diffuse_color=(.47,.53,.48,1) if gem else (.66,.42,.16,1)
    c=G.color(-690,315) if m.get('vertexColors') else (*m['color'],1.)
    if m.get('vertexColors') and m['color']!=[1,1,1]:c=G.combine('MULTIPLY',c,(*m['color'],1.),-405,240)
    return G.shade(c,.096)
def arrange_materials(obj,o,a,tri,part):
    if '面骨' in o['name']:
        lid_attributes(obj.data,a,o['material']['map'],False)
    if 'closure' in a:
        ocular(obj.data,o,a,tri)
        return
    if '发丝' in o['name']:
        xyz=a['position']
        x,y,z=xyz.T
        # A low-opacity root band on the front of the parting reveals the
        # shorter hair guides already present below the continuous cap.
        angle=np.abs(np.arctan2(x,13-z))
        line=np.interp(angle,[0,.18,.45,.67,.85,1.,1.18,1.27,1.42],[94,98,103,93,69,47,33,-18,-40])
        front=np.clip((1.5-angle)/.43,0.,1.)*np.clip((z+151)/28.,0.,1.)
        factor=np.clip(.44+(y-line)*.098,.264,1.6)
        factor=np.maximum(factor,1.46*np.clip((line-y-9)/13.,0.,1.))
        attr=obj.data.attributes.new('发际渐隐','FLOAT','POINT')
        attr.data.foreach_set('value',(1.65+(factor-1.65)*front).astype('f'))
    if '颈项' in o['name']:
        v=a['position']
        x,y,z=(v*1000).T
        h=(y-398)/220
        angle=np.arctan2(abs(x),6-z)
        def smooth(a,b,x):
            t=np.clip((x-a)/(b-a),0,1)
            return t*t*(3-2*t)
        path=.11+1.75*h
        muscle=np.exp(-((angle-path)/.17)**2)
        recess=np.exp(-((angle-path-.248)/.239)**2)
        jaw=smooth(.395,.749,h)
        hollow=np.exp(-(angle/.263)**2-((h-.25)/.17)**2)
        folds=.041*np.cos(y*.375+1.21*np.cos(angle*2.4))*(1-smooth(.01,.732,abs(h-.395)))
        throat=np.exp(-(angle/.321)**2-((h-.53)/.071)**2)
        light=1.+.197*muscle-.244*recess-.201*jaw-.305*hollow+.144*throat+folds
        tone=[.991,1.033,1.046] if code=='M04' else [.988,1.014,1.013]
        add_color(obj.data,'颈项明暗',light[:,None]*np.array(tone)[None,:])
        obj.data.attributes.new('皮肤坐标','FLOAT_VECTOR','POINT').data.foreach_set('vector',v.ravel())
    key=json.dumps(o['material'],sort_keys=True)+('颈' if '颈项' in o['name'] else '')
    if key not in materials:materials[key]=ordinary(o,part)
    obj.data.materials.append(materials[key])
