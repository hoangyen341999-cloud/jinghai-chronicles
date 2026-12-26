"""Render selected shots after reopening the saved file. Never modifies the .blend."""
from pathlib import Path
import bpy,sys,os
root=Path(__file__).resolve().parents[1]
code=sys.argv[1]
tmp=root/'tmp'/('hero-'+code)
name={'F03':'虞听澜','M04':'祁逐浪','N04':'陆照霜'}[code]
tmp.mkdir(parents=True,exist_ok=True)
file=tmp/'candidate.blend' if os.environ.get('HERO_PREVIEW')=='1' else root/'gallery'/f'{name}-可编辑人形-v5.6.0.blend'
bpy.ops.wm.open_mainfile(filepath=str(file))
s=bpy.context.scene
s.render.threads_mode='FIXED'
s.render.threads=5
s.render.resolution_x=720;s.render.resolution_y=960;s.render.resolution_percentage=100
s.cycles.samples=int(os.environ.get('HERO_SAMPLES','16'))
s.cycles.use_denoising=True
for tag in sys.argv[2:] or ['01-1','02-1','04-1','01-191','03-337']:
    cam,frame=tag.split('-')
    s.frame_set(int(frame))
    s.camera=next(o for o in s.objects if o.type=='CAMERA' and o.name.startswith(cam+' '))
    s.render.filepath=str(tmp/f'{tag}.png')
    bpy.ops.render.render(write_still=True)
