"""Builds the car on the home page. python car.py <out.glb>
Every shape is generated here, so there is no third-party model to license."""
import sys, math
import numpy as np
import bpy, bmesh

bpy.ops.wm.read_factory_settings(use_empty=True)
AX = (1.36, -1.30)      # wheel centres, front is +x
R = 0.335
WZ = R

def smooth(xs, ks, vs):
    """Monotone cubic through the control points."""
    ks, vs = np.array(ks, float), np.array(vs, float)
    h, d = np.diff(ks), np.diff(vs) / np.diff(ks)
    m = np.zeros(len(ks)); m[0], m[-1] = d[0], d[-1]
    for i in range(1, len(ks) - 1):
        if d[i-1] * d[i] > 0:
            a, b = 2*h[i] + h[i-1], h[i] + 2*h[i-1]
            m[i] = (a + b) / (a / d[i-1] + b / d[i])
    xs = np.atleast_1d(xs); i = np.clip(np.searchsorted(ks, xs) - 1, 0, len(h) - 1)
    t = (xs - ks[i]) / h[i]
    return (2*t**3-3*t**2+1)*vs[i] + (t**3-2*t**2+t)*h[i]*m[i] + (-2*t**3+3*t**2)*vs[i+1] + (t**3-t**2)*h[i]*m[i+1]

def mat(name):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    return m

def make(name, verts, faces, material, shade=True):
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(map(float, v)) for v in verts], [], faces); me.validate()
    ob = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(ob)
    me.materials.append(mat(material))
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    if shade: me.polygons.foreach_set('use_smooth', [True]*len(me.polygons))
    return ob

def apply(ob):
    bpy.context.view_layer.objects.active = ob
    for m in list(ob.modifiers): bpy.ops.object.modifier_apply(modifier=m.name)

# ---- lower body: rings across the car, lofted nose to tail
L = 2.18
xs = L * np.sin(np.linspace(-math.pi/2, math.pi/2, 150))
half = smooth(xs, [-2.18,-2.12,-1.95,-1.3,-.3,.6,1.36,1.9,2.1,2.18], [.62,.74,.835,.905,.885,.88,.90,.80,.66,.50])
top  = smooth(xs, [-2.18,-2.10,-1.9,-1.35,-.7,.35,.95,1.5,1.95,2.12,2.18], [.80,.93,.975,.985,.955,.93,.905,.835,.725,.64,.54])
bot  = smooth(xs, [-2.18,-2.0,-1.6,0,1.6,2.0,2.18], [.46,.27,.19,.17,.18,.22,.36])
N = 56
rings = []
for x, w, zt, zb in zip(xs, half, top, bot):
    ring = []
    mid = zb + (zt - zb) * .52
    for j in range(N):
        a = -math.pi/2 + math.pi * j / (N - 1)      # -90 bottom centre, +90 top centre
        c, s = math.cos(a), math.sin(a)
        n = 3.4 if s > 0 else 3.0
        y = w * abs(c) ** (2/n)
        if s > 0:
            z = mid + (zt - mid) * s ** (2/n)
            y *= 1 - .075 * s**3
            z += .016 * math.exp(-((y - w*.80)/.09)**2) * (1 if s > .6 else 0)   # soft wing line
        else:
            z = mid - (mid - zb) * abs(s) ** (2/n)
            y *= 1 - .05 * abs(s)**2
        # waistline: a gentle scoop under the shoulder
        y -= .022 * math.exp(-((z - (mid - .06))/.07)**2) * c**.5 if c > 1e-6 else 0
        ring.append((x, y, z))
    rings.append(ring)
verts = [p for r in rings for p in r] + [(x, -y, z) for r in rings for (x, y, z) in r]
M = len(xs) * N
faces = []
for i in range(len(xs) - 1):
    for j in range(N - 1):
        a, b = i*N + j, (i+1)*N + j
        faces += [(a, b, b+1, a+1), (M+a+1, M+b+1, M+b, M+a)]
faces += [tuple(range(N)) + tuple(M + j for j in range(N-2, 0, -1)), tuple((len(xs)-1)*N + j for j in range(N-1, -1, -1)) + tuple(M + (len(xs)-1)*N + j for j in range(1, N-1))]
body = make('body', verts, faces, 'paint')

def cyl(x, y, z, r, depth, seg=72):
    bpy.ops.mesh.primitive_cylinder_add(vertices=seg, radius=r, depth=depth, location=(x, y, z), rotation=(math.pi/2, 0, 0))
    return bpy.context.object

