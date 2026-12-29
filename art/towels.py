"""Renders one towel weave. python towels.py <paint|dry|glass|interior|wheel> <out.png> [samples] [width]
Every loop of pile is real geometry, so the weaves differ the way the cloths do."""
import sys, math
import numpy as np
import bpy
from mathutils import Vector

which, out = sys.argv[1], sys.argv[2]
samples = int(sys.argv[3]) if len(sys.argv) > 3 else 64
width = int(sys.argv[4]) if len(sys.argv) > 4 else 1200
COLOR = {'paint': (.030,.115,.68), 'dry': (.90,.20,.006), 'glass': (.012,.36,.22), 'interior': (.93,.56,.02), 'wheel': (.060,.066,.080)}[which]
rng = np.random.default_rng(4)
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene

# a towel folded in three, seen from the fold. Units are centimetres.
T = {'paint': .22, 'dry': .30, 'glass': .20, 'interior': .16, 'wheel': .20}[which]   # half thickness of the cloth
PILE = {'paint': .34, 'dry': .56, 'glass': .07, 'interior': .13, 'wheel': .20}[which]
GAP = T + PILE*.86
W, D, LAYERS = 15.0, 11.5, 4

def path(n):
    """Centre line of the fold, as (x, z, tangent angle) by arc length."""
    r = GAP; seg = []
    for i in range(LAYERS):
        z = r + i*2*r; d = 1 if i % 2 == 0 else -1
        seg.append(('l', W, z, d))
        if i < LAYERS-1: seg.append(('c', math.pi*r, z, d))
    total = sum(s[1] for s in seg); u = np.linspace(0, total, n)
    X, Z, A = np.zeros(n), np.zeros(n), np.zeros(n); acc = 0
    for kind, ln, z, d in seg:
        m = (u >= acc) & (u <= acc+ln+1e-9); q = u[m]-acc
        if kind == 'l':
            X[m] = (-W/2+q) if d > 0 else (W/2-q); Z[m] = z; A[m] = 0 if d > 0 else math.pi
        else:
            a = q/r; X[m] = d*(W/2 + r*np.sin(a)); Z[m] = z + r - r*np.cos(a); A[m] = a if d > 0 else math.pi - a
        acc += ln
    return u, X, Z, A
U, PX, PZ, PA = path(6000)
LEN = U[-1]

def at(u, v):
    """Point and frame on the cloth. u runs along the fold, v across."""
    x, z = np.interp(u, U, PX), np.interp(u, U, PZ)
    i = np.clip(np.searchsorted(U, u), 0, len(U)-1); a = PA[i]
    level = z/(2*GAP)
    x = x + .22*np.sin(v*.5 + level*1.7) * np.abs(x)/W + .12*np.sin(level*2.3)
    z = z + (.10*np.sin(x*.55 + 1.3) * np.cos(v*.42) + .06*np.sin(v*1.1+x*.3)) * (z/(8*GAP))*1.6
    y = v + .18*np.sin(level*2.9+.6)
    P = np.stack([x, y, z], -1)
    Tn = np.stack([np.cos(a), np.zeros_like(a), np.sin(a)], -1)
    Nn = np.stack([-np.sin(a), np.zeros_like(a), np.cos(a)], -1)
    B = np.broadcast_to(np.array([0, 1., 0]), P.shape)
    return P, Tn, Nn, B

def material(name, col, rough=.75, sheen=.6, vary=.10):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']
    b.inputs['Roughness'].default_value = rough; b.inputs['Sheen Weight'].default_value = sheen; b.inputs['Sheen Roughness'].default_value = .4
    info = nt.nodes.new('ShaderNodeHairInfo'); ramp = nt.nodes.new('ShaderNodeMix'); ramp.data_type = 'RGBA'
    ramp.inputs[6].default_value = (*[c*(1-vary*2.2) for c in col], 1); ramp.inputs[7].default_value = (*[min(1, c*(1+vary*1.2)+.012) for c in col], 1)
    nt.links.new(info.outputs['Random'], ramp.inputs[0]); nt.links.new(ramp.outputs[2], b.inputs['Base Color'])
    return m
cloth = material('cloth', COLOR)

def strands(pts, radius, taper=False):
    """pts: (strand, point, 3)"""
    n, k, _ = pts.shape
    hc = bpy.data.hair_curves.new('pile'); hc.add_curves([k]*n)
    hc.points.foreach_set('position', pts.astype('f').ravel())
    r = np.broadcast_to(radius if np.ndim(radius) else np.full(k, radius), (n, k)).astype('f').copy()
    if taper: r[:, -1] *= .35
    at_ = hc.attributes.get('radius') or hc.attributes.new('radius', 'FLOAT', 'POINT'); at_.data.foreach_set('value', r.ravel())
    try: hc.set_types(type='CATMULL_ROM')
    except Exception as e: print(e)
    o = bpy.data.objects.new('pile', hc); sc.collection.objects.link(o); hc.materials.append(cloth)

