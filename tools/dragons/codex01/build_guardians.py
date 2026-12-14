"""Run from the prior packed V5 in Blender 5.3. Writes a new sibling folder.
Requires the original EG_DIVINE_V3_SOURCE.py.001 helper embedded in V5.
"""
import bpy, math, os
from math import *
from mathutils import Vector
d=bpy.data
t=d.texts['EG_DIVINE_V3_SOURCE.py.001'].as_string()
TAU=2*pi
QUALITY='v5'
def pair(p):
 s=d.scenes['V5 | '+p+' | 60s']
 bpy.context.window.scene=s
 s.frame_set(1)
 r=d.objects[p+' Guardian Rig.001']
 o=d.objects[p+' Guardian - skinned sculpt.001']
 return s,r,o

def interp(a,b,t):return a+(b-a)*t
def link(o):s.collection.objects.link(o);return o
import hashlib
helper = t[t.index('class MeshMaker'):t.index('def create_guardian')]
if hashlib.sha256(helper.encode()).hexdigest() != 'dba3214fb0644d80d305c75d281f31d8953e7f0356a4bbe171daf6277ad7d706':
    raise ValueError("Unexpected V3 mesh helper")
exec(helper)
H=Vector((0,-14,5.7))
hw={'Head':1}

from pathlib import Path
source = Path(d.filepath)
if source.name != 'Divine_Guardians_V5.blend' or d.is_dirty:
    raise ValueError("Open the saved original V5 before running")
if any(m.get('continuous_scutes') for m in d.meshes):
    raise ValueError("Already resurfaced")
output = source.parent / 'Codex01-Dragon' / source.name
output.parent.mkdir(exist_ok=False)
bpy.ops.wm.save_as_mainfile(filepath=str(output))
"""Rebuild the original V5 review skin on a copy in Blender 5.3."""
import bpy
import bmesh
from math import pi, sin, cos, exp
from mathutils import Vector