def cut(target, tool, op='DIFFERENCE'):
    m = target.modifiers.new('b', 'BOOLEAN'); m.object = tool; m.operation = op; m.solver = 'EXACT'
    apply(target); bpy.data.objects.remove(tool)

for x in AX:
    for s in (1, -1): cut(body, cyl(x, s*.80, WZ + .015, R + .052, .5))

def box(cx, cy, cz, sx, sy, sz, name='box', material='trim', bevel=0, seg=4, rot=(0,0,0)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=(cx, cy, cz), rotation=rot)
    o = bpy.context.object; o.name = name; o.scale = (sx, sy, sz)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if bevel:
        m = o.modifiers.new('v', 'BEVEL'); m.width = bevel; m.segments = seg; apply(o)
    o.data.materials.clear(); o.data.materials.append(mat(material))
    o.data.polygons.foreach_set('use_smooth', [True]*len(o.data.polygons))
    return o

# cabin opening, grille
cut(body, box(-.28, 0, .92, 2.0, 1.36, .62, bevel=.12))
cut(body, box(2.16, 0, .36, .16, .92, .13, bevel=.04))

# door shut lines
def line(points, w=.006, depth=.03):
    """Thin groove along a polyline drawn on the car's side (x, z)."""
    for s in (1, -1):
        vs, fs = [], []
        for i, (x, z) in enumerate(points):
            p, q = points[max(i-1, 0)], points[min(i+1, len(points)-1)]
            dx, dz = q[0]-p[0], q[1]-p[1]; l = math.hypot(dx, dz); nx, nz = -dz/l*w, dx/l*w
            for yy in (s*.70, s*1.0): vs += [(x+nx, yy, z+nz), (x-nx, yy, z-nz)]
            if i:
                a = 4*i; b = a - 4
                fs += [(b, a, a+1, b+1), (b+2, b+3, a+3, a+2), (b, b+2, a+2, a), (b+1, a+1, a+3, b+3)]
        n = 4*(len(points)-1); fs += [(0, 1, 3, 2), (n, n+2, n+3, n+1)]
        yield make('groove', vs, fs, 'trim', False), s

# ---- cabin: outlines stacked from the waist up to the roof
def outline(t, U=160):
    """Plan-view outline at height t (0 waist, 1 roof edge)."""
    xf = .92 - .92*t - .05*t*t; xr = -1.66 + .62*t + .16*t*t
    w = .755 - .175*t - .02*t*t
    pts = []
    for k in range(U):
        a = 2*math.pi*k/U; c, s = math.cos(a), math.sin(a)
        n = 5.2
        ux = math.copysign(abs(c)**(2/n), c); uy = math.copysign(abs(s)**(2/n), s)
        cx, hx = (xf+xr)/2, (xf-xr)/2
        x = cx + hx*ux
        bow = .06*(1-uy*uy) if ux > 0 else .045*(1-uy*uy)      # screens curve across the car
        pts.append((x + (bow if ux > .5 else -bow if ux < -.5 else 0)*abs(ux)**6, w*uy))
    return pts

z0, z1 = .90, 1.335
def cabin_point(t, k, U, inset=0):
    x, y = outline(t, U)[k]
    return x, y, z0 + (z1 - z0)*t

U = 320
ts = np.concatenate([np.linspace(0, .09, 4), np.linspace(.09, .87, 26)[1:], np.linspace(.87, 1, 5)[1:]])
grid = [[(x, y, z0+(z1-z0)*t) for x, y in outline(t, U)] for t in ts]

def angle_pos(k):  # side of the cabin a column belongs to, and x along it
    return grid[0][k], grid[-1][k]

def is_glass(i, k):
    t = (ts[i] + ts[i+1]) / 2
    if not .09 <= t <= .87: return False
    x, y = [(grid[i][k][q] + grid[i][(k+1) % U][q]) / 2 for q in (0, 1)]
    ref = [(p[0]) for p in grid[i]]; xf, xr = max(ref), min(ref)
    w = max(p[1] for p in grid[i])
    side = abs(y) > w*.93
    if side:
        if x > xf - .20 or x < xr + .26: return False      # A and C pillars
        return True
    return abs(y) < w*.87
shell, glass = [], []
for i in range(len(ts)-1):
    for k in range(U):
        f = (i*U+k, i*U+(k+1) % U, (i+1)*U+(k+1) % U, (i+1)*U+k)
        (glass if is_glass(i, k) else shell).append(f)
