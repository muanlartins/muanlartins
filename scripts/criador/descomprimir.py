"""A GLB without meshopt compression, through Blender's own glTF import and export (keeps the nodes and the clips).

    blender -b --factory-startup --python scripts/criador/descomprimir.py -- <origem.glb> <saida.glb>
"""
import bpy, sys
a = sys.argv[sys.argv.index("--") + 1:]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=a[0], bone_heuristic="BLENDER")
for o in list(bpy.data.objects):
    if o.type == "MESH":
        bpy.data.objects.remove(o)
bpy.ops.export_scene.gltf(filepath=a[1], export_format="GLB", export_animations=True, export_animation_mode="ACTIONS",
                          export_force_sampling=True, export_def_bones=False, export_optimize_animation_size=True,
                          export_skins=False, export_morph=False)
print("ok", a[1])
