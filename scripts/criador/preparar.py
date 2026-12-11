"""VRoid's CC0 base -> the creator's mannequin before base.py: clothes and hair removed, facing -Y, A pose as rest,
the expressions named Fcl_*.

    blender -b --factory-startup --python scripts/criador/preparar.py -- Base_Female.vrm f.blend

The VRM is VRoid Studio's CC0 female base (OpenGameArt, "VRoid Studio CC0 models"; CC0 in the VRM's own meta). Run it
once; base.py then builds base.glb from f.blend (scripts/criador/README.md).
"""
import bpy, bmesh, sys, os, shutil, json, struct, math
from mathutils import Vector, Matrix
a = sys.argv[sys.argv.index("--") + 1:]
src, out = a[0], os.path.abspath(a[1])
b = open(src, "rb").read(); n = struct.unpack("<I", b[12:16])[0]; J = json.loads(b[20:20 + n])
nomes = J["meshes"][0]["primitives"][0]["extras"]["targetNames"]
bpy.ops.wm.read_factory_settings(use_empty=True)
g = out + "_tmp.glb"; shutil.copy(src, g); bpy.ops.import_scene.gltf(filepath=g); os.remove(g)
sc = bpy.context.scene
for o in list(sc.objects):
    if o.type == "MESH" and o.name not in ("Face", "Body"): bpy.data.objects.remove(o)
arm = [o for o in sc.objects if o.type == "ARMATURE"][0]; arm.name = "boneco"
face, body = bpy.data.objects["Face"], bpy.data.objects["Body"]
for i, k in enumerate(face.data.shape_keys.key_blocks[1:]): k.name = nomes[i][nomes[i].index("Fcl_"):] if "Fcl_" in nomes[i] else nomes[i]
keep = [i for i, m in enumerate(body.data.materials) if "SKIN" in m.name]
bm = bmesh.new(); bm.from_mesh(body.data)
bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.material_index not in keep], context="FACES")
bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context="VERTS")
bm.to_mesh(body.data); bm.free()
# face -Y like our generated parts (glTF +Z front)
for o in sc.objects: o.select_set(True)
bpy.context.view_layer.objects.active = arm
arm.rotation_mode = "XYZ"; arm.rotation_euler[2] += math.pi
bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
# the importer leaves tails pointing anywhere: chain each bone's tail to its next joint, so a bone's Y axis is the limb
bpy.ops.object.select_all(action="DESELECT"); arm.select_set(True); bpy.context.view_layer.objects.active = arm
bpy.ops.object.mode_set(mode="EDIT")
eb = arm.data.edit_bones
PROX = {"J_Bip_C_Hips": "J_Bip_C_Spine", "J_Bip_C_Spine": "J_Bip_C_Chest", "J_Bip_C_Chest": "J_Bip_C_UpperChest",
        "J_Bip_C_UpperChest": "J_Bip_C_Neck", "J_Bip_C_Neck": "J_Bip_C_Head"}
for L in "LR":
    PROX.update({f"J_Bip_{L}_Shoulder": f"J_Bip_{L}_UpperArm", f"J_Bip_{L}_UpperArm": f"J_Bip_{L}_LowerArm",
                 f"J_Bip_{L}_LowerArm": f"J_Bip_{L}_Hand", f"J_Bip_{L}_Hand": f"J_Bip_{L}_Middle1",
                 f"J_Bip_{L}_UpperLeg": f"J_Bip_{L}_LowerLeg", f"J_Bip_{L}_LowerLeg": f"J_Bip_{L}_Foot",
                 f"J_Bip_{L}_Foot": f"J_Bip_{L}_ToeBase", f"J_Bip_{L}_ToeBase": f"J_Bip_{L}_ToeBase_end"})
    for d in ("Thumb", "Index", "Middle", "Ring", "Little"):
        PROX.update({f"J_Bip_{L}_{d}1": f"J_Bip_{L}_{d}2", f"J_Bip_{L}_{d}2": f"J_Bip_{L}_{d}3", f"J_Bip_{L}_{d}3": f"J_Bip_{L}_{d}3_end"})
