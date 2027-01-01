"""Small low-poly modelling kit for The Island. Runs inside Blender's Python only.

1 unit = 1 map tile. X runs east, Y runs north (away from the viewer), Z is up, the front of everything faces -Y.
A Part collects faces; each face has a material and a tint, and the tint is stored as a vertex colour (glTF COLOR_0),
so one 'Wood' material can show many boards without any textures.
"""
import bpy, math, random

PALETTE = {  # name: (sRGB hex, roughness, metallic)
    'Wood': ('#b58a58', .85, 0), 'DarkWood': ('#6b4b34', .9, 0), 'PaleWood': ('#d3b27e', .85, 0), 'Thatch': ('#d8b25c', 1, 0), 'Shingle': ('#8d745a', .95, 0),
    'Tile': ('#c2603f', .8, 0), 'Slate': ('#6f8087', .7, 0), 'Stone': ('#beb6a5', .9, 0), 'DarkStone': ('#8d877b', .95, 0), 'Marble': ('#e6e0d0', .6, 0),
    'Brick': ('#b3583f', .9, 0), 'Plaster': ('#ead9b8', .95, 0), 'Glass': ('#3d5561', .25, 0), 'Dark': ('#2a211b', 1, 0), 'Cloth': ('#efe4cb', 1, 0), 'Accent': ('#c94f3d', .9, 0),
    'Teal': ('#2f7d86', .8, 0), 'Gold': ('#e0b04a', .35, .8), 'Iron': ('#5a6066', .5, .7), 'Bronze': ('#7d9a86', .5, .5), 'Water': ('#4fa6b6', .15, 0), 'Ember': ('#f0803a', .6, 0),
    'Leaf': ('#6f9f48', .95, 0), 'Pine': ('#3f7350', .95, 0), 'Jungle': ('#3f8a42', .95, 0), 'Palm': ('#63a048', .9, 0), 'Trunk': ('#7a5c40', 1, 0), 'Fruit': ('#ee8f2f', .6, 0),
    'Fur': ('#26262f', .6, 0), 'Eye': ('#f4cf52', .3, 0), 'Snow': ('#f2f7f8', .9, 0), 'Earth': ('#8d6b48', 1, 0), 'Crate': ('#c19458', .9, 0),
}


def lin(c):
    return c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4


def rgb(h):
    h = h.lstrip('#')
    return tuple(lin(int(h[i:i + 2], 16) / 255) for i in (0, 2, 4))


def material(name, hexcol=None):
    """name may be 'Leaf' or 'Leaf#a0b060' (same surface, other colour)."""
    m = bpy.data.materials.get(name)
    if m:
        return m
    base, _, over = name.partition('#')
    col, rough, metal = PALETTE[base]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    mix = nt.nodes.new('ShaderNodeMix')
    mix.data_type = 'RGBA'
    mix.blend_type = 'MULTIPLY'
    mix.inputs[0].default_value = 1
    vc = nt.nodes.new('ShaderNodeVertexColor')
    vc.layer_name = 'Tint'
    rgba = [s for s in mix.inputs if s.type == 'RGBA']
    nt.links.new(vc.outputs['Color'], rgba[0])
    rgba[1].default_value = (*rgb('#' + over if over else col), 1)
    nt.links.new(next(o for o in mix.outputs if o.type == 'RGBA'), b.inputs['Base Color'])
    m.diffuse_color = (*rgb('#' + over if over else col), 1)
    return m