cv = [p for r in grid for p in r]
# roof: shrink the last outline to the centre with a crown
base = len(cv); rows = 18
edge = grid[-1]; cx = sum(p[0] for p in edge)/U
for r in range(1, rows):
    q = r/rows
    for x, y, z in edge:
        cv.append((cx + (x-cx)*(1-q), y*(1-q), z1 + .075*(1-(1-q)**2.6)))
cv.append((cx, 0, z1 + .075)); tip = len(cv)-1
for r in range(rows-1):
    a0 = (len(ts)-1)*U if r == 0 else base+(r-1)*U; b0 = base+r*U
    for k in range(U): shell.append((a0+k, a0+(k+1) % U, b0+(k+1) % U, b0+k))
for k in range(U): shell.append((base+(rows-2)*U+k, base+(rows-2)*U+(k+1) % U, tip))
cab = make('cabin', cv, shell, 'paint')
m = cab.modifiers.new('s', 'SOLIDIFY'); m.thickness = .03; m.offset = -1; apply(cab)
gl = make('glass', [(p[0]*.996-.001, p[1]*.988, p[2]) for p in cv], glass, 'glass')

# B pillar: a dark strip lying on the side glass
for s in (1, -1):
    vs, fs = [], []
    for i in range(24):
        t = .08 + .80*i/23; o = [p for p in outline(t, 1600) if p[1] > .5*max(q[1] for q in outline(t, 40))]
        for e in (-.045, .045):
            x = -.50 + e + .04*t; y = min(o, key=lambda p: abs(p[0]-x))[1]
            vs.append((x, s*(y + .003), z0 + (z1-z0)*t))
        if i: fs.append((2*i-2, 2*i-1, 2*i+1, 2*i))
    make('pillar', vs, fs, 'trim')

doors = [(.60,.93),(.66,.78),(.70,.55),(.66,.36),(.52,.27),(0,.255),(-.42,.265),(-.52,.36),(-.55,.55),(-.54,.75),(-.52,.95)]
P = np.array(doors, float); tt = np.linspace(0, len(P)-1, 60)
curve = list(zip(smooth(tt, range(len(P)), P[:,0]), smooth(tt, range(len(P)), P[:,1])))
for g, s in line(curve, .0045): cut(body, g)
# keep the groove shallow: a skin just behind the paint
# handles, sills, lights, mirrors
for s in (1, -1):
    box(-.34, s*.888, .70, .20, .022, .026, 'handle', 'paint', .010)
    box(0.02, s*.80, .185, 1.95, .10, .07, 'sill', 'trim', .03)
    box(.62, s*.86, .985, .13, .20, .115, 'mirror', 'paint', .045, 6, (0, 0, s*.12))
    box(.56, s*.86, .985, .02, .165, .085, 'mirrorglass', 'glass', .008, 3, (0, 0, s*.12))

def patch(name, material, xsign, y0, y1, zc, hgt, lift=.006, taper=.35, n=36):
    """A lamp that follows the bodywork, projected along x on to the nose or tail."""
    deps = bpy.context.evaluated_depsgraph_get(); ev = body.evaluated_get(deps)
    for s in (1, -1):
        vs, fs, ok = [], [], True
        for a in range(n+1):
            y = y0 + (y1-y0)*a/n; e = min(1, 6*min(a, n-a)/n + .25)
            for b in range(9):
                z = zc + hgt*(b/8 - .5)*e*(1 - taper*(1-a/n)) + .05*(a/n)*(1 if xsign > 0 else .2)
                hit, loc, nor, _ = ev.ray_cast((xsign*3, s*y, z), (-xsign, 0, 0))
                if not hit: loc = (vs[-1] if vs else (xsign*2, s*y, z)); nor = (0, 0, 0)
                vs.append(tuple(loc[q] + nor[q]*lift for q in range(3)))
        for a in range(n):
            for b in range(8):
                i = a*9+b; fs.append((i, i+9, i+10, i+1))
        o = make(name, vs, fs, material)
        m = o.modifiers.new('s', 'SOLIDIFY'); m.thickness = .012; apply(o)
patch('head', 'lamp', 1, .36, .82, .575, .12)
patch('tail', 'tail', -1, .10, .80, .74, .055, taper=0)

# underside so the arches are dark inside
box(-.02, 0, .33, 3.7, 1.10, .30, 'floor', 'trim', .06)