def resurface(obj, solar):
    mesh = obj.data
    end = 28908 if solar else 32688
    assert not mesh.get("continuous_scutes")
    assert obj.vertex_groups[mesh.vertices[end].groups[0].group].name == "Head"
    rings = [[mesh.vertices[i*32+j].co.copy() for j in range(32)] for i in range(129)]
    bm = bmesh.new()
    bm.from_mesh(mesh)
    old = list(bm.verts)[:end]
    assert all(e.other_vert(v).index < end for v in old for e in v.link_edges)
    bmesh.ops.delete(bm, geom=old, context='VERTS')
    bm.to_mesh(mesh)
    bm.free()
    bm = bmesh.new()
    bm.from_mesh(mesh)
    weights = bm.verts.layers.deform.verify()
    uv = bm.loops.layers.uv.verify()
    bones = [obj.vertex_groups[f"Spine.{i:02d}"].index for i in range(28)]
    rows, sides = (288, 96) if solar else (304, 88)
    prev = None
    for i in range(rows+1):
        u = i/rows
        ring = []
        for j in range(sides):
            # Sweep the row back at each plate tip, keeping the grid monotone.
            a = 2*pi*j/sides
            phase = (j/4 + .5*(i//4)) % 1
            arch = sin(pi*phase)**2
            belly = cos(a) < -.47
            shift = (arch-.5)*1.28*sin(pi*(i%4)/4)**2 if not belly else 0
            v = (i+shift)/rows
            t = v*128
            lo = min(int(t),127)
            w = j*32/sides
            k = int(w)
            def sample(row):
                return row[k].lerp(row[(k+1)%32], w-k)
            point = sample(rings[lo]).lerp(sample(rings[lo+1]), t-lo)
            center = (rings[lo][0]+rings[lo][16]).lerp(
                rings[lo+1][0]+rings[lo+1][16], t-lo)*.5
            radial = point-center
            crest = (0, .34, 1, .72)[i%4]
            relief = crest*(.012 if belly else .014+.048*arch)
            chest = exp(-((v-.13)/.072)**2)
            muscle = chest*(.099 if solar else .038)*(.74-.26*cos(4*a))
            vert = bm.verts.new(center+radial*(1+muscle+relief))
            b = max(0,min(27,v*28-.5))
            n = int(b)
            vert[weights][bones[n]] = 1-(b-n)
            if b>n:
                vert[weights][bones[n+1]] = b-n
            ring.append(vert)
        if not i:
            bm.faces.new(ring[::-1]).material_index = 9
        else:
            for j in range(sides):
                k = (j+1)%sides
                face = bm.faces.new((prev[j], prev[k], ring[k], ring[j]))
                face.smooth = True
                z = cos(2*pi*(j+.5)/sides)
                face.material_index = 2 if z<-.47 else (12 if z>.62 else 9)
                for loop,(x,y) in zip(face.loops, ((j,i-1),(j+1,i-1),(j+1,i),(j,i))):
                    loop[uv].uv = (6*x/sides,22*y/rows)
        prev = ring
    bm.faces.new(prev).material_index = 9
    bm.normal_update()
    bm.to_mesh(mesh)
    bm.free()
    mesh.update()
    mesh["continuous_scutes"] = (rows+1)*sides

def refine(obj, solar):
    mesh = obj.data
    rows, sides = (288,96) if solar else (304,88)
    bm = bmesh.new()
    bm.from_mesh(mesh)
    start = len(bm.verts)-mesh['continuous_scutes']
    bm.verts.ensure_lookup_table()
    for i in range(1,rows):
        for j in range(sides):
            a = 2*pi*j/sides
            if cos(a)<-.47:
                continue
            idx = start+i*sides+j
            v = bm.verts[idx]
            arch = sin(pi*(j/4+.5*(i//4)))**2
            if i%4==3:
                v.co += (bm.verts[idx+sides].co-bm.verts[idx-sides].co)*(.63*(arch-.5))
            if i%4==3:
                edge = bm.edges.get((v,bm.verts[start+i*sides+(j+1)%sides]))
                edge.smooth = False
            if i%4==3:
                center = (bm.verts[start+i*sides].co+bm.verts[start+i*sides+sides//2].co)*.5
                arch = sin(pi*(j/4+.5*(i//4)))**2
                v.co += (v.co-center)*(.009+.017*arch)
    bm.to_mesh(mesh)
    bm.free()
    mesh.update()

def sculpt(p, r, o):
    solar = p == 'Solar'
    M = MeshMaker()
    for v in o.data.vertices:
        bone = o.vertex_groups[v.groups[0].group].name
        x, y, z = v.co-H
        if bone in ('Head','Jaw'):
            if bone == 'Jaw':
                v.co.x *= 1.21 if solar else 1.075
                v.co.z += .055 if solar else .036
            elif z>1.24:
                h = z-1.24
                v.co.y += h*h*(.055 if solar else .265)
                v.co.x *= 1+(.045 if solar else .16)*sin(h*1.52)
            elif -2.8<y<-.96 and abs(x)<1:
                v.co.z += (.1 if solar else .045)*exp(-((y+2.24)/.37)**2)*max(0,min(1,z*3))
        if bone.startswith(('Fore.', 'Hind.')):
            b = r.data.bones[bone]
            axis = b.tail_local-b.head_local
            t = (v.co-b.head_local).dot(axis)/axis.length_squared
            if 'Claw' in bone:
                v.co.z -= .06*max(0,t)**2
            else:
                amp = .11 if solar else .065
                v.co += (v.co-b.head_local-t*axis)*amp*(exp(-((t-.84)/.18)**2)+exp(-((t-.18)/.25)**2))
        if bone.startswith('Whisker'):
            v.co.z += (.14 if solar else .26)*sin(2*y+x)*min(1,max(0,abs(x)-1.1))
    o.data.update()
    for h in (-1,1):
        def stroke(coords, radii, mat, flat=.8):
            ps, rs = curve_points([H+Vector((h*x,y,z)) for x,y,z in coords],radii,4)
            M.tube(ps,rs,[hw]*len(ps),mat,9,flat)
        if solar:
            stroke([(.31,-.24,1.15),(.59,-.12,1.65),(.84,.24,2.15),(.73,.48,2.82),(.49,.37,3.19)],[.26,.22,.16,.084,.002],8)
            stroke([(.54,-.17,1.62),(.98,.07,1.99),(1.5,.65,2.15)],[.17,.105,.003],10)
            stroke([(1.32,-.87,.19),(1.72,-.53,.11),(1.92,.03,.24),(2.31,.81,.41)],[.05,.12,.11,.004],1,.48)
        else:
            stroke([(.34,-.27,1.06),(.57,.18,1.78),(1.03,.89,2.26),(1.12,2.26,2.63),(.73,3.48,3.26),(.35,3.79,3.99)],[.17,.147,.114,.085,.05,.002],8)
            stroke([(.65,-1.02,.27),(.94,-.59,.17),(1.16,.12,.26),(1.43,1.51,.79)],[.03,.073,.091,.002],11,.48)
        for j in range(9 if solar else 15):
            k = j%5
            root = 'Mane.'+('L' if h<0 else 'R')+'.'+str(k)+'.Root'
            b = r.data.bones[root]
            e = b.tail_local
            L = (2.8 if solar else 4.25)+.23*j
            coords = [b.head_local,e,e+Vector((h*(.64+.16*sin(j)),L*.35,.44*sin(j*2))),
                      e+Vector((h*(.83+.27*cos(j)),L*.74,.76*cos(j*.8))),
                      e+Vector((h*(.56+.43*sin(j)),L,.88*sin(j)+.37))]
            ps,rs = curve_points(coords,[.084,.118 if solar else .064,.073 if solar else .043,.035,.001],3)
            ws = []
            for i in range(len(ps)):
                u = min(1,i/6)
                ws.append({root:1-u,root[:-4]+'Tip':u})
            M.tube(ps,rs,ws,[11,4,3][j%3],6,.53)
    for j in range(19 if solar else 23):
        a = j*2.4
        L = (4.4 if solar else 5.75)+.82*sin(3*a)
        base = r.data.bones['TailTuft.0'].head_local
        ps,rs,ws = [],[],[]
        for i in range(15):
            u = i/14
            spread = (.96 if solar else .76)*sin(pi*u*.89)
            x = cos(a+u)*spread+(.23 if solar else .65)*sin(u*6)*u
            z = sin(a+u)*spread+(.32 if solar else .68)*sin(5*u)*u
            ps.append(base+Vector((x,L*u,z)))
            rs.append((.18 if solar else .087)*(.43+sin(pi*u))*(1-u**3)+.002)
            t = min(2,L*u/.85)
            k = min(1,int(t))
            ws.append({f'TailTuft.{k}':1-t+k,f'TailTuft.{k+1}':t-k})
        M.tube(ps,rs,ws,[3,4,11,4][j%4],7,.58)
    return M.object(p+' 01 crown and groom',list(o.data.materials),r)

for p in ['Solar', 'Lunar']:
    s,r,o = pair(p)
    resurface(o,p=='Solar')
    refine(o,p=='Solar')
    a = sculpt(p,r,o)
    e = d.scenes['V5 | Eclipse | 120s']
    ob = a.copy()
    e.collection.objects.link(ob)
    ob.parent = d.objects[p+' Eclipse Rig']
    ob.modifiers[0].object = ob.parent

w = d.scenes['V5 | Web LOD | Eclipse']
bpy.context.window.scene = w
w.frame_set(1)
for p in ['Solar', 'Lunar']:
    for src in (d.objects[p+' Guardian - skinned sculpt.001'], d.objects[p+' 01 crown and groom']):
        if 'sculpt' in src.name:
            ob = d.objects['LOD Eclipse '+src.name]
            ob.data = src.data
        else:
            ob = src.copy()
            w.collection.objects.link(ob)
            ob.name = 'LOD '+src.name
            ob.parent = d.objects[p+' Eclipse Rig']
            ob.modifiers[0].object = ob.parent
        mod = ob.modifiers[0]
        mod.show_viewport = False
        dec = ob.modifiers.new('Web reduction','DECIMATE')
        dec.ratio = .34 if 'sculpt' in src.name else .48
        bpy.context.view_layer.update()
        dg = bpy.context.evaluated_depsgraph_get()
        me = d.meshes.new_from_object(ob.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg)
        ob.modifiers.remove(dec)
        ob.data = me
        mod.show_viewport = True
        for v in me.vertices:
            if len(v.groups)>4:
                groups = sorted([(g.weight,g.group) for g in v.groups], reverse=True)
                for _,k in groups[4:]:
                    ob.vertex_groups[k].remove([v.index])
                total = sum(x for x,_ in groups[:4])
                for x,k in groups[:4]:
                    ob.vertex_groups[k].add([v.index],x/total,'REPLACE')
w.frame_set(481)

bpy.context.window.scene = d.scenes['V5 | Eclipse | 120s']
bpy.ops.file.pack_all()
bpy.ops.wm.save_as_mainfile(filepath=str(output))
