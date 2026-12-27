"""The Octane and the ball as 3D layers for thumb_v2.py (B), transparent PNGs: Blender headless, Cycles on CUDA.

    ~/.local/bin/blender -b --factory-startup --python scripts/thumb_v2_3d.py -- carro-a|carro-b|bola

The models are public/models (Jako, CC BY 4.0: credit them in the video description when a thumbnail uses them).
Writes $TRES_D (default D:\\Videos\\Previas\\experimentos\\thumbs\\v2\\3d).
"""
import os
import bpy, math, mathutils, sys
OUT=os.environ.get('TRES_D', '/mnt/d/Videos/Previas/experimentos/thumbs/v2/3d').rstrip('/')+'/'
M=os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'models')+'/'
def scene_base():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc=bpy.context.scene
    sc.render.engine='CYCLES'; sc.cycles.device='GPU'
    prefs=bpy.context.preferences.addons['cycles'].preferences; prefs.compute_device_type='CUDA'; prefs.get_devices()
    for d in prefs.devices: d.use = d.type=='CUDA'
    sc.cycles.samples=64; sc.cycles.use_denoising=True
    sc.render.film_transparent=True; sc.render.resolution_x=1600; sc.render.resolution_y=1200
    sc.view_settings.view_transform='AgX'; sc.view_settings.look='AgX - Punchy'
    w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True
    bg=w.node_tree.nodes['Background']; bg.inputs[0].default_value=(0.01,0.02,0.08,1); bg.inputs[1].default_value=0.6
    return sc
def light(name,loc,energy,color,size,target=(0,0,30)):
    l=bpy.data.lights.new(name,'AREA'); l.energy=energy; l.color=color; l.size=size
    o=bpy.data.objects.new(name,l); bpy.context.scene.collection.objects.link(o); o.location=loc
    o.rotation_euler=(mathutils.Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
def cam(loc,target,lens=50):
    c=bpy.data.objects.new('cam',bpy.data.cameras.new('cam')); c.data.lens=lens
    bpy.context.scene.collection.objects.link(c); bpy.context.scene.camera=c; c.location=loc
    c.rotation_euler=(mathutils.Vector(target)-c.location).to_track_quat('-Z','Y').to_euler()
def paint():
    m=bpy.data.materials['Paint']; b=m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value=(0.0,0.035,0.42,1)  # Klein-ish, linear
    b.inputs['Metallic'].default_value=0.55; b.inputs['Roughness'].default_value=0.28
    b.inputs['Coat Weight'].default_value=1.0; b.inputs['Coat Roughness'].default_value=0.05
    mb=bpy.data.materials['Octane_Body'].node_tree.nodes['Principled BSDF']
    mb.inputs['Base Color'].default_value=(0.0,0.03,0.36,1); mb.inputs['Metallic'].default_value=0.5; mb.inputs['Roughness'].default_value=0.3
def group(objs):
    e=bpy.data.objects.new('g',None); bpy.context.scene.collection.objects.link(e)
    for o in objs: o.parent=e
    return e
which=sys.argv[sys.argv.index('--')+1]
sc=scene_base()
if which.startswith('carro'):
    bpy.ops.import_scene.gltf(filepath=M+'octane.glb'); paint()
    g=group([o for o in bpy.data.objects if o.type=='MESH'])
    g.location=(0,0,-0.3); g.scale=(0.01,0.01,0.01)
    if which=='carro-a':   # flying at the camera, nose up, a little roll
        g.rotation_euler=(math.radians(-18), math.radians(18), math.radians(-38))
        cam((3.0,-1.6,0.55),(0,0,0.05),lens=50)
    else:                  # side-ish, wheels on the ground, as if driving past
        g.rotation_euler=(0,0,math.radians(-35))
        cam((2.6,-2.4,0.5),(0,0,0),lens=50)
    light('key',(2.5,-2.5,2.8),900,(1,0.95,0.88),1.5,(0,0,0))
    light('fill',(3,1.5,0.2),250,(0.6,0.7,1),2,(0,0,0))
    light('rimC',(-2.6,2.2,1.4),2200,(0.35,0.6,1),1.2,(0,0,0))
    light('rimW',(-2.4,-2.2,0.6),1800,(1,0.55,0.2),1,(0,0,0))
else:
    bpy.ops.import_scene.gltf(filepath=M+'ball.glb')
    g=group([o for o in bpy.data.objects if o.type=='MESH']); s=1.82/1.92; g.scale=(s,s,s)
    g.rotation_euler=(math.radians(20),math.radians(10),math.radians(35))
    bpy.context.view_layer.update()
    cam((0,-4.2,0),(0,0,0),lens=50)
    light('key',(2.5,-2.8,2.6),1400,(1,0.95,0.88),2,(0,0,0))
    light('fill',(-2.5,-2.5,-0.5),300,(0.6,0.7,1),2,(0,0,0))
    light('rimC',(-2.6,2.2,1.2),2600,(0.35,0.6,1),1.5,(0,0,0))
    light('rimW',(2.6,2.0,-0.6),2200,(1,0.55,0.2),1.5,(0,0,0))
sc.render.filepath=OUT+which+'.png'
bpy.ops.render.render(write_still=True)