# ---- wheels
def wheel(x, s):
    y = s*.80
    prof = [(R*.70,-.105),(R*.90,-.112),(R*.975,-.095),(R,-.06),(R,.06),(R*.975,.095),(R*.90,.112),(R*.70,.105)]
    seg = 72; vs, fs = [], []
    for k in range(seg):
        a = 2*math.pi*k/seg
        for r, o in prof: vs.append((x+r*math.cos(a), y+o, WZ+r*math.sin(a)))
    n = len(prof)
    for k in range(seg):
        for j in range(n):
            a, b = k*n, ((k+1) % seg)*n; fs.append((a+j, b+j, b+(j+1) % n, a+(j+1) % n))
    make('tyre', vs, fs, 'tyre')
    # rim ring, dish and ten spokes
    ring = [(R*.72,.098),(R*.66,.100),(R*.64,.07),(R*.64,-.09),(R*.72,-.09)]
    vs, fs = [], []
    for k in range(seg):
        a = 2*math.pi*k/seg
        for r, o in ring: vs.append((x+r*math.cos(a), y+s*o, WZ+r*math.sin(a)))
    n = len(ring)
    for k in range(seg):
        for j in range(n):
            a, b = k*n, ((k+1) % seg)*n; fs.append((a+j, b+j, b+(j+1) % n, a+(j+1) % n))
    make('rim', vs, fs, 'wheel')
    d = cyl(x, y - s*.02, WZ, R*.63, .02, 48); d.name = 'disc'; d.data.materials.append(mat('trim'))
    for k in range(5):
        for off in (-.13, .13):
            a = 2*math.pi*k/5 + off + math.pi/2; r = R*.39
            o = box(x+r*math.cos(a+ -off*.55), y+s*.073, WZ+r*math.sin(a+ -off*.55), R*.56, .030, .034, 'spoke', 'wheel', .010, 3, (0, -a, 0))
    h = cyl(x, y+s*.076, WZ, R*.17, .035, 40); h.name = 'hub'
    mod = h.modifiers.new('v', 'BEVEL'); mod.width = .008; mod.segments = 3; apply(h)
    h.data.materials.append(mat('wheel')); h.data.polygons.foreach_set('use_smooth', [True]*len(h.data.polygons))
for x in AX:
    for s in (1, -1): wheel(x, s)

# ---- inside
for s in (1, -1):
    box(-.18, s*.35, .56, .54, .50, .17, 'seat', 'seat', .07, 6)
    box(-.45, s*.35, .85, .17, .50, .62, 'seat', 'seat', .075, 6, (0, -.24, 0))
    box(-.545, s*.35, 1.175, .10, .27, .15, 'seat', 'seat', .045, 6, (0, -.2, 0))
    box(.05, s*.70, .74, 1.25, .05, .34, 'doorcard', 'seat', .02)
box(-1.02, 0, .56, .46, 1.18, .18, 'seat', 'seat', .07, 6)
box(-1.30, 0, .82, .16, 1.18, .46, 'seat', 'seat', .07, 6, (0, -.35, 0))
box(.55, 0, .80, .34, 1.36, .24, 'dash', 'seat', .09, 6)
box(-.05, 0, .56, 1.0, .17, .20, 'console', 'seat', .05)
bpy.ops.mesh.primitive_torus_add(major_radius=.165, minor_radius=.017, major_segments=48, minor_segments=12, location=(.30, .35, .90), rotation=(0, 1.15+math.pi/2+math.pi/2, 0))
o = bpy.context.object; o.name = 'steer'; o.data.materials.append(mat('seat')); o.data.polygons.foreach_set('use_smooth', [True]*len(o.data.polygons))
box(.38, .35, .87, .18, .06, .05, 'column', 'seat', .02, 3, (0, .42, 0))

# one mesh per material keeps the page's draw calls low
groups = {}
for o in [o for o in bpy.data.objects if o.type == 'MESH']:
    ms = [m for m in o.data.materials if m]
    if len(set(m.name for m in ms)) != 1:
        keep = ms[0]; o.data.materials.clear(); o.data.materials.append(keep)
        o.data.polygons.foreach_set('material_index', [0]*len(o.data.polygons))
    groups.setdefault(o.data.materials[0].name, []).append(o)
for name, obs in groups.items():
    bpy.ops.object.select_all(action='DESELECT')
    for o in obs: o.select_set(True)
    bpy.context.view_layer.objects.active = obs[0]
    if len(obs) > 1: bpy.ops.object.join()
    obs[0].name = name
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    bpy.context.view_layer.objects.active = obs[0]
    try: bpy.ops.object.shade_smooth_by_angle(angle=math.radians(38))
    except Exception as e: print('smooth', e)
    print(name, len(obs[0].data.polygons))
bpy.ops.export_scene.gltf(filepath=sys.argv[-1], export_format='GLB', export_materials='EXPORT', export_apply=True, export_texcoords=False)