class Part:
    def __init__(self, name, seed=1):
        self.name, self.v, self.f, self.m, self.t = name, [], [], [], []
        self.r = random.Random(f'{name}{seed}')

    def face(self, pts, mat, tint=1.0):
        i = len(self.v)
        self.v += [tuple(p) for p in pts]
        self.f.append(tuple(range(i, i + len(pts))))
        self.m.append(mat)
        self.t.append(tint)

    def jit(self, a=.12):
        return 1 - a + self.r.random() * a * 1.5

    def box(self, x, y, z, sx, sy, sz, mat, tint=1.0, rot=0.0, skip=''):
        """centre x,y; base z. skip: any of 'bduNSEW' faces left out (b=back)."""
        c, s = math.cos(rot), math.sin(rot)
        P = lambda a, b, h: (x + (a * sx * c - b * sy * s) / 2, y + (a * sx * s + b * sy * c) / 2, z + h * sz)
        Q = {'S': [(-1, -1, 0), (1, -1, 0), (1, -1, 1), (-1, -1, 1)], 'E': [(1, -1, 0), (1, 1, 0), (1, 1, 1), (1, -1, 1)], 'N': [(1, 1, 0), (-1, 1, 0), (-1, 1, 1), (1, 1, 1)],
             'W': [(-1, 1, 0), (-1, -1, 0), (-1, -1, 1), (-1, 1, 1)], 'u': [(-1, -1, 1), (1, -1, 1), (1, 1, 1), (-1, 1, 1)], 'd': [(-1, 1, 0), (1, 1, 0), (1, -1, 0), (-1, -1, 0)]}
        for k, q in Q.items():
            if k not in skip and k != 'd':
                self.face([P(*p) for p in q], mat, tint)

    def beam(self, a, b, r, mat, tint=1.0, n=4, r2=None, cap=True):
        """a round or square bar from a to b"""
        r2 = r if r2 is None else r2
        d = [b[i] - a[i] for i in range(3)]
        L = math.sqrt(sum(q * q for q in d)) or 1
        d = [q / L for q in d]
        u = (0, 0, 1) if abs(d[2]) < .9 else (1, 0, 0)
        cr = lambda p, q: (p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0])
        e = cr(u, d); l = math.sqrt(sum(q * q for q in e)); e = [q / l for q in e]; g = cr(d, e)
        ring = lambda c, R: [tuple(c[i] + (e[i] * math.cos(t) + g[i] * math.sin(t)) * R for i in range(3)) for t in [(k + .5) * 2 * math.pi / n for k in range(n)]]
        A, B = ring(a, r), ring(b, r2)
        for k in range(n):
            j = (k + 1) % n
            if r2 > 1e-4: self.face([A[k], A[j], B[j], B[k]], mat, tint)
            else: self.face([A[k], A[j], b], mat, tint)
        if cap and r2 > 1e-4:
            self.face(B, mat, tint * 1.08)

    def cyl(self, x, y, z0, z1, r0, r1, n, mat, tint=1.0, cap=True, vary=0.0):
        A = [(x + math.cos(t) * r0, y + math.sin(t) * r0, z0) for t in [(k + .5) * 2 * math.pi / n for k in range(n)]]
        B = [(x + math.cos(t) * r1, y + math.sin(t) * r1, z1) for t in [(k + .5) * 2 * math.pi / n for k in range(n)]]
        for k in range(n):
            j = (k + 1) % n
            q = tint * (self.jit(vary) if vary else 1)
            self.face([A[k], A[j], B[j], B[k]] if r1 > 1e-4 else [A[k], A[j], (x, y, z1)], mat, q)
        if cap and r1 > 1e-4:
            self.face(B, mat, tint * 1.06)

    def ball(self, x, y, z, r, mat, tint=1.0, sub=1, squash=1.0, rough=.12, dark=.3, stretch=(1, 1)):
        """a clump: an icosphere pushed about a little, darker underneath"""
        V, F = ico(sub)
        pts = [(x + a * r * stretch[0] * (k := 1 + (self.r.random() - .5) * 2 * rough), y + b * r * stretch[1] * k, z + c * r * squash * k) for a, b, c in V]
        for f in F:
            h = sum(V[i][2] for i in f) / 3
            self.face([pts[i] for i in f], mat, tint * (1 - dark * (1 - h) / 2) * self.jit(.07))

    # --- things houses are made of -------------------------------------------------------------
    def wall(self, x0, y0, x1, y1, z0, z1, mat, style='plank', n=None, tint=1.0):
        """one wall seen from its right-hand side; style plank | course | plain"""
        L = math.hypot(x1 - x0, y1 - y0)
        P = lambda u, z: (x0 + (x1 - x0) * u, y0 + (y1 - y0) * u, z)
        if style == 'plain':
            self.face([P(0, z0), P(1, z0), P(1, z1), P(0, z1)], mat, tint); return
        if style == 'plank':
            n = n or max(3, round(L / .24))
            for i in range(n):
                self.face([P(i / n, z0), P((i + 1) / n, z0), P((i + 1) / n, z1), P(i / n, z1)], mat, tint * self.jit(.16))
            return
        rows = max(2, round((z1 - z0) / .2)); n = n or max(2, round(L / .36))
        for j in range(rows):
            a, b = z0 + (z1 - z0) * j / rows, z0 + (z1 - z0) * (j + 1) / rows
            e = [0] + [(i + (.5 if j % 2 else 0)) / n for i in range(1, n + (0 if j % 2 == 0 else 0))] + [1]
            if j % 2: e = [0] + [(i + .5) / n for i in range(n)] + [1]
            for p, q in zip(e, e[1:]):
                self.face([P(p, a), P(q, a), P(q, b), P(p, b)], mat, tint * self.jit(.2))

    def slope(self, a, b, c, d, mat, rows=5, cols=6, lift=.045, tint=1.0, vary=.16):
        """a roof side: a,b along the eave (left, right), c,d along the ridge (right, left); laid in overlapping courses"""
        mixp = lambda p, q, t: [p[i] + (q[i] - p[i]) * t for i in range(3)]
        for j in range(rows):
            l0, r0, l1, r1 = mixp(a, d, j / rows), mixp(b, c, j / rows), mixp(a, d, (j + 1) / rows), mixp(b, c, (j + 1) / rows)
            k = cols + (j % 2)
            for i in range(k):
                u0, u1 = i / k, (i + 1) / k
                p, q, s, t = mixp(l0, r0, u0), mixp(l0, r0, u1), mixp(l1, r1, u1), mixp(l1, r1, u0)
                up = lift * (1 + self.r.random() * .5); z = tint * self.jit(vary)
                pu, qu = [p[0], p[1], p[2] + up], [q[0], q[1], q[2] + up]
                self.face([pu, qu, s, t], mat, z)
                self.face([p, q, qu, pu], mat, z * .7)

    def roof_x(self, x0, x1, y0, y1, z, rise, mat, over=.14, hip=0.0, rows=5, cols=None, thick=.07):
        """ridge running east-west"""
        ym = (y0 + y1) / 2; x0 -= over; x1 += over; y0 -= over; y1 += over; h = hip; n = cols or max(4, round((x1 - x0) / .5)); s = rise / (ym - y0 - over); T = z + .05 + rise; z += .05 - over * s
        R0, R1 = (x0 + h, ym, T), (x1 - h, ym, T)
        self.slope((x0, y0, z), (x1, y0, z), R1, R0, mat, rows, n)
        self.slope((x1, y1, z), (x0, y1, z), R0, R1, mat, max(2, rows // 2), max(2, n // 2))
        if h > 0:
            self.slope((x1, y0, z), (x1, y1, z), R1, R1, mat, rows, 3); self.slope((x0, y1, z), (x0, y0, z), R0, R0, mat, rows, 3)
        else:
            for x, q in ((x0, -1), (x1, 1)):
                t = [(x, y0, z), (x, y1, z), (x, ym, T)]; self.face(t if q > 0 else t[::-1], mat, .62)
        self.beam(R0, R1, .05, mat, .8)

    def roof_y(self, x0, x1, y0, y1, z, rise, mat, over=.14, rows=5, cols=None):
        """ridge running away from the viewer, so the gable shows"""
        xm = (x0 + x1) / 2; x0 -= over; x1 += over; y0 -= over; y1 += over * .5; n = cols or max(3, round((y1 - y0) / .5)); s = rise / (xm - x0 - over); T = z + .05 + rise; z += .05 - over * s
        self.slope((x0, y1, z), (x0, y0, z), (xm, y0, T), (xm, y1, T), mat, rows, n)
        self.slope((x1, y0, z), (x1, y1, z), (xm, y1, T), (xm, y0, T), mat, rows, n)
        for x in (x0, x1):  # barge boards
            self.beam((x, y0, z), (xm, y0, T), .045, 'DarkWood')
        self.beam((xm, y0, T), (xm, y1, T), .05, mat, .8)

    def window(self, x, y, z, w=.28, h=.32, side='S', frame='DarkWood', shut=None):
        if side == 'S':
            self.box(x, y - .015, z - .04, w + .1, .05, h + .08, frame); self.face([(x - w / 2, y - .048, z), (x + w / 2, y - .048, z), (x + w / 2, y - .048, z + h), (x - w / 2, y - .048, z + h)], 'Glass')
            self.box(x, y - .05, z, .03, .02, h, frame); self.box(x, y - .04, z - .08, w + .16, .1, .04, frame, 1.15)
            if shut:
                for s in (-1, 1): self.box(x + s * (w / 2 + .11), y - .03, z - .02, .14, .05, h + .04, shut, 1 + s * .06)
        else:
            self.box(x + .015, y, z - .04, .05, w + .1, h + .08, frame); self.face([(x + .048, y - w / 2, z), (x + .048, y + w / 2, z), (x + .048, y + w / 2, z + h), (x + .048, y - w / 2, z + h)], 'Glass')

    def door(self, x, y, w=.36, h=.62, mat='DarkWood', frame='DarkWood', z=0.0, step=True):
        self.box(x, y - .02, z, w + .12, .06, h + .07, frame, .8); n = 3
        for i in range(n): self.box(x - w / 2 + (i + .5) * w / n, y - .045, z, w / n, .05, h, mat, self.jit(.14))
        self.box(x + w * .3, y - .08, z + h * .45, .04, .03, .04, 'Gold')
        if step: self.box(x, y - .12, 0, w + .2, .2, .06, 'Stone', 1.05)

    def chimney(self, x, y, z0, z1, mat='Stone', s=.28):
        for a, b, c, d in ((x - s / 2, y - s / 2, x + s / 2, y - s / 2), (x + s / 2, y - s / 2, x + s / 2, y + s / 2)): self.wall(a, b, c, d, z0, z1, mat, 'course', 1)
        self.wall(x + s / 2, y + s / 2, x - s / 2, y + s / 2, z0, z1, mat, 'plain'); self.wall(x - s / 2, y + s / 2, x - s / 2, y - s / 2, z0, z1, mat, 'plain')
        self.box(x, y, z1, s + .08, s + .08, .06, mat, .8); self.box(x, y, z1 + .06, s * .6, s * .6, .02, 'Dark')

    def rocks(self, pts, r=.12, mat='Stone'):
        for x, y in pts: self.ball(x, y, r * .3, r * (.7 + self.r.random() * .6), mat, self.jit(.2), 0, .75, .2)


_ICO = {}


def ico(sub):
    if sub in _ICO:
        return _ICO[sub]
    t = (1 + 5 ** .5) / 2
    V = [(-1, t, 0), (1, t, 0), (-1, -t, 0), (1, -t, 0), (0, -1, t), (0, 1, t), (0, -1, -t), (0, 1, -t), (t, 0, -1), (t, 0, 1), (-t, 0, -1), (-t, 0, 1)]
    nz = lambda v: tuple(c / math.sqrt(sum(q * q for q in v)) for c in v)
    V = [nz(v) for v in V]
    F = [(0, 11, 5), (0, 5, 1), (0, 1, 7), (0, 7, 10), (0, 10, 11), (1, 5, 9), (5, 11, 4), (11, 10, 2), (10, 7, 6), (7, 1, 8), (3, 9, 4), (3, 4, 2), (3, 2, 6), (3, 6, 8), (3, 8, 9), (4, 9, 5), (2, 4, 11), (6, 2, 10), (8, 6, 7), (9, 8, 1)]
    for _ in range(sub):
        c, G = {}, []
        def mid(a, b):
            k = (min(a, b), max(a, b))
            if k not in c:
                V.append(nz([(V[a][i] + V[b][i]) / 2 for i in range(3)])); c[k] = len(V) - 1
            return c[k]
        for a, b, d in F:
            x, y, z = mid(a, b), mid(b, d), mid(d, a); G += [(a, x, z), (b, y, x), (d, z, y), (x, y, z)]
        F = G
    _ICO[sub] = (V, F)
    return V, F


class Model:
    """A named asset: an empty at the ground centre with one mesh object per part."""
    def __init__(self, name, seed=1):
        self.name, self.parts, self.seed = name, [], seed

    def part(self, suffix):
        p = Part(f'{self.name}_{suffix}', self.seed); self.parts.append(p); return p

    def build(self, scale=1.0):
        root = bpy.data.objects.new(self.name, None); root.empty_display_size = .3; bpy.context.scene.collection.objects.link(root); self.objs = []
        for p in self.parts:
            if not p.f: continue
            me = bpy.data.meshes.new(p.name); me.from_pydata([tuple(c * scale for c in v) for v in p.v], [], p.f)
            names = sorted(set(p.m))
            for n in names: me.materials.append(material(n))
            at = me.color_attributes.new('Tint', 'FLOAT_COLOR', 'CORNER'); k = 0
            for poly, m, t in zip(me.polygons, p.m, p.t):
                poly.material_index = names.index(m)
                for _ in poly.loop_indices:
                    t2 = min(1.0, t * .86); at.data[k].color = (t2, t2, t2, 1); k += 1
            me.update(); o = bpy.data.objects.new(p.name, me); bpy.context.scene.collection.objects.link(o); o.parent = root; self.objs.append(o)
        self.root = root
        return self

    def tris(self):
        return sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in self.objs)


def clear():
    bpy.ops.wm.read_factory_settings(use_empty=True)