def grid_sites(du, dv, jitter):
    uu, vv = np.meshgrid(np.arange(.05, LEN, du), np.arange(-D/2, D/2, dv), indexing='ij')
    vv = vv + (np.arange(uu.shape[0])[:, None] % 2)*dv/2
    uu, vv = uu.ravel(), vv.ravel(); n = len(uu)
    return uu + rng.normal(0, jitter*du, n), np.clip(vv + rng.normal(0, jitter*dv, n), -D/2, D/2), n

def visible(u, v, side):
    """Skip pile that is pressed between layers and never seen."""
    x = np.interp(u, U, PX); z = np.interp(u, U, PZ)
    top = (z > 2*GAP*(LAYERS-1)) & (side > 0 if LAYERS % 2 else side < 0)
    rim = (np.abs(x) > W/2 - 1.6) | (v < -D/2 + 1.6)
    return top | rim

# the woven base
n, m = 700, 60
gu, gv = np.meshgrid(np.linspace(0, LEN, n), np.linspace(-D/2, D/2, m), indexing='ij')
for side in (1, -1):
    P, _, N, _ = at(gu.ravel(), gv.ravel()); P = P + N*side*T*.8
    f = [(i*m+j, (i+1)*m+j, (i+1)*m+j+1, i*m+j+1) for i in range(n-1) for j in range(m-1)]
    me = bpy.data.meshes.new('base'); me.from_pydata(P.tolist(), [], f); o = bpy.data.objects.new('base', me); sc.collection.objects.link(o)
    me.materials.append(cloth); me.polygons.foreach_set('use_smooth', [True]*len(me.polygons))

for side in (1, -1):
    if which in ('paint', 'interior', 'wheel'):
        step, k, rad, lean = {'paint': (.052, 5, .0125, .50), 'interior': (.050, 5, .011, .55), 'wheel': (.105, 9, .021, .3)}[which]
        u, v, c = grid_sites(step, step, .32); keep = visible(u, v, side); u, v = u[keep], v[keep]; c = len(u)
        P, Tn, N, B = at(u, v); N = N*side
        s = np.linspace(0, 1, k)[None, :, None]
        swirl = .6*np.sin(u*.7+v*.4) + .5*np.sin(v*.9-u*.3) + rng.normal(0, .75, c)
        dirn = Tn*np.cos(swirl)[:, None] + B*np.sin(swirl)[:, None]
        ln = PILE*rng.uniform(.75, 1.1, c)[:, None, None]
        if which == 'wheel':        # open terry loops
            a = s*math.pi*1.15
            pts = P[:, None] + N[:, None]*(T*.7 + ln*np.sin(a)*1.0) + dirn[:, None]*(ln*.42*(1-np.cos(a)))
        else:                       # split fibre tips
            pts = P[:, None] + N[:, None]*(T*.7 + ln*(s - .22*s**2)) + dirn[:, None]*(ln*lean*s**1.7)
            pts[:, 1:] += rng.normal(0, .010, (c, k-1, 3))
        strands(pts, rad, which != 'wheel')
    elif which == 'dry':            # fat cords, each one twisted back on itself
        u, v, c = grid_sites(.27, .23, .16); keep = visible(u, v, side); u, v = u[keep], v[keep]; c = len(u)
        P, Tn, N, B = at(u, v); N = N*side; k = 22; s = np.linspace(0, 1, k)[None, :, None]
        tilt = (.9*np.sin(u*.8+v*.5) + rng.normal(0, .55, c)); dirn = Tn*np.cos(tilt)[:, None] + B*np.sin(tilt)[:, None]
        side_v = np.cross(N, dirn); a = s*math.pi*1.08
        ln = PILE*rng.uniform(.88, 1.12, c)[:, None, None]
        core = P[:, None] + N[:, None]*(T*.6 + ln*np.sin(a)*.92) + dirn[:, None]*(ln*.72*(1-np.cos(a)))
        for ply in range(4):
            ph = s*15 + ply*math.pi/2 + rng.uniform(0, 6.28, c)[:, None, None]
            strands(core + side_v[:, None]*(.058*np.cos(ph)) + (N[:, None]*np.cos(a)+dirn[:, None]*np.sin(a))*(.058*np.sin(ph)), .050)
        fz = 14                    # loose filament on the cords
        pick = rng.integers(0, k-1, (c, fz)); base = core[np.arange(c)[:, None], pick].reshape(-1, 3)
        dr = rng.normal(0, 1, base.shape); dr /= np.linalg.norm(dr, axis=1)[:, None]
        q = np.linspace(.06, .155, 4)[None, :, None]; strands(base[:, None] + dr[:, None]*q + rng.normal(0, .008, (len(base), 4, 3)), .005, True)
    else:                           # waffle: walls between square pockets
        cell = .62
        u, v, c = grid_sites(.034, .034, .3); keep = visible(u, v, side); u, v = u[keep], v[keep]; c = len(u)
        P, Tn, N, B = at(u, v); N = N*side
        du, dv = np.abs(((u/cell) % 1)-.5)*2, np.abs(((v/cell) % 1)-.5)*2
        wall = np.maximum(du, dv)**3.2; k = 5; s = np.linspace(0, 1, k)[None, :, None]
        h = (T*.5 + .30*wall)[:, None, None]
        weave = np.where(du > dv, 0, math.pi/2) + rng.normal(0, .25, c); dirn = Tn*np.cos(weave)[:, None] + B*np.sin(weave)[:, None]
        pts = P[:, None] + N[:, None]*(h + .045*np.sin(s*math.pi)) + dirn[:, None]*((s-.5)*.15)
        strands(pts, .021)
        # solid pockets below the yarn