for a_, b_ in PROX.items():
    if a_ in eb and b_ in eb and (eb[b_].head - eb[a_].head).length > 1e-4:
        eb[a_].tail = eb[b_].head
if "J_Bip_C_Head" in eb: eb["J_Bip_C_Head"].tail = eb["J_Bip_C_Head"].head + Vector((0, 0, 0.15))
bpy.ops.object.mode_set(mode="OBJECT")
# A pose: upper arms down 42 deg, as the new rest
bpy.ops.object.mode_set(mode="POSE")
for lado, s in (("L", 1), ("R", -1)):
    pb = arm.pose.bones[f"J_Bip_{lado}_UpperArm"]
    M = pb.bone.matrix_local.to_3x3()
    R = Matrix.Rotation(math.radians(42 * s), 3, "Y")   # world Y is front-back
    pb.rotation_mode = "QUATERNION"; pb.rotation_quaternion = (M.inverted() @ R @ M).to_quaternion()
bpy.context.view_layer.update()
bpy.ops.object.mode_set(mode="OBJECT")
bpy.context.view_layer.objects.active = body
mod = [m for m in body.modifiers if m.type == "ARMATURE"][0]; nm = mod.name
bpy.ops.object.modifier_apply(modifier=nm)
bpy.context.view_layer.objects.active = arm
bpy.ops.object.mode_set(mode="POSE"); bpy.ops.pose.select_all(action="SELECT"); bpy.ops.pose.armature_apply(selected=False)
bpy.ops.object.mode_set(mode="OBJECT")
m = body.modifiers.new("arm", "ARMATURE"); m.object = arm
mn = [v.co.copy() for v in body.data.vertices]
zs = [v.z for v in mn]; print("altura", max(zs) - min(zs))
# underwear and socks are painted on the body's skin texture: paint them over with skin (clothes are always generated)
import numpy as np
for m in (body.data.materials if not os.environ.get("CUECA") else []):   # CUECA=1: keep them (input drawings)
    for nd in m.node_tree.nodes:
        if nd.type == "TEX_IMAGE" and nd.image and "SKIN" in m.name:
            im = nd.image; w, h = im.size; A = np.array(im.pixels[:], dtype=np.float32).reshape(h, w, 4)
            usado = A[:, :, 3] > 0.5
            pele = np.median(A[usado & (A[:, :, 0] > 0.6) & (A[:, :, 0] > A[:, :, 2] + 0.08)][:, :3], 0)
            C = A[:, :, :3]; mx = C.max(2); mn = C.min(2); sat = (mx - mn) / (mx + 1e-6)
            longe = ((mx < 0.45) | ((sat < 0.12) & (mx > 0.6))) & usado     # black socks/boxers, white underwear
            for _ in range(3):   # dilate by one pixel, without scipy
                d = longe.copy(); d[1:] |= longe[:-1]; d[:-1] |= longe[1:]; d[:, 1:] |= longe[:, :-1]; d[:, :-1] |= longe[:, 1:]
                longe = d & usado
            # fill from the surrounding skin (keeps the painted shading gradients)
            F = C.copy(); F[longe] = pele; ok = usado & ~longe
            for it in range(300):
                soma = np.zeros_like(F); n = np.zeros(F.shape[:2], np.float32)
                for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    sh = np.roll(F, (dr, dc), (0, 1)); mk = np.roll(usado, (dr, dc), (0, 1)).astype(np.float32)
                    soma += sh * mk[:, :, None]; n += mk
                F[longe] = (soma[longe] / np.maximum(n[longe], 1)[:, None])
            A[longe, :3] = F[longe]
            im.pixels.foreach_set(A.reshape(-1)); im.pack()
            print("textura do corpo: pele", pele, "pintados", int(longe.sum()), "de", int(usado.sum()))
bpy.ops.wm.save_as_mainfile(filepath=out)
print("ok", out)
