"""The Island asset pipeline. Needs only Blender.

  blender -b --factory-startup -P assets/blender/scripts/build.py -- test      the eleven style-test models: .blend, .glb, renders, contact sheets
  blender -b --factory-startup -P assets/blender/scripts/build.py -- game      every picture the game uses, packed into js/render/art/
  options: --only hut,temple   --samples 48   --part 0/3 (game: render one third of the pictures)   --pack (game: only pack what is rendered)
"""
import bpy, sys, os, json, math, time
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); sys.dont_write_bytecode = True
import kit, models
from kit import Model
ROOT = os.path.abspath(os.path.join(HERE, '..', '..', '..')); A = os.path.join(ROOT, 'assets'); SRC, GLB, OUT = os.path.join(A, 'blender/source'), os.path.join(A, 'models'), os.path.join(A, 'renders')
ART, TMP = os.path.join(ROOT, 'js/render/art'), os.path.join(OUT, '.frames')
PX = 48  # picture pixels per tile; the game draws a tile 16 units wide, so this stays sharp up to 3x


def opt(k, d=None): return ARGS[ARGS.index(k) + 1] if k in ARGS else d


def stage(samples, world=.62, sun=3.1, angle=6):
    s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'; s.cycles.samples = samples; s.cycles.use_denoising = True; s.cycles.max_bounces = 2; s.cycles.use_adaptive_sampling = True; s.cycles.adaptive_threshold = .04; s.cycles.seed = 1; s.render.film_transparent = True; s.view_settings.view_transform = 'Standard'; s.render.image_settings.file_format = 'PNG'; s.render.image_settings.color_mode = 'RGBA'; s.render.use_persistent_data = True; s.render.threads_mode = 'FIXED'; s.render.threads = int(opt('--threads', os.cpu_count()))
    w = bpy.data.worlds.new('Sky'); s.world = w; w.use_nodes = True; b = next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND'); b.inputs[0].default_value = (.72, .84, 1, 1); b.inputs[1].default_value = world
    L = bpy.data.lights.new('Sun', 'SUN'); L.energy = sun; L.color = (1, .93, .8); L.angle = math.radians(angle); o = bpy.data.objects.new('Sun', L); s.collection.objects.link(o)
    from mathutils import Vector
    o.rotation_euler = Vector((.62, .5, -1)).to_track_quat('-Z', 'Y').to_euler(); c = bpy.data.cameras.new('Cam'); c.type = 'ORTHO'; cam = bpy.data.objects.new('Cam', c); s.collection.objects.link(cam); s.camera = cam
    return s, cam, o


def ground(size=30, z=0.0):
    me = bpy.data.meshes.new('Ground'); q = size; me.from_pydata([(-q, -q, z), (q, -q, z), (q, q, z), (-q, q, z)], [], [(0, 1, 2, 3)]); o = bpy.data.objects.new('ShadowCatcher', me); bpy.context.scene.collection.objects.link(o); o.is_shadow_catcher = True; return o


def drop(m):
    for o in m.objs: me = o.data; bpy.data.objects.remove(o); bpy.data.meshes.remove(me)
    bpy.data.objects.remove(m.root)


def read(path):
    im = bpy.data.images.load(path, check_existing=False); im.alpha_mode = 'CHANNEL_PACKED'; a = np.empty(im.size[0] * im.size[1] * 4, np.float32); im.pixels.foreach_get(a); a = a.reshape(im.size[1], im.size[0], 4)[::-1].copy(); bpy.data.images.remove(im); return a


def write(path, a, fmt='PNG', quality=92):
    h, w = a.shape[:2]; im = bpy.data.images.new('out', w, h, alpha=True, float_buffer=False); im.alpha_mode = 'CHANNEL_PACKED'; im.pixels.foreach_set(np.clip(a[::-1], 0, 1).astype(np.float32).ravel()); im.file_format = fmt; im.filepath_raw = path; im.save(quality=quality) if fmt != 'PNG' else im.save(); bpy.data.images.remove(im)


def game_camera(s, cam, w, h, tall, side=1.6):
    """The game's view: looking down at 45 degrees, stretched so that a tile of ground and a tile of height are both 48 pixels."""
    X, up, dn = w / 2 + side, h / 2 + tall, h / 2 + 1.0; W, H = round(2 * X * PX), round((up + dn) * PX); s.render.resolution_x, s.render.resolution_y, s.render.resolution_percentage = W, H, 100
    s.render.pixel_aspect_x, s.render.pixel_aspect_y = math.sqrt(2), 1; cy = (up - dn) / 2  # screen centre, in tiles above the footprint centre
    cam.rotation_euler = (math.radians(45), 0, 0); d = 30; cam.location = (0, cy - d, d); cam.data.clip_end = 100; cam.data.sensor_fit = 'HORIZONTAL'; cam.data.ortho_scale = 2 * X
    return W, H, X, up