if which == 'glass':
    n, m = 2600, 420
    gu, gv = np.meshgrid(np.linspace(0, LEN, n), np.linspace(-D/2, D/2, m), indexing='ij'); gu, gv = gu.ravel(), gv.ravel()
    for side in (1, -1):
        P, _, N, _ = at(gu, gv); du, dv = np.abs(((gu/.62) % 1)-.5)*2, np.abs(((gv/.62) % 1)-.5)*2
        P = P + N*side*(T*.45 + .30*np.maximum(du, dv)**3.2)[:, None]
        i, j = np.meshgrid(np.arange(n-1), np.arange(m-1), indexing='ij'); q = (i*m+j).ravel()
        f = np.stack([q, q+m, q+m+1, q+1], -1)
        me = bpy.data.meshes.new('w'); me.vertices.add(len(P)); me.vertices.foreach_set('co', P.astype('f').ravel())
        me.loops.add(f.size); me.loops.foreach_set('vertex_index', f.astype('i').ravel()); me.polygons.add(len(f)); me.polygons.foreach_set('loop_start', np.arange(0, f.size, 4, dtype='i'))
        me.update(calc_edges=True); o = bpy.data.objects.new('w', me); sc.collection.objects.link(o); me.materials.append(cloth)

# studio: the towel sits on its own colour
fl = bpy.data.materials.new('floor'); fl.use_nodes = True; b = fl.node_tree.nodes['Principled BSDF']
FLOOR = {'paint': (.045,.145,.74), 'dry': (.90,.24,.02), 'glass': (.02,.42,.27), 'interior': (.90,.50,.03), 'wheel': (.30,.32,.36)}[which]
b.inputs['Base Color'].default_value = (*FLOOR, 1); b.inputs['Roughness'].default_value = .55
bpy.ops.mesh.primitive_plane_add(size=400); bpy.context.object.data.materials.append(fl)
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; bg = w.node_tree.nodes['Background']; bg.inputs[0].default_value = (*[.35+.65*c for c in FLOOR], 1); bg.inputs[1].default_value = .55
for loc, size, e in (((-16, -9, 22), 7, 7600), ((22, -16, 14), 16, 2000), ((4, 26, 14), 14, 3300)):
    l = bpy.data.lights.new('a', 'AREA'); l.size = size; l.energy = e; o = bpy.data.objects.new('a', l); sc.collection.objects.link(o); o.location = loc
    o.rotation_euler = (Vector((0, 0, 1)) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
top = 2*GAP*LAYERS
cam = bpy.data.cameras.new('c'); cam.lens = 72; o = bpy.data.objects.new('c', cam); sc.collection.objects.link(o)
o.location = (17, -29, 19 + top*.5); aim = Vector((-.2, .2, top*.52)); o.rotation_euler = (aim - o.location).to_track_quat('-Z', 'Y').to_euler(); sc.camera = o
cam.dof.use_dof = True; cam.dof.focus_distance = (Vector((3, -4.6, top)) - o.location).length; cam.dof.aperture_fstop = .55
sc.render.engine = 'CYCLES'; sc.cycles.samples = samples; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 5
sc.view_settings.view_transform = 'Standard'; sc.view_settings.look = 'None'
sc.render.resolution_x = width; sc.render.resolution_y = int(width*.75); sc.render.filepath = out
bpy.ops.render.render(write_still=True)
