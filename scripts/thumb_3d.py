"""The 3D layers for thumb_v3.py, lit like Luan's reaction photos: transparent PNGs, Blender headless, Cycles on CUDA.

    ~/.local/bin/blender -b --factory-startup --python scripts/thumb_3d.py -- poleiro-esq|poleiro-dir|voo|bola

A perched car also writes <name>-carro.png, the car without its shadow.

The photos have a soft key from the front, a little above and to the camera's right (the nose's shadow falls left);
thumb_v2.grade() adds a warm rim on the right and a cool one on the left, so the lights here do the same. The perched
cars stand on a shadow catcher, so the PNG carries their contact shadow in its alpha.

The models are public/models (Jako, CC BY 4.0: credit them in the video description when a thumbnail uses them).
Writes $TRES_D (default D:\\Videos\\Previas\\experimentos\\thumbs\\v3\\3d); thumb_rosto.py renders the ball into the reaction library (D:\\Videos\\Partes\\Reacoes\\3d) when it lacks it.
"""
import math
import os
import sys

import bpy
import mathutils

OUT = os.environ.get("TRES_D", "/mnt/d/Videos/Previas/experimentos/thumbs/v3/3d").rstrip("/") + "/"
M = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "public", "models") + "/"


def scene_base(size):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.device = "GPU"
    prefs = bpy.context.preferences.addons["cycles"].preferences
    prefs.compute_device_type = "CUDA"
    prefs.get_devices()
    for d in prefs.devices:
        d.use = d.type == "CUDA"
    sc.cycles.samples = 96
    sc.cycles.use_denoising = True
    sc.render.film_transparent = True
    sc.render.resolution_x, sc.render.resolution_y = size
    sc.view_settings.view_transform = "AgX"
    sc.view_settings.look = "AgX - Medium High Contrast"
    w = bpy.data.worlds.new("w")
    sc.world = w
    w.use_nodes = True
    bg = w.node_tree.nodes["Background"]
    bg.inputs[0].default_value = (0.02, 0.05, 0.22, 1)  # the Klein background's bounce
    bg.inputs[1].default_value = 0.35
    return sc


def light(name, loc, energy, color, size, target=(0, 0, 0)):
    data = bpy.data.lights.new(name, "AREA")
    data.energy, data.color, data.size = energy, color, size
    o = bpy.data.objects.new(name, data)
    bpy.context.scene.collection.objects.link(o)
    o.location = loc
    o.rotation_euler = (mathutils.Vector(target) - o.location).to_track_quat("-Z", "Y").to_euler()


def cam(loc, target, lens=50):
    c = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
    c.data.lens = lens
    bpy.context.scene.collection.objects.link(c)
    bpy.context.scene.camera = c
    c.location = loc
    c.rotation_euler = (mathutils.Vector(target) - c.location).to_track_quat("-Z", "Y").to_euler()


def photo_lights(k=1.0):
    """Camera on -y looking at the origin: key front-right-above, soft fill left, warm rim right, cool rim left."""
    light("key", (1.8, -2.6, 2.2), 700 * k, (1, 0.96, 0.9), 2.5)
    light("fill", (-2.2, -2.2, 0.4), 160 * k, (0.75, 0.82, 1), 2.5)
    light("rimW", (2.4, 2.2, 1.0), 1500 * k, (1, 0.78, 0.5), 1.2)
    light("rimC", (-2.4, 2.2, 1.0), 1300 * k, (0.45, 0.62, 1), 1.2)


def paint():
    m = bpy.data.materials["Paint"].node_tree.nodes["Principled BSDF"]
    m.inputs["Base Color"].default_value = (0.0, 0.035, 0.42, 1)
    m.inputs["Metallic"].default_value = 0.55
    m.inputs["Roughness"].default_value = 0.28
    m.inputs["Coat Weight"].default_value = 1.0
    m.inputs["Coat Roughness"].default_value = 0.05
    b = bpy.data.materials["Octane_Body"].node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (0.0, 0.03, 0.36, 1)
    b.inputs["Metallic"].default_value = 0.5
    b.inputs["Roughness"].default_value = 0.3


def group(objs):
    e = bpy.data.objects.new("g", None)
    bpy.context.scene.collection.objects.link(e)
    for o in objs:
        o.parent = e
    return e


def lowest(objs):
    bpy.context.view_layer.update()
    return min((o.matrix_world @ mathutils.Vector(c)).z for o in objs for c in o.bound_box)


def catcher(z):
    bpy.ops.mesh.primitive_plane_add(size=8, location=(0, 0, z))
    bpy.context.active_object.is_shadow_catcher = True
    return bpy.context.active_object


which = sys.argv[sys.argv.index("--") + 1]
if which.startswith("poleiro") or which == "voo":
    sc = scene_base((1400, 1100))
    bpy.ops.import_scene.gltf(filepath=M + "octane.glb")
    paint()
    meshes = [o for o in bpy.data.objects if o.type == "MESH"]
    g = group(meshes)
    g.scale = (0.01, 0.01, 0.01)
    if which == "voo":
        # Banking round him: nose to the camera's left and a little at it, rolled into the turn, nose up a touch.
        g.rotation_euler = (math.radians(-22), math.radians(-10), math.radians(-150))
        cam((0, -3.4, 0.5), (0, 0, 0.1))
        photo_lights(1.1)
    else:
        # Perched: 3/4 front, nose out over his shoulder, seen a little from above (the shoulder is below the lens).
        yaw = -138 if which == "poleiro-esq" else -42
        g.rotation_euler = (0, 0, math.radians(yaw))
        g.location.z = -lowest(meshes)
        plano = catcher(0)
        cam((0, -3.3, 1.25), (0, 0, 0.32))
        photo_lights()
else:
    sc = scene_base((1200, 1200))
    bpy.ops.import_scene.gltf(filepath=M + "ball.glb")
    g = group([o for o in bpy.data.objects if o.type == "MESH"])
    s = 1.82 / 1.92
    g.scale = (s, s, s)
    g.rotation_euler = (math.radians(20), math.radians(10), math.radians(35))
    cam((0, -4.2, 0), (0, 0, 0))
    photo_lights(1.6)
sc.render.filepath = OUT + which + ".png"
bpy.ops.render.render(write_still=True)
if which.startswith("poleiro"):
    # The car alone too, so thumb_v3.py keeps the shadow only where it falls on him.
    plano.hide_render = True
    sc.render.filepath = OUT + which + "-carro.png"
    bpy.ops.render.render(write_still=True)