# ---------------------------------------------------------------- the style test
def test():
    only = opt('--only'); keys = [k for k in models.TEST if not only or k in only.split(',')]; N = int(opt('--samples', 64)); rep = {}
    for d in (SRC, GLB, OUT): os.makedirs(d, exist_ok=True)
    for key in keys:
        kit.clear(); t = time.time(); w, h, f = models.TEST[key]; m = Model(models.nice(key)); f(m); m.build()
        bpy.ops.wm.save_as_mainfile(filepath=os.path.join(SRC, key + '.blend'), compress=True)
        for b in (os.path.join(SRC, key + '.blend1'),):
            if os.path.exists(b): os.remove(b)
        path = os.path.join(GLB, key + '.glb'); bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', export_apply=True, export_yup=True, export_vertex_color='MATERIAL', export_lights=False, export_cameras=False)
        rep[key] = dict(object=m.name, parts=[o.name for o in m.objs], triangles=m.tris(), materials=len({x.name for o in m.objs for x in o.data.materials}), glb_bytes=os.path.getsize(path), scale_applied=all(tuple(round(q, 6) for q in o.scale) == (1, 1, 1) for o in m.objs), size_tiles=[round(max(o.dimensions[i] for o in m.objs), 2) for i in range(3)])
        s, cam, sun = stage(N); g = ground(z=-.12 if key == 'harbor_pier' else 0); P = [v.co for o in m.objs for v in o.data.vertices]; lo, hi = [min(p[i] for p in P) for i in range(3)], [max(p[i] for p in P) for i in range(3)]; R = max(math.hypot(hi[0] - lo[0], hi[1] - lo[1]), (hi[2] - lo[2]) * 1.15) * .5 + .25; c = [(lo[i] + hi[i]) / 2 for i in range(3)]
        from mathutils import Vector
        for name, az in (('front', -90), ('right', -35), ('back', 90), ('left', -145)):
            el = math.radians(28); a = math.radians(az); d = Vector((math.cos(a) * math.cos(el), math.sin(a) * math.cos(el), math.sin(el))); cam.location = Vector(c) + d * 20; cam.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler(); cam.data.ortho_scale = R * 2.3; s.render.pixel_aspect_x = 1; s.render.resolution_x = s.render.resolution_y = 420; s.render.filepath = os.path.join(OUT, f'{key}_{name}.png')
            if name == 'back': sun.rotation_euler = Vector((-.62, -.5, -1)).to_track_quat('-Z', 'Y').to_euler()
            bpy.ops.render.render(write_still=True); sun.rotation_euler = Vector((.62, .5, -1)).to_track_quat('-Z', 'Y').to_euler()
        game_camera(s, cam, w, h, 3.1, 2.4); s.render.filepath = os.path.join(OUT, f'{key}_game.png'); bpy.ops.render.render(write_still=True); print('MODEL', key, rep[key]['triangles'], 'tris', f'{time.time() - t:.1f}s', flush=True)
    os.makedirs(TMP, exist_ok=True)
    for k, v in rep.items(): json.dump(v, open(os.path.join(TMP, k + '.json'), 'w'))
    if not opt('--threads'): sheets()


def text(a, x, y, t, size=20, col=(.1, .2, .18)):
    import blf
    h, w = a.shape[:2]; im = bpy.data.images.new('txt', w, size * 2, alpha=True, float_buffer=False)
    import imbuf
    b = imbuf.new((w, size * 2)); blf.size(0, size); blf.color(0, 1, 1, 1, 1); blf.position(0, x, size * .6, 0)
    with blf.bind_imbuf(0, b): blf.draw_buffer(0, t)
    p = os.path.join(OUT, '.t.png'); imbuf.write(b, filepath=p); m = read(p)[..., :1]; os.remove(p); bpy.data.images.remove(im); y0 = max(0, y - size); k = min(h - y0, m.shape[0]); a[y0:y0 + k, :, :3] = a[y0:y0 + k, :, :3] * (1 - m[:k]) + np.array(col) * m[:k]


def shade(a):
    """Soften the caught shadow to the strength the game uses, and drop the faint haze around it."""
    dark = (a[..., :3].max(-1) < .1) | (a[..., 3] < .5); k = a[..., 3]; a[..., 3] = np.where(dark, np.clip((k - .09) / .91, 0, 1) * .62, k); a[..., :3] = np.where((dark & (a[..., :3].max(-1) < .1))[..., None], np.array([.07, .11, .1]), a[..., :3]); return a


