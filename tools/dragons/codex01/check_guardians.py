import bpy
from mathutils.bvhtree import BVHTree
from math import isfinite

d = bpy.data
for scene in d.scenes:
    if not scene.name.startswith("V5 |"):
        continue
    bpy.context.window.scene = scene
    meshes = [ob for ob in scene.objects if ob.type == 'MESH']
    print(scene.name, sum(len(ob.data.loop_triangles) for ob in meshes))
    for ob in meshes:
        rig = ob.modifiers[0].object
        assert rig == ob.parent and rig.type == 'ARMATURE'
        valid = {g.index for g in ob.vertex_groups if g.name in rig.data.bones and rig.data.bones[g.name].use_deform}
        for v in ob.data.vertices:
            assert 1 <= len(v.groups) <= 4
            assert abs(sum(g.weight for g in v.groups if g.group in valid)-1) < .0001
    if 'Eclipse' in scene.name:
        continue
    obj = next(ob for ob in meshes if 'skinned sculpt' in ob.name)
    rig = obj.parent
    original = rig.animation_data.action
    start = len(obj.data.vertices)-obj.data['continuous_scutes']
    faces = [tuple(f.vertices) for f in obj.data.polygons if min(f.vertices)>=start]
    actions = [a for a in d.actions if a.name.startswith(obj.name.split()[0]+' V5 ')]
    assert len(actions)==3
    try:
        for action in actions:
            rig.animation_data.action = action
            assert tuple(action.frame_range)==(1,1801)
            for frame in (1,451,901,1351,1801):
                scene.frame_set(frame)
                dg = bpy.context.evaluated_depsgraph_get()
                data = obj.evaluated_get(dg).data
                points = [v.co.copy() for v in data.vertices]
                assert all(isfinite(v.length_squared) for v in points)
                tree = BVHTree.FromPolygons(points, faces)
                hits = [(a,b) for a,b in tree.overlap(tree) if a<b and set(faces[a]).isdisjoint(faces[b])]
                if hits:
                    print(action.name, frame, len(hits), hits[:2])
                assert not hits
            print(action.name,'ok')
    finally:
        rig.animation_data.action = original
        scene.frame_set(1)
print('PASS')