def over(a, im, x, y):
    h, w = im.shape[:2]; x0, y0 = max(0, x), max(0, y); x1, y1 = min(a.shape[1], x + w), min(a.shape[0], y + h)
    if x1 <= x0 or y1 <= y0: return
    q = im[y0 - y:y1 - y, x0 - x:x1 - x]; k = q[..., 3:4]; a[y0:y1, x0:x1, :3] = a[y0:y1, x0:x1, :3] * (1 - k) + q[..., :3] * k


def sheets():
    rep = {k: json.load(open(os.path.join(TMP, k + '.json'))) for k in models.TEST if os.path.exists(os.path.join(TMP, k + '.json'))}; json.dump(rep, open(os.path.join(OUT, 'report.json'), 'w'), indent=1); keys = list(rep); S = 300; W = 210 + S * 4; rows = []
    for n, part in enumerate([keys[:6], keys[6:]]):
        if not part: continue
        a = np.ones((60 + len(part) * S, W, 4), np.float32); a[..., :3] = (.80, .84, .66)
        for j, t in enumerate(('front', 'right side', 'back', 'left side')): text(a, 210 + j * S + 100, 40, t, 20)
        for i, k in enumerate(part):
            y = 60 + i * S; a[y:y + 2, :, :3] = (.66, .72, .54); text(a, 16, y + S // 2 - 14, k.replace('_', ' '), 24); text(a, 16, y + S // 2 + 14, f"{rep[k]['triangles']} triangles", 17); text(a, 16, y + S // 2 + 38, f"{rep[k]['glb_bytes'] / 1024:.0f} KB .glb", 17)
            for j, v in enumerate(('front', 'right', 'back', 'left')):
                im = read(os.path.join(OUT, f'{k}_{v}.png')); q = im.shape[0]; idx = (np.arange(S) * q / S).astype(int); im2 = im[:q - q % 1]; im2 = im2[idx][:, idx] if q < S else np.stack([np.add.reduceat(np.add.reduceat(im2[..., c], idx, 0), idx, 1) / np.outer(np.diff(np.append(idx, q)), np.diff(np.append(idx, q))) for c in range(4)], -1); over(a, im2, 210 + j * S, y)
        write(os.path.join(OUT, f'contact_sheet_{n + 1}.png'), a)
    ims = [(k, shade(read(os.path.join(OUT, f'{k}_game.png')))) for k in keys]; W = 1400; x = y = 20; H = 0; pos = []
    for k, im in ims:
        al = im[..., 3] > .02; r, c = np.where(al.any(1))[0], np.where(al.any(0))[0]; im = im[r[0]:r[-1] + 1, c[0]:c[-1] + 1]
        if x + im.shape[1] + 20 > W: x = 20; y += H + 46; H = 0
        pos.append((k, im, x, y)); x += im.shape[1] + 36; H = max(H, im.shape[0])
    a = np.ones((y + H + 50, W, 4), np.float32); a[..., :3] = (.60, .72, .38); base = {}
    for k, im, x, y in pos: base[y] = max(base.get(y, 0), im.shape[0])
    for k, im, x, y in pos: over(a, im, x, y + base[y] - im.shape[0]); text(a, x + 4, y + base[y] + 22, k.replace('_', ' '), 17)
    write(os.path.join(OUT, 'contact_sheet_game_view.png'), a); print('SHEETS done')


# ---------------------------------------------------------------- pictures for the game
def game():
    os.makedirs(TMP, exist_ok=True); os.makedirs(ART, exist_ok=True); L = models.every(); only = opt('--only'); i, n = map(int, opt('--part', '0/1').split('/')); N = int(opt('--samples', 40)); kit.clear(); s, cam, sun = stage(N); g = ground(); glass, gem = None, None
    if '--pack' not in ARGS:
        for idx, e in enumerate(L):
            key, w, h, name, f = e[:5]
            if idx % n != i or (only and not any(o in key for o in only.split(','))): continue
            m = Model(name); f(m); m.build(); tall = {'t': 3.2, 'r': 1.2, 'a': 1.4, 'm': 3.0}.get(key[0], 4.6); side = {'t': 1.9, 'b': 2.3}.get(key[0], 1.6)
            if len(e) > 5: m.root.rotation_euler = (0, 0, math.radians(e[5])); tall = 2.2; side = .6
            if key[0] == 'v': tall = 3.6
            g.location.z = -.1 if key[0] in 'sv' else 0; bpy.context.view_layer.update(); W, H, X, up = game_camera(s, cam, w, h, tall, side); f0 = os.path.join(TMP, key.replace('/', '_')); s.render.filepath = f0 + '.png'; bpy.ops.render.render(write_still=True); a = shade(read(f0 + '.png'))
            lit = None; gl = [x for x in bpy.data.materials if x.name.split('#')[0] in ('Glass', 'Ember') and x.users]
            if key[0] == 'b' and gl:  # windows and fires alone, for the night
                bg = next(q for q in s.world.node_tree.nodes if q.type == 'BACKGROUND'); keep = bg.inputs[1].default_value; bg.inputs[1].default_value = 0; sun.hide_render = True; g.hide_render = True
                for x in gl: b = next(q for q in x.node_tree.nodes if q.type == 'BSDF_PRINCIPLED'); b.inputs['Emission Color'].default_value = (1, .62, .22, 1); b.inputs['Emission Strength'].default_value = 1.15
                s.cycles.samples = 24; s.render.filepath = f0 + '_lit.png'; bpy.ops.render.render(write_still=True); q = read(f0 + '_lit.png'); q[..., :3] *= q[..., 3:4]; lum = q[..., :3].max(-1); lit = q; lit[..., 3] = np.clip(lum * 1.3, 0, 1); lit[..., :3] = np.where(lum[..., None] > .01, q[..., :3] / np.maximum(lit[..., 3:4], .01), 0); s.cycles.samples = N; bg.inputs[1].default_value = keep; sun.hide_render = False; g.hide_render = False
                for x in gl: next(q for q in x.node_tree.nodes if q.type == 'BSDF_PRINCIPLED').inputs['Emission Strength'].default_value = 0
            al = a[..., 3] > .03; r, c = np.where(al.any(1))[0], np.where(al.any(0))[0]; r0, r1, c0, c1 = r[0], r[-1] + 1, c[0], c[-1] + 1
            # anchor: buildings at the north-west corner of their footprint, everything else at its centre on the ground
            ax, ay = ((X - w / 2) * PX - c0, (up - h / 2) * PX - r0) if key[0] == 'b' else (X * PX - c0, up * PX - r0); np.savez_compressed(f0 + '.npz', a=(np.clip(a[r0:r1, c0:c1], 0, 1) * 255 + .5).astype(np.uint8), lit=(np.clip(lit[r0:r1, c0:c1], 0, 1) * 255 + .5).astype(np.uint8) if lit is not None else np.zeros(0, np.uint8), an=np.array([ax, ay]), tris=m.tris()); drop(m); print('PIC', key, flush=True)
            for p in (f0 + '.png', f0 + '_lit.png'):
                if os.path.exists(p): os.remove(p)
    if n == 1 or '--pack' in ARGS: pack(L)


def pack(L):
    groups = {'town': 'bsvm', 'land': 'tra'}; man = {'px': PX, 'sheets': {}, 'pics': {}}; tot = 0
    for gname, pre in groups.items():
        I = []
        for e in L:
            if e[0][0] not in pre: continue
            z = np.load(os.path.join(TMP, e[0].replace('/', '_') + '.npz')); I.append((e[0], z['a'], z['an'])); tot += int(z['tris'])
            if z['lit'].size: I.append((e[0] + '/lit', z['lit'], z['an']))
        I.sort(key=lambda q: -q[1].shape[0]); W = 2048; x = y = H = 0; pos = []; seen = {}
        for k, a, an in I:
            b = a.tobytes()
            if b in seen: pos.append((k, *seen[b], an, None)); continue
            h, w = a.shape[:2]
            if x + w + 8 > W: x = 0; y += H + 8; H = 0
            pos.append((k, x, y, w, h, an, a)); seen[b] = (x, y, w, h); x += w + 8; H = max(H, h)
        S = np.zeros((y + H, W, 4), np.float32)
        for k, x, y, w, h, an, a in pos:
            if a is not None: S[y:y + h, x:x + w] = a / 255
            man['pics'][k] = [gname, int(x), int(y), int(w), int(h), round(float(an[0]), 1), round(float(an[1]), 1)]
        write(os.path.join(ART, gname + '.webp'), S, 'WEBP', 90); man['sheets'][gname] = [W, S.shape[0]]; print('SHEET', gname, W, S.shape[0], os.path.getsize(os.path.join(ART, gname + '.webp')) // 1024, 'KB', len(pos), 'pictures')
    open(os.path.join(ART, 'sheet.js'), 'w').write('// Written by assets/blender/scripts/build.py. Each picture: [sheet, x, y, width, height, anchor x, anchor y] in pixels.\nexport const SHEET = ' + json.dumps(man, separators=(',', ':')) + ';\n'); print('TRIANGLES', tot)


ARGS = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else ['test']
{'test': test, 'game': game, 'sheets': sheets}[ARGS[0]]()
