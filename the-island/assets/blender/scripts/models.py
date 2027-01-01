"""Every model of The Island. Each function fills a kit.Model; ASSETS says how big its footprint is and which versions exist."""
import math, random
from kit import Model

TAU = math.tau


def house(m, w, h, wall=.95, roof=1.25, mat='Wood', style='plank', rmat='Thatch', gable=False, wins=2, door='DarkWood', shut=None, chim=None, stilts=0, plinth='Stone', storeys=1, dx=0.0, back=True, over=.16, side=True, posts=True, rows=5, inset=.14):
    x0, x1, y0, y1 = -w / 2 + inset, w / 2 - inset, -h / 2 + inset, h / 2 - inset; z = .07 + stilts; W, R, D = m.part('Walls'), m.part('Roof'), m.part('Details'); H = wall * storeys
    if plinth: W.box(0, 0, 0, x1 - x0 + .12, y1 - y0 + .12, z, plinth, .85)
    W.wall(x0, y0, x1, y0, z, z + H, mat, style); W.wall(x1, y0, x1, y1, z, z + H, mat, style, tint=.94); W.wall(x1, y1, x0, y1, z, z + H, mat, 'plain', tint=.8); W.wall(x0, y1, x0, y0, z, z + H, mat, 'plain', tint=.9)
    if posts:
        for x in (x0, x1):
            for y in (y0, y1): D.box(x, y, z, .11, .11, H, 'DarkWood' if style != 'course' else 'DarkStone')
    for s in range(1, storeys): D.box(0, y0 - .02, z + wall * s - .05, x1 - x0 + .06, .07, .09, 'DarkWood' if style != 'course' else 'Marble')
    T = z + H
    if gable:
        n = 6; xm = (x0 + x1) / 2
        for i in range(n):
            a, b = x0 + (x1 - x0) * i / n, x0 + (x1 - x0) * (i + 1) / n; za, zb = (roof * (1 - abs(q - xm) / (x1 - xm)) for q in (a, b)); W.face([(a, y0, T), (b, y0, T), (b, y0, T + zb), (a, y0, T + za)], mat, W.jit(.14))
        W.face([(x1, y1, T), (x0, y1, T), (xm, y1, T + roof)], mat, .8); R.roof_y(x0, x1, y0, y1, T, roof, rmat, over, rows); D.window(xm, y0, T + roof * .18, .26, .28, shut=None)
    else:
        for x, q in ((x0, 1), (x1, -1)):
            ym = (y0 + y1) / 2; t = [(x, y1, T), (x, y0, T), (x, ym, T + roof)]; W.face(t if q > 0 else t[::-1], mat, .86)
        R.roof_x(x0, x1, y0, y1, T, roof, rmat, over, 0, rows)
    if door: D.door(dx, y0, mat=door, z=z - .02)
    for s in range(storeys):
        n = wins // 2
        for i in range(n):
            g = (x1 - .34 - (x0 + .34)); k = .34 + i * ((g / 2 - .28) / max(1, n)) if n > 1 else (x1 - x0) * .2
            for q in (-1, 1): D.window(q * ((x1 - x0) / 2 - k), y0, z + wall * s + wall * .36, shut=shut)
        if s and door: D.window(dx, y0, z + wall * s + wall * .36, shut=shut)
        if side and h > 1.5: D.window(x1, 0, z + wall * s + wall * .36, side='E')
    if chim: D.chimney(x1 - w * .22, y1 - h * .28, T, T + roof + .35, chim)
    return dict(x0=x0, x1=x1, y0=y0, y1=y1, z=z, T=T, W=W, R=R, D=D)


# --- homes ---------------------------------------------------------------------------------------------
def lean(m, w, h, v):
    P = m.part('Frame'); C = m.part('Cover'); col = ['Cloth', 'Palm', 'Cloth', 'Thatch'][v]; x0, x1, y0, y1 = -w / 2 + .2, w / 2 - .2, -h / 2 + .25, h / 2 - .3
    for x in (x0, x1): P.beam((x, y0, 0), (x, y0, .95), .04, 'DarkWood'); P.beam((x, y1, 0), (x, y1, .25), .04, 'DarkWood')
    P.beam((x0 - .12, y0, .95), (x1 + .12, y0, .95), .045, 'Wood'); C.slope((x0 - .12, y1 + .2, .1), (x1 + .12, y1 + .2, .1), (x1 + .12, y0 - .1, 1.02), (x0 - .12, y0 - .1, 1.02), col, 4, 5, .04, vary=.2 if v % 2 else .08)
    C.face([(x1 + .12, y1 + .2, .1), (x0 - .12, y1 + .2, .1), (x0 - .12, y0 - .1, .98), (x1 + .12, y0 - .1, .98)], 'Dark'); P.box(0, 0, .01, x1 - x0, y1 - y0, .05, 'Thatch', .8); P.box(x0 + .4, -.1, .05, .5, .85, .1, 'Teal' if v % 2 else 'Accent', .9); P.box(x1 - .3, y0 + .1, .0, .3, .28, .26, 'Crate')


def hut(m, w, h, v):
    q = house(m, w, h, .88, 1.05, ['Wood', 'PaleWood', 'Wood', 'PaleWood'][v], rmat=['Thatch', 'Thatch#c9a450', 'Thatch#e0bc68', 'Thatch#cfa956'][v], gable=v % 2 == 1, wins=2, plinth='DarkWood', door='DarkWood', rows=4, over=.1); D = q['D']
    D.box(q['x0'] + .25, q['y0'] - .18, 0, .22, .22, .28, 'Crate'); D.cyl(q['x1'] - .22, q['y0'] - .18, 0, .26, .11, .13, 7, 'Tile', .9)
    if v > 1: D.beam((q['x1'] + .05, -.7, 0), (q['x1'] + .02, -.3, .85), .035, 'Wood'); D.beam((q['x1'] + .05, -.45, 0), (q['x1'] + .02, -.15, .85), .035, 'Wood', .8)


def timber(m, w, h, v):
    q = house(m, w, h, .98, 1.45, ['PaleWood', 'PaleWood', 'Wood', 'Wood'][v], rmat=['Tile', 'Tile#9c4f38', 'Shingle', 'Tile#cb7748'][v], gable=v % 2 == 0, wins=4, door=['Teal', 'Accent', 'Leaf', 'DarkWood'][v], shut=['Teal', 'Accent', 'Leaf', 'DarkWood'][v], chim='Stone', rows=6); D = q['D']
    for i in range(3): D.beam((q['x1'] + .1, .3 + i * .02, .09 + i * .13), (q['x1'] + .1, .95, .09 + i * .13), .065, 'Wood', .8 + i * .12, 6)


def cottage(m, w, h, v):
    q = house(m, w, h, .9, 1.0, ['PaleWood', 'Plaster'][v], rmat=['Shingle', 'Shingle#9a8468'][v], wins=4, door=['Leaf', 'Teal'][v], shut=['Leaf', 'Teal'][v], chim='Stone', rows=5); D = q['D']; D.box(0, q['y0'] - .22, .84, 1.0, .5, .06, 'Shingle', .8)
    for x in (-.44, .44): D.box(x, q['y0'] - .4, 0, .07, .07, .84, 'DarkWood')


def row(m, w, h, v):
    a = m.part('Walls'); R = m.part('Roof'); D = m.part('Details'); y0, y1 = -h / 2 + .12, h / 2 - .12; n = 3; W = (w - .16) / n; cols = [['Brick', 'Brick#a14d39', 'Brick#bd6a4a'], ['Brick#a8563f', 'Plaster', 'Brick#b5604a']][v]
    for i in range(n):
        x0 = -w / 2 + .08 + i * W; x1 = x0 + W; H = 1.75 + (i % 2) * .14; a.wall(x0, y0, x1, y0, 0, H, cols[i], 'course' if 'Brick' in cols[i] else 'plank')
        if i == n - 1: a.wall(x1, y0, x1, y1, 0, H, cols[i], 'course', tint=.9)
        a.wall(x1, y1, x0, y1, 0, H, cols[i], 'plain', tint=.8); R.roof_x(x0 + .03, x1 - .03, y0, y1, H, .85, 'Slate' if (i + v) % 2 else 'Tile', .05, rows=5, cols=3); D.box((x0 + x1) / 2, y0 - .02, H - .06, W, .08, .08, 'Marble'); D.door(x0 + W * .28, y0, .28, .58, ['Teal', 'Accent', 'Leaf'][i])
        D.window(x0 + W * .7, y0, .34, .24, .3, frame='Marble'); D.window(x0 + W * .28, y0, 1.1, .22, .32, frame='Marble'); D.window(x0 + W * .7, y0, 1.1, .22, .32, frame='Marble'); D.chimney(x1 - .14, .3, H + .3, H + 1.15, 'Brick', .2)


def stonehouse(m, w, h, v):
    house(m, w, h, 1.15, 1.35, ['Stone', 'Stone#cfc2a4'][v], 'course', ['Slate', 'Tile#a85a40'][v], gable=v == 1, wins=4, door=['Accent', 'Teal'][v], shut=['Accent', 'Teal'][v], chim='DarkStone', rows=6)


def brick(m, w, h, v):
    q = house(m, w, h, .92, 1.15, ['Brick', 'Brick#9e4f3b'][v], 'course', ['Slate', 'Slate#5d6b70'][v], gable=v == 0, wins=4, door=['Teal', 'Leaf'][v], storeys=2, chim='Brick', rows=5); D = q['D']
    for x in (-.42, .42): D.cyl(x, q['y0'] - .28, 0, .78, .06, .05, 6, 'Marble')
    D.box(0, q['y0'] - .2, .78, 1.05, .46, .1, 'Marble')


def manor(m, w, h, v):
    q = house(m, w, h, .98, 1.2, 'Plaster', 'plank', 'Tile#a14a35', wins=6, door='Accent', storeys=2, chim='Brick', rows=6, inset=.3); D, R, W = q['D'], q['R'], q['W']; y = q['y0']
    for x in (-.62, -.22, .22, .62): D.cyl(x, y - .42, 0, 1.0, .075, .06, 7, 'Marble')
    D.box(0, y - .25, 1.0, 1.6, .55, .12, 'Marble'); D.face([(-.85, y - .55, 1.12), (.85, y - .55, 1.12), (0, y - .55, 1.62)], 'Marble', .95); R.slope((-.9, y + .1, 1.1), (-.9, y - .58, 1.1), (0, y - .58, 1.68), (0, y + .1, 1.68), 'Tile#a14a35', 3, 2); R.slope((.9, y - .58, 1.1), (.9, y + .1, 1.1), (0, y + .1, 1.68), (0, y - .58, 1.68), 'Tile#a14a35', 3, 2)
    for x in (-1, 1):
        for i in range(3): D.ball(x * (.95 + i * .32), y - .2, .16, .2, 'Leaf', .9, 0)
    D.chimney(q['x0'] + .5, .3, q['T'] + .2, q['T'] + 1.5, 'Brick')


# --- work -----------------------------------------------------------------------------------------------
def granary(m, w, h, v):
    P = m.part('Stilts'); x0, x1 = -w / 2 + .3, w / 2 - .3; y0, y1 = -h / 2 + .25, h / 2 - .25
    for x in (x0 + .12, 0, x1 - .12):
        for y in (y0 + .1, y1 - .1): P.box(x, y, 0, .13, .13, .42, 'DarkWood'); P.cyl(x, y, .36, .42, .2, .2, 7, 'Stone')
    W = m.part('Walls'); W.box(0, 0, .42, x1 - x0 + .2, y1 - y0 + .2, .08, 'DarkWood')
    for (a, b, c, d) in ((x0, y0, x1, y0), (x1, y0, x1, y1), (x1, y1, x0, y1), (x0, y1, x0, y0)): W.wall(a, b, c, d, .5, 1.25, 'PaleWood')
    R = m.part('Roof'); R.roof_x(x0, x1, y0, y1, 1.25, 1.2, 'Thatch', .22, .45, 5); D = m.part('Details'); D.door(0, y0, .36, .52, 'Wood', z=.5, step=False); D.beam((-.13, y0 - .55, 0), (-.13, y0 - .05, .5), .03, 'Wood'); D.beam((.13, y0 - .55, 0), (.13, y0 - .05, .5), .03, 'Wood')
    for i in range(4): D.beam((-.13, y0 - .46 + i * .12, .09 + i * .12), (.13, y0 - .46 + i * .12, .09 + i * .12), .025, 'Wood')
    for x, y in ((x1 - .1, y0 - .25), (x1 - .38, y0 - .3)): D.ball(x, y, .12, .17, 'Cloth', .92, 0, .9)


def workshop(m, w, h, v):
    q = house(m, w, h, .9, .95, 'Wood', rmat='Shingle', wins=0, door=None, side=True); D = q['D']; y = q['y0']; D.box(-.6, y - .01, .07, 1.1, .05, .72, 'Dark'); D.door(.75, y, mat='Wood'); D.box(-.6, y - .25, .3, 1.15, .3, .07, 'PaleWood')
    for x in (-1.08, -.12): D.box(x, y - .25, 0, .08, .25, .3, 'DarkWood')
    for i in range(4): D.beam((-1.0 + i * .24, y - .04, .5), (-1.0 + i * .24, y - .04, .72), .025, 'Iron')
    D.beam((-1.02, y - .25, .42), (-.4, y - .25, .42), .05, 'PaleWood', 1.1)
    for i in range(5): D.box(1.15, y - .2, .0 + i * .055, .55, .22, .05, 'PaleWood' if i % 2 else 'Wood')


def smithy(m, w, h, v):
    q = house(m, w, h, .95, .9, 'DarkStone', 'course', 'Slate#5e5a57', wins=0, door=None, chim=None); D = q['D']; y = q['y0']; D.box(-.55, y - .01, .07, 1.0, .05, .76, 'Dark'); D.box(-.55, y - .03, .07, .6, .05, .26, 'Ember'); D.ball(-.55, y - .06, .16, .16, 'Ember', 1.1, 0, .6); D.door(.8, y, mat='Iron'); D.chimney(-.55, .25, 1.0, 2.6, 'DarkStone', .46)
    D.box(.18, y - .3, 0, .2, .2, .24, 'Trunk'); D.box(.18, y - .3, .24, .34, .15, .1, 'Iron'); D.beam((.34, y - .3, .31), (.52, y - .3, .31), .05, 'Iron', 1, 4, .01); D.cyl(1.15, y - .2, 0, .26, .15, .16, 8, 'Wood'); D.cyl(1.15, y - .2, .22, .265, .12, .12, 8, 'Water')


def hall(m, w, h, v):
    q = house(m, w, h, 1.15, 1.75, 'Wood', rmat='Tile#a85a3c', gable=False, wins=6, door=None, chim='Stone', rows=7); D, R, W = q['D'], q['R'], q['W']; y = q['y0']; T = q['T']
    for x in (-.95, .95): D.box(x, y - .5, 0, .15, .15, 1.1, 'DarkWood')
    D.face([(-1.05, y - .5, 1.1), (1.05, y - .5, 1.1), (0, y - .5, 2.1)], 'PaleWood', .95); D.beam((-1.05, y - .5, 1.12), (1.05, y - .5, 1.12), .06, 'DarkWood'); D.cyl(0, y - .53, 1.38, 1.4, .0, .0, 3, 'Gold'); D.ball(0, y - .52, 1.45, .13, 'Gold', 1, 0, 1, .02)
    R.slope((-1.2, y + .8, 1.05), (-1.2, y - .62, 1.05), (0, y - .62, 2.25), (0, y + .8, 2.25), 'Tile#a85a3c', 5, 3); R.slope((1.2, y - .62, 1.05), (1.2, y + .8, 1.05), (0, y + .8, 2.25), (0, y - .62, 2.25), 'Tile#a85a3c', 5, 3); D.door(0, y, .56, .8, 'Accent'); D.box(0, y - .42, 0, 2.1, .75, .07, 'Stone'); D.box(0, 0, T + 1.72, .5, .5, .42, 'PaleWood'); R.cyl(0, 0, T + 2.14, T + 2.7, .46, 0, 4, 'Tile#a85a3c')


def market(m, w, h, v):
    G = m.part('Ground'); G.cyl(0, 0, 0, .03, w / 2 - .05, w / 2 - .1, 12, 'PaleWood', .78); S = m.part('Stalls'); A = m.part('Awnings')
    for X, Y, c in ((-.95, .55, 'Accent'), (.95, .6, 'Teal'), (-.9, -.8, 'Gold'), (1.0, -.75, 'Leaf')):
        for a in (-.6, .6):
            S.beam((X + a, Y - .3, 0), (X + a, Y - .3, .78), .03, 'DarkWood'); S.beam((X + a, Y + .3, 0), (X + a, Y + .3, 1.02), .03, 'DarkWood')
        S.box(X, Y - .2, .05, 1.2, .36, .3, 'Wood'); S.box(X, Y - .2, .35, 1.3, .44, .04, 'PaleWood')
        for i in range(5): S.ball(X - .48 + i * .24, Y - .22, .43, .08, ['Fruit', 'Leaf', 'Accent', 'Gold', 'Cloth'][(i + int(X * 3)) % 5], 1, 0, .8)
        n = 7
        for i in range(n):
            a, b = X - .7 + 1.4 * i / n, X - .7 + 1.4 * (i + 1) / n; k = c if i % 2 == 0 else 'Cloth'; A.face([(a, Y - .5, .76), (b, Y - .5, .76), (b, Y + .36, 1.1), (a, Y + .36, 1.1)], k); A.face([(a, Y - .5, .64), (b, Y - .5, .64), (b, Y - .5, .76), (a, Y - .5, .76)], k, .88)


def tower(m, w, h, v):
    F = m.part('Frame'); q = .62
    for x in (-1, 1):
        for y in (-1, 1): F.beam((x * q, y * q, 0), (x * .42, y * .42, 2.5), .06, 'DarkWood')
    for i in range(3):
        a, b, k0, k1 = .1 + i * .78, .1 + (i + 1) * .78, q - i * .065, q - (i + 1) * .065
        for s in (-1, 1): F.beam((-k0 * s, -k0, a), (k1 * s, -k1, b), .03, 'Wood'); F.beam((k0, -k0 * s, a), (k1, k1 * s, b), .03, 'Wood')
    P = m.part('Platform'); P.box(0, 0, 2.5, 1.2, 1.2, .08, 'PaleWood')
    for a, b, c, d in ((-.58, -.58, .58, -.58), (.58, -.58, .58, .58), (.58, .58, -.58, .58), (-.58, .58, -.58, -.58)): P.wall(a, b, c, d, 2.58, 2.9, 'Wood'); P.beam((a, b, 2.58), (a, b, 3.35), .035, 'DarkWood')
    R = m.part('Roof'); R.roof_x(-.58, .58, -.58, .58, 3.35, .62, 'Thatch', .15, .55, 4)
    for s in (-.1, .1): F.beam((s, -.9, 0), (s, -.62, 2.5), .025, 'PaleWood')
    for i in range(9): F.beam((-.1, -.88 + i * .03, .2 + i * .26), (.1, -.88 + i * .03, .2 + i * .26), .02, 'PaleWood')


def school(m, w, h, v):
    q = house(m, w, h, .95, 1.05, 'PaleWood', rmat='Leaf#7c9a74', wins=6, door='Accent', rows=5); D = q['D']; T = q['T'] + .95; D.box(0, 0, T, .46, .46, .1, 'PaleWood')
    for x in (-.18, .18):
        for y in (-.18, .18): D.box(x, y, T + .1, .06, .06, .34, 'PaleWood')
    D.ball(0, 0, T + .26, .12, 'Gold', 1, 0, 1.1, .02); q['R'].cyl(0, 0, T + .44, T + .86, .38, 0, 4, 'Leaf#7c9a74')


def infirmary(m, w, h, v):
    q = house(m, w, h, .98, 1.0, 'Plaster#f0e8d4', rmat='Slate#93a39d', wins=6, door='Teal', rows=5); D = q['D']; y = q['y0'] - .03; D.box(0, y - .02, 1.0, .5, .05, .44, 'Marble'); D.box(0, y - .06, 1.04, .1, .03, .36, 'Leaf#4d8f6c'); D.box(0, y - .06, 1.17, .34, .03, .1, 'Leaf#4d8f6c')
    for x in (-1.3, 1.3): D.ball(x, y - .18, .12, .15, 'Leaf', 1, 0); D.ball(x + .16, y - .2, .18, .06, 'Accent#e98ca0', 1.1, 0)


def kiln(m, w, h, v):
    K = m.part('Dome'); K.cyl(0, .1, 0, .16, .82, .82, 12, 'Stone', .9, vary=.15); prev = (.76, .16)
    for r, z in ((.74, .5), (.6, .86), (.38, 1.12), (.2, 1.24)): K.cyl(0, .1, prev[1], z, prev[0], r, 12, 'Brick#b8684a', cap=False, vary=.18); prev = (r, z)
    K.cyl(0, .1, 1.2, 1.62, .2, .17, 8, 'Brick#a65a40'); K.cyl(0, .1, 1.6, 1.63, .12, .12, 8, 'Dark'); D = m.part('Details'); D.box(0, -.62, .12, .46, .16, .46, 'Stone', .9); D.box(0, -.69, .14, .28, .05, .34, 'Ember')
    for i, (x, y) in enumerate(((-.72, -.72), (-.5, -.84), (.62, -.78), (.82, -.6), (-.86, -.48))): D.cyl(x, y, 0, .14, .07, .12, 7, 'Tile', .9 + i * .05); D.cyl(x, y, .14, .26, .12, .06, 7, 'Tile', .9 + i * .05)


def sawmill(m, w, h, v):
    F = m.part('Frame'); R = m.part('Roof'); D = m.part('Details'); x0, x1, y0, y1 = -w / 2 + .2, w / 2 - .9, -h / 2 + .3, h / 2 - .2
    for x in (x0, (x0 + x1) / 2, x1):
        for y in (y0, y1): F.box(x, y, 0, .12, .12, 1.05, 'DarkWood')
    F.wall(x1, y1, x0, y1, 0, 1.05, 'Wood'); F.wall(x0, y0, x1, y0, 0, .24, 'Wood'); R.roof_x(x0, x1, y0, y1, 1.05, .8, 'Shingle', .2, rows=5); D.box(-.5, -.1, .3, 2.1, .4, .08, 'PaleWood'); D.beam((-1.3, -.1, .5), (.6, -.1, .5), .14, 'Trunk', 1, 7); D.cyl(.1, -.1, .3, .31, 0, 0, 3, 'Iron')
    n = 12; c = (.12, -.3, .55)
    for i in range(n): a, b = i * TAU / n, (i + 1) * TAU / n; D.face([c, (c[0] + math.cos(a) * .36, c[1], c[2] + math.sin(a) * .36), (c[0] + math.cos(b) * .32, c[1], c[2] + math.sin(b) * .32)], 'Iron', 1.25)
    X = x1 + .42
    for i in range(8):
        a = i * TAU / 8; D.beam((X, .1, .62), (X, .1 + math.cos(a) * .62, .62 + math.sin(a) * .62), .03, 'DarkWood'); D.box(X, .1 + math.cos(a) * .6, .57 + math.sin(a) * .6, .34, .1, .1, 'Wood', .9)
    D.beam((x1, .1, .62), (X + .2, .1, .62), .05, 'DarkWood')
    for i in range(3):
        for j in range(3 - i): D.beam((-1.6, y0 - .25 + j * 0 + i * .0, .1 + i * .15), (-.6, y0 - .25, .1 + i * .15), .08, 'Trunk', .9 + i * .1, 6)
    for i in range(5): D.box(.45, y0 - .2, i * .06, .9, .3, .05, 'PaleWood', .9 + (i % 2) * .15)


def mill(m, w, h, v):
    W = m.part('Tower'); n = 8; z = 0
    for i, (r0, r1, z1, c) in enumerate(((1.02, .95, .55, 'Stone'), (.9, .8, 1.15, 'Plaster'), (.8, .72, 1.75, 'Plaster'), (.72, .64, 2.3, 'Plaster'))): W.cyl(0, .1, z, z1, r0, r1, n, c, vary=.1); z = z1
    R = m.part('Cap'); R.cyl(0, .1, 2.3, 2.45, .76, .76, n, 'DarkWood'); R.cyl(0, .1, 2.45, 3.15, .74, 0, n, 'Thatch', vary=.2); D = m.part('Details'); D.door(0, -.93 + .1, .4, .66, 'Accent'); D.window(0, -.72, 1.35, .24, .28); S = m.part('Sails'); c = (0, -.86, 2.3); S.beam((0, -.5, 2.3), (0, -.95, 2.3), .07, 'DarkWood')
    if v == 0: return  # the game turns the sails itself; v=1 gives the whole mill
    for i in range(4):
        a = math.pi / 4 + i * math.pi / 2; ux, uz = math.cos(a), math.sin(a); vx, vz = -uz, ux; P = lambda s, t, d=0: (c[0] + ux * s + vx * t, c[1] - .05 - d, c[2] + uz * s + vz * t); S.beam(c, P(1.45, 0), .035, 'DarkWood')
        for k in range(3): S.face([P(.3 + k * .38, .03), P(.64 + k * .38, .03), P(.64 + k * .38, .36), P(.3 + k * .38, .36)], 'Cloth', .95 + k * .05); S.face([P(.3 + k * .38, .36), P(.64 + k * .38, .36), P(.64 + k * .38, .03), P(.3 + k * .38, .03)], 'Cloth', .8)


def warehouse(m, w, h, v):
    q = house(m, w, h, 1.3, 1.15, 'Wood', rmat='Slate', gable=True, wins=2, door=None, rows=6); D = q['D']; y = q['y0']; D.box(0, y - .03, .07, 1.3, .07, 1.0, 'DarkWood'); [D.box(s * .31, y - .07, .09, .58, .05, .94, 'Accent#9c4a3a', .95 + s * .06) for s in (-1, 1)]; D.beam((0, y, q['T'] + .75), (0, y - .6, q['T'] + .75), .05, 'DarkWood'); D.beam((0, y - .55, q['T'] + .75), (0, y - .55, q['T'] - .1), .015, 'Cloth'); D.box(0, y - .55, q['T'] - .38, .28, .28, .28, 'Crate')
    for x, z in ((1.35, 0), (1.62, 0), (1.48, .28)): D.box(x - .05, y - .22, z, .26, .26, .26, 'Crate', .9 + z)
    for x in (-1.5, -1.2): D.cyl(x, y - .2, 0, .32, .13, .13, 8, 'Wood')


def archive(m, w, h, v):
    q = house(m, w, h, 1.3, .9, 'Stone#d6cbb2', 'course', 'Slate#5f7b80', gable=True, wins=4, door='DarkWood', rows=5); D = q['D']; y = q['y0']
    for x in (-1.1, -.4, .4, 1.1): D.cyl(x, y - .34, .1, 1.3, .1, .08, 8, 'Marble')
    D.box(0, y - .2, 1.3, 2.6, .5, .13, 'Marble'); D.box(0, y - .28, 0, 2.7, .6, .1, 'Marble', .9); D.box(0, y - .46, 1.5, .5, .05, .34, 'Cloth', 1.05); D.box(0, y - .5, 1.5, .03, .03, .34, 'DarkWood')


def counting(m, w, h, v):
    q = house(m, w, h, 1.0, .85, 'Plaster#ecd29a', 'plank', 'Tile#8f4634', wins=4, door='Teal', storeys=2, side=True, rows=5); D = q['D']; y = q['y0']; D.ball(0, y - .1, 1.98, .2, 'Gold', 1, 1, 1, .01); D.beam((-.5, y - .25, .98), (.5, y - .25, .98), .03, 'Gold')
    n = 6
    for i in range(n): D.face([(-.66 + i * .22, y - .5, .86), (-.44 + i * .22, y - .5, .86), (-.44 + i * .22, y, 1.05), (-.66 + i * .22, y, 1.05)], 'Teal' if i % 2 else 'Cloth')


def press(m, w, h, v):
    q = house(m, w, h, 1.0, 1.1, 'Brick#b9684c', 'course', 'Slate', gable=True, wins=4, door='Accent', storeys=2, chim='Brick', rows=5); D = q['D']; y = q['y0']; D.box(0, y - .06, 1.0, 1.5, .05, .2, 'Cloth', 1.05)
    for i in range(6): D.box(-.55 + i * .22, y - .1, 1.06, .13, .02, .08, 'Dark')
    for i in range(3): D.box(1.0, y - .22, i * .09, .42, .3, .08, 'Cloth', .9 + .08 * (i % 2))


def tavern(m, w, h, v):
    q = house(m, w, h, .98, 1.1, 'Plaster', 'plank', 'Tile#b5673c', wins=4, door='Leaf', shut='Leaf', storeys=1, chim='Stone', rows=5); D = q['D']; y = q['y0']
    for x in (-1.72, -.55, .55, 1.72): D.beam((x, y - .03, .1), (x, y - .03, 1.05), .04, 'DarkWood')
    D.beam((.62, y, 1.2), (.62, y - .5, 1.2), .03, 'DarkWood'); D.box(.62, y - .36, .86, .05, .32, .3, 'Gold')
    for x in (-1.15, 1.2): D.cyl(x, y - .32, 0, .26, .05, .05, 6, 'DarkWood'); D.cyl(x, y - .32, .26, .31, .22, .22, 8, 'PaleWood'); D.cyl(x + .3, y - .3, 0, .16, .09, .09, 7, 'Wood')
    for x in (-1.62, -1.45): D.cyl(x + .1, y - .18, 0, .3, .12, .12, 8, 'Wood')


def watch(m, w, h, v):
    q = house(m, w, h, 1.0, .75, 'Stone', 'course', 'Slate', wins=2, door='DarkWood', rows=4); D, W = q['D'], q['W']; W.box(-.95, .15, 0, .9, .9, 2.35, 'Stone', .95); R = q['R']
    for a, b, c, d in ((-1.42, -.32, -.48, -.32), (-.48, -.32, -.48, .62)): W.wall(a, b, c, d, 0, 2.4, 'Stone', 'course')
    R.cyl(-.95, .15, 2.4, 3.05, .78, 0, 4, 'Slate'); D.window(-.95, -.32, 1.72, .22, .34); D.window(-.48, .15, 1.72, .22, .34, 'E'); D.beam((1.15, q['y0'] - .1, 0), (1.15, q['y0'] - .1, .9), .03, 'DarkWood'); D.ball(1.15, q['y0'] - .1, .95, .1, 'Ember', 1.1, 0)


def fort(m, w, h, v):
    W = m.part('Walls'); D = m.part('Details'); x0, x1, y0, y1 = -w / 2 + .35, w / 2 - .35, -h / 2 + .35, h / 2 - .35; H = 1.15; W.face([(x0, y0, .03), (x1, y0, .03), (x1, y1, .03), (x0, y1, .03)], 'Earth')
    for (a, b, c, d) in ((x0, y0, x1, y0), (x1, y0, x1, y1), (x1, y1, x0, y1), (x0, y1, x0, y0)):
        W.wall(a, b, c, d, 0, H, 'Stone', 'course'); L = math.hypot(c - a, d - b); n = round(L / .36)
        W.box((a + c) / 2 * .96, (b + d) / 2 * .95, H - .02, abs(c - a) * .98 + .16, abs(d - b) * .98 + .16, .06, 'DarkStone', 1.05) if False else None
        W.wall(c * .9, d * .9, a * .9, b * .9, 0, H, 'DarkStone', 'plain', tint=.7)
        for i in range(n): t = (i + .5) / n; W.box(a + (c - a) * t * 1, b + (d - b) * t, H, .2, .2, .18, 'Stone', W.jit(.15))
        W.face([(a, b, H), (c, d, H), (c * .9, d * .9, H), (a * .9, b * .9, H)], 'Stone', 1.05)
    for x in (x0, x1):
        for y in (y0, y1):
            W.cyl(x, y, 0, 1.6, .42, .38, 8, 'Stone', vary=.18)
            for i in range(6): W.box(x + math.cos(i * TAU / 6) * .33, y + math.sin(i * TAU / 6) * .33, 1.6, .16, .16, .17, 'Stone', W.jit(.15))
    D.box(0, y0 - .03, 0, .8, .1, .86, 'DarkStone'); D.door(0, y0 - .06, .6, .74, 'Wood', frame='Iron'); D.beam((.0, .2, 0), (0, .2, 2.7), .035, 'DarkWood'); D.face([(0, .2, 2.65), (.75, .2, 2.5), (0, .2, 2.25)], 'Accent'); D.face([(0, .2, 2.25), (.75, .2, 2.5), (0, .2, 2.65)], 'Accent')


def lighthouse(m, w, h, v):
    T = m.part('Tower'); T.cyl(0, 0, 0, .3, .86, .8, 10, 'DarkStone', vary=.15); z, r = .3, .64
    for i in range(6): T.cyl(0, 0, z, z + .52, r, r - .045, 10, 'Accent' if i % 2 else 'Plaster#f4ead6', vary=.06); z += .52; r -= .045
    L = m.part('Lantern'); L.cyl(0, 0, z, z + .1, .56, .56, 10, 'DarkWood'); L.cyl(0, 0, z + .1, z + .56, .28, .28, 8, 'Glass'); L.cyl(0, 0, z + .56, z + .96, .42, 0, 8, 'Tile'); L.ball(0, 0, z + 1.0, .07, 'Gold', 1, 0)
    for i in range(10): a = i * TAU / 10; L.beam((math.cos(a) * .52, math.sin(a) * .52, z + .1), (math.cos(a) * .52, math.sin(a) * .52, z + .3), .018, 'DarkWood')
    D = m.part('Details'); D.door(0, -.7, .36, .6, 'Teal'); D.window(0, -.56, 1.5, .18, .28); D.window(0, -.47, 2.5, .18, .28); D.rocks([(-.7, -.6), (.75, -.55), (.9, .2), (-.9, .3), (.5, -.85)], .2, 'DarkStone')


def temple(m, w, h, v):
    S = m.part('Steps'); W = m.part('Cella'); C = m.part('Columns'); R = m.part('Roof')
    for i in range(3): S.box(0, 0, i * .1, w - .1 - i * .22, h - .1 - i * .22, .1, 'Marble', .86 + i * .06)
    x, y0, y1 = w / 2 - .85, -h / 2 + .95, h / 2 - .6
    for a, b, c, d in ((-x, y0, x, y0), (x, y0, x, y1), (x, y1, -x, y1), (-x, y1, -x, y0)): W.wall(a, b, c, d, .3, 1.35, 'Stone', 'course')
    W.box(0, y0 - .02, .3, .6, .06, .82, 'Dark')
    for i in range(5): X = -w / 2 + .5 + i * (w - 1) / 4; C.cyl(X, -h / 2 + .48, .3, 1.35, .13, .1, 8, 'Marble'); C.box(X, -h / 2 + .48, 1.33, .28, .28, .08, 'Marble'); C.cyl(X, h / 2 - .42, .3, 1.35, .13, .1, 6, 'Marble')
    for s in (-1, 1): C.cyl(s * (w / 2 - .5), 0, .3, 1.35, .13, .1, 8, 'Marble')
    R.box(0, 0, 1.4, w - .55, h - .5, .14, 'Marble', 1.04); yf = -h / 2 + .27; X = w / 2 - .28; R.face([(-X, yf, 1.54), (X, yf, 1.54), (0, yf, 2.2)], 'Marble', .9); R.roof_y(-X + .1, X - .1, yf + .15, h / 2 - .35, 1.52, .6, 'Slate#6f9a94', .1, 5); R.ball(0, yf - .03, 1.75, .14, 'Teal', 1, 1, 1, .01)
    D = m.part('Brazier')
    for s in (-1, 1): D.cyl(s * .8, -h / 2 + .2, .1, .45, .06, .12, 7, 'Bronze'); D.ball(s * .8, -h / 2 + .2, .5, .1, 'Ember', 1.1, 0)


def mission(m, w, h, v):
    q = house(m, w - .7, h - .2, 1.2, 1.35, 'Plaster#f3ebda', 'plank', 'Tile#a05a42', gable=True, wins=2, door='DarkWood', rows=6); D, W, R = q['D'], q['W'], q['R']; x = q['x1'] + .28; y = q['y0'] + .4; W.box(x, y, 0, .74, .74, 2.5, 'Plaster#f3ebda', .96); D.box(x, y - .36, 1.9, .36, .06, .44, 'Dark'); D.ball(x, y - .36, 2.06, .13, 'Gold', 1, 0, 1, .02); R.cyl(x, y, 2.5, 3.35, .62, 0, 4, 'Tile#a05a42'); D.box(x, y, 3.3, .05, .05, .4, 'Gold'); D.box(x, y, 3.5, .24, .05, .05, 'Gold')


def well(m, w, h, v):
    S = m.part('Ring'); n = 10
    for i in range(n):
        a, b = i * TAU / n, (i + 1) * TAU / n
        for z0, z1 in ((0, .2), (.2, .4)): t = S.jit(.2); S.face([(math.cos(a) * .55, math.sin(a) * .55, z0), (math.cos(b) * .55, math.sin(b) * .55, z0), (math.cos(b) * .55, math.sin(b) * .55, z1), (math.cos(a) * .55, math.sin(a) * .55, z1)], 'Stone', t)
        S.face([(math.cos(a) * .55, math.sin(a) * .55, .4), (math.cos(b) * .55, math.sin(b) * .55, .4), (math.cos(b) * .38, math.sin(b) * .38, .4), (math.cos(a) * .38, math.sin(a) * .38, .4)], 'Stone', 1.1); S.face([(math.cos(b) * .38, math.sin(b) * .38, .2), (math.cos(a) * .38, math.sin(a) * .38, .2), (math.cos(a) * .38, math.sin(a) * .38, .4), (math.cos(b) * .38, math.sin(b) * .38, .4)], 'DarkStone', .7)
    S.cyl(0, 0, .18, .22, .39, .39, 10, 'Water'); F = m.part('Frame')
    for x in (-.6, .6): F.box(x, 0, 0, .09, .09, 1.2, 'DarkWood')
    F.beam((-.66, 0, 1.0), (.66, 0, 1.0), .05, 'Wood'); F.beam((0, 0, 1.0), (0, 0, .62), .015, 'Cloth'); F.cyl(0, 0, .46, .64, .09, .12, 7, 'Wood'); m.part('Roof').roof_x(-.6, .6, -.38, .38, 1.2, .42, 'Thatch', .14, rows=3)


def cistern(m, w, h, v):
    C = m.part('Tank'); C.cyl(0, 0, 0, .12, .84, .84, 12, 'Stone', vary=.1); C.cyl(0, 0, .12, .8, .74, .78, 12, 'Tile', .95, cap=False, vary=.1); C.cyl(0, 0, .8, .9, .82, .82, 12, 'Tile#d98560', cap=True); C.cyl(0, 0, .9, .91, .68, .68, 12, 'Water')
    D = m.part('Spout'); D.beam((0, -.7, .5), (0, -1.0, .44), .05, 'Wood'); D.cyl(0, -.95, 0, .2, .13, .15, 8, 'Wood')


def pile(m, w, h, v):
    C = m.part('Goods'); C.cyl(0, 0, 0, .02, .95, .9, 10, 'Earth', .9)
    for x, y, z, s in ((-.55, .35, 0, .6), (.1, .42, 0, .55), (-.5, .35, .6, .42), (-.62, -.38, 0, .42), (-.1, -.45, 0, .36)): C.box(x, y, z, s, s, s, 'Crate', C.jit(.2), C.r.uniform(-.15, .15)); C.box(x, y, z + s * .42, s + .03, s + .03, .06, 'DarkWood', 1, 0)
    for x, y in ((.62, .3), (.68, -.1), (.35, -.45)): C.cyl(x, y, 0, .22, .17, .21, 8, 'Wood'); C.cyl(x, y, .22, .46, .21, .17, 8, 'Wood', 1.08); C.cyl(x, y, .2, .25, .22, .22, 8, 'Iron', cap=False)
    for x, y in ((.05, -.1), (.25, .0)): C.ball(x, y, .15, .2, 'Cloth', .95, 0, .85)


def pyre(m, w, h, v):
    S = m.part('Base'); S.cyl(0, 0, 0, .25, .85, .78, 9, 'Stone', vary=.2); P = m.part('Wood')
    for i in range(9): a = i * TAU / 9; P.beam((math.cos(a) * .62, math.sin(a) * .62, .22), (math.cos(a) * .05, math.sin(a) * .05, 1.75), .055, 'Wood', P.jit(.3), 5)
    P.cyl(0, 0, .25, .95, .42, .1, 7, 'Thatch', vary=.2)


def fountain(m, w, h, v):
    B = m.part('Basin'); n = 10; B.cyl(0, 0, 0, .1, .92, .92, n, 'Stone', .9); B.cyl(0, 0, .1, .36, .8, .82, n, 'Marble', cap=False, vary=.08); B.cyl(0, 0, .36, .37, .82, .82, n, 'Marble'); B.cyl(0, 0, .37, .38, .68, .68, n, 'Water'); C = m.part('Column'); C.cyl(0, 0, .36, .9, .14, .1, 8, 'Marble'); C.cyl(0, 0, .9, 1.02, .12, .4, 8, 'Marble', cap=True); C.cyl(0, 0, 1.02, 1.04, .33, .33, 8, 'Water'); C.cyl(0, 0, 1.02, 1.35, .08, .05, 6, 'Marble'); C.ball(0, 0, 1.42, .1, 'Bronze', 1, 0)
    for i in range(6): a = i * TAU / 6; C.beam((math.cos(a) * .38, math.sin(a) * .38, 1.0), (math.cos(a) * .52, math.sin(a) * .52, .4), .02, 'Water', 1.3, 3)


def person(P, z, mat, k=1.0, arm=None):
    P.cyl(0, 0, z, z + .5 * k, .2 * k, .13 * k, 7, mat); P.cyl(0, 0, z + .5 * k, z + .72 * k, .15 * k, .17 * k, 7, mat); P.cyl(0, 0, z + .72 * k, z + .8 * k, .16 * k, .06 * k, 7, mat); P.ball(0, 0, z + .92 * k, .12 * k, mat, 1.05, 1, 1.1, .03)
    P.beam((-.17 * k, 0, z + .7 * k), (-.23 * k, -.08, z + .38 * k), .05 * k, mat, .95, 5); P.beam((.17 * k, 0, z + .7 * k), (.36 * k, -.06, z + 1.02 * k) if arm else (.23 * k, -.08, z + .38 * k), .05 * k, mat, .95, 5)


def statue(m, w, h, v):
    B = m.part('Plinth'); B.box(0, 0, 0, 1.5, 1.5, .12, 'Stone', .9); B.box(0, 0, .12, 1.15, 1.15, .12, 'Stone'); B.box(0, 0, .24, .74, .74, .66, 'Marble'); B.box(0, 0, .9, .88, .88, .1, 'Marble', 1.05); B.box(0, -.39, .42, .5, .04, .28, 'Bronze'); F = m.part('Figure'); person(F, 1.0, ['Bronze', 'Marble'][v], 1.15, True)
    if v == 0: F.beam((.42, -.07, .98), (.42, -.07, 2.4), .03, 'Bronze')
    D = m.part('Flowers')
    for i in range(7): D.ball(-.55 + i * .18, -.84 + (i % 2) * .06, .06, .07, ['Accent', 'Gold', 'Cloth'][i % 3], 1.1, 0)


def monument(m, w, h, v):
    B = m.part('Base')
    for i in range(3): B.box(0, 0, i * .12, 1.7 - i * .32, 1.7 - i * .32, .12, 'Stone', .88 + i * .06)
    O = m.part('Obelisk'); O.cyl(0, 0, .36, .62, .46, .44, 4, 'Marble'); O.cyl(0, 0, .62, 2.35, .33, .2, 4, 'Marble', .97); O.cyl(0, 0, 2.35, 2.66, .2, 0, 4, 'Gold'); D = m.part('Details'); D.box(0, -.28, .78, .28, .06, .4, 'Bronze')
    for i in range(6): D.ball(-.45 + i * .18, -.8, .05, .07, ['Accent', 'Gold', 'Cloth'][i % 3], 1.1, 0)
    for s in (-1, 1): D.cyl(s * .68, -.68, .0, .34, .05, .1, 6, 'Bronze'); D.ball(s * .68, -.68, .4, .09, 'Ember', 1.15, 0)


# --- the shore. These are drawn in four directions, so they are modelled pointing toward +X (out to sea) --------------------
def plank_deck(P, x0, x1, y0, y1, z, mat='Wood', s=.2):
    n = max(1, round((x1 - x0) / s))
    for i in range(n): a = x0 + (x1 - x0) * i / n; b = x0 + (x1 - x0) * (i + 1) / n - .015; P.box((a + b) / 2, (y0 + y1) / 2 + P.r.uniform(-.02, .02), z, b - a, y1 - y0, .06, mat, P.jit(.2))


def pier(m, w, h, v, L=3.0):
    D = m.part('Deck'); P = m.part('Piles'); plank_deck(D, -.3, L, -.36, .36, .26); n = 5
    for i in range(n):
        x = i * (L - .1) / (n - 1)
        for s in (-.38, .38): P.cyl(x, s, -.3, .44, .06, .05, 6, 'DarkWood')
    for s in (-.3, .3): P.beam((-.3, s, .23), (L, s, .23), .04, 'DarkWood')
    G = m.part('Goods'); G.box(L - .35, .12, .32, .26, .26, .24, 'Crate'); G.cyl(L - .7, .2, .32, .56, .1, .1, 7, 'Wood'); G.beam((L - .1, -.3, .3), (L - .1, -.3, .95), .025, 'DarkWood'); G.ball(L - .1, -.3, .98, .07, 'Ember', 1.1, 0)


def harbor(m, w, h, v):
    Q = m.part('Quay'); L = 3.1
    for x0, x1, y0, y1 in ((-.5, L, -.55, .55), (L - .9, L, -1.5, 1.5)):
        for a, b, c, d in ((x0, y0, x1, y0), (x1, y0, x1, y1), (x1, y1, x0, y1), (x0, y1, x0, y0)): Q.wall(a, b, c, d, -.3, .3, 'Stone', 'course')
        nx, ny = max(2, round((x1 - x0) / .42)), max(2, round((y1 - y0) / .42))
        for i in range(nx):
            for j in range(ny): u0, u1, t0, t1 = x0 + (x1 - x0) * i / nx, x0 + (x1 - x0) * (i + 1) / nx, y0 + (y1 - y0) * j / ny, y0 + (y1 - y0) * (j + 1) / ny; z = .3 + (.004 if x0 > 0 else 0); Q.face([(u0, t0, z), (u1, t0, z), (u1, t1, z), (u0, t1, z)], 'Stone#c9c1b0', Q.jit(.16))
    C = m.part('Crane'); C.box(1.0, .2, .3, .4, .4, .12, 'DarkWood'); C.beam((1.0, .2, .42), (1.0, .2, 1.7), .07, 'DarkWood'); C.beam((1.0, .2, 1.1), (1.85, .2, 1.95), .05, 'Wood'); C.beam((1.0, .2, 1.7), (1.85, .2, 1.95), .02, 'Cloth'); C.beam((1.85, .2, 1.95), (1.85, .2, .95), .015, 'Cloth'); C.box(1.85, .2, .7, .3, .3, .26, 'Crate')
    G = m.part('Goods')
    for x, y, s in ((L - .3, 1.15, .32), (L - .62, 1.2, .26), (L - .3, .8, .26)): G.box(x, y, .3, s, s, s, 'Crate', G.jit(.2))
    for y in (-1.2, -.9): G.cyl(L - .3, y, .3, .6, .12, .12, 8, 'Wood')
    for x, y in ((L - .08, -1.4), (L - .08, 0), (L - .08, 1.4)): G.cyl(x, y, .3, .48, .07, .09, 7, 'Iron')
    G.beam((L - .45, -.2, .3), (L - .45, -.2, 1.3), .035, 'Iron'); G.ball(L - .45, -.2, 1.36, .1, 'Gold', 1.1, 0)


def hull(P, L, B, H, mat, z=0.0, n=8, rim='DarkWood', inside=True):
    sec = []
    for i in range(n + 1):
        t = i / n * 2 - 1; b = B * max(0.0, 1 - abs(t) ** 2.6); k = H * (1 + .35 * t * t); x = t * L / 2; sec.append([(x * .8, 0, z), (x * .94, -b * .72, z + k * .45), (x, -b, z + k), (x, b, z + k), (x * .94, b * .72, z + k * .45)])
    for a, b in zip(sec, sec[1:]):
        for j, t in ((0, .72), (1, 1)): P.face([a[j], a[j + 1], b[j + 1], b[j]][::-1], mat, t * P.jit(.1))
        for j, t in ((3, .9), (4, .7)): P.face([a[j], a[(j + 1) % 5], b[(j + 1) % 5], b[j]][::-1], mat, t)
        P.beam(a[2], b[2], .035, rim, 1, 4, cap=False); P.beam(a[3], b[3], .035, rim, 1, 4, cap=False)
        if inside: f = lambda q, s: (q[2][0] * .95, q[2][1] * .8 * s, z + H * .5); P.face([f(a, 1), f(b, 1), f(b, -1), f(a, -1)], mat, .62)
        if inside: P.face([a[3], b[3], f(b, -1), f(a, -1)][::-1], mat, .8); P.face([a[2], b[2], f(b, 1), f(a, 1)], mat, .7)


def boat(m, w, h, v):
    H = m.part('Hull'); hull(H, 1.9, .42, .34, ['Wood', 'Teal', 'Accent#b5553f'][v]); D = m.part('Gear')
    for x in (-.4, .3): D.box(x, 0, .22, .16, .68, .05, 'PaleWood')
    if v < 2: D.beam((.1, 0, .15), (.1, 0, 1.75), .035, 'DarkWood'); D.beam((.1, 0, .5), (-.75, .05, .5), .025, 'DarkWood'); S = m.part('Sail'); a, b, c = (.06, 0, 1.68), (.06, 0, .55), (-.72, .1, .55); [S.face([a, b, c] if s else [a, c, b], 'Cloth', .98 - .1 * s) for s in (0, 1)]
    D.beam((-.5, -.5, .4), (.25, .1, .36), .02, 'PaleWood'); D.ball(.55, 0, .26, .14, 'Jungle#5b7f78', 1, 0, .6)
    for i in range(4): D.ball(-.15 + i * .08, -.05 + (i % 2) * .12, .24, .06, 'Iron#9fb4bc', 1.1, 0, .6)


def shipyard(m, w, h, v):
    S = m.part('Slip'); plank_deck(S, -.4, 3.6, -.75, .75, .04, 'Wood', .25); H = m.part('Hull'); hull(H, 2.9, .6, .62, 'PaleWood', .28); H2 = m.part('Ribs')
    for i in range(6):
        x = -1.1 + i * .45
        for s in (-1, 1): H2.beam((x, s * .55, .9), (x, s * .62, 1.25), .03, 'Wood')
    for p in (H, H2): p.v = [(a + 1.75, b, c) for a, b, c in p.v]
    F = m.part('Scaffold')
    for x in (.3, 1.7, 3.1):
        for s in (-.95, .95): F.beam((x, s, 0), (x, s, 1.5), .04, 'DarkWood')
    for s in (-.95, .95): F.beam((.1, s, .95), (3.3, s, .95), .035, 'Wood'); F.beam((.1, s, 1.45), (3.3, s, 1.45), .03, 'Wood')
    for i in range(4): F.box(-.2, -1.05 + .0, i * .07, .9, .3, .06, 'PaleWood', .9 + .12 * (i % 2))


def ship(m, w, h, v, yard=False):
    H = m.part('Hull'); hull(H, 4.2, .72, .78, 'Wood', 0, 10); H.box(-1.45, 0, .7, .8, .95, .36, 'Wood', .95); H.box(-1.45, 0, 1.06, .9, 1.05, .05, 'PaleWood'); R = m.part('Rigging'); S = m.part('Sails')
    for x, z, b in ((.9, 2.7, .62), (-.35, 3.15, .72)):
        R.beam((x, 0, .3), (x, 0, z), .06, 'DarkWood', 1, 6, .035)
        for k in (1, .52):
            zt = .9 + (z - 1.0) * k; zb = zt - (z - 1.0) * .44; R.beam((x, -b, zt), (x, b, zt), .03, 'DarkWood')
            for i in range(4): y0, y1 = -b + 2 * b * i / 4, -b + 2 * b * (i + 1) / 4; bl = lambda y: .16 * (1 - (y / b) ** 2); S.face([(x + bl(y0), y0, zb), (x + bl(y1), y1, zb), (x + .02, y1, zt), (x + .02, y0, zt)], 'Cloth', S.jit(.05)); S.face([(x + .02, y0, zt), (x + .02, y1, zt), (x + bl(y1), y1, zb), (x + bl(y0), y0, zb)], 'Cloth', .85)
    R.beam((1.9, 0, .95), (2.7, 0, 1.25), .04, 'DarkWood'); [S.face(f, 'Cloth', .95) for f in ([(2.6, 0, 1.2), (.95, 0, 2.5), (1.3, 0, 1.1)], [(1.3, 0, 1.1), (.95, 0, 2.5), (2.6, 0, 1.2)])]; R.face([(-.35, 0, 3.15), (-.85, 0, 3.05), (-.35, 0, 2.92)], 'Accent'); R.face([(-.35, 0, 2.92), (-.85, 0, 3.05), (-.35, 0, 3.15)], 'Accent')


# --- growing things. v picks the shape, season the colour -------------------------------------------------------------------
LEAF = {'broad': [['#8cbf52', '#79b04a', '#98c45e', '#82b455'], ['#68a546', '#5f9c42', '#73ab4a', '#629f4c'], ['#e0952f', '#d06c30', '#e6b03c', '#c67f33'], ['#97956a', '#8a8a62', '#a19b68', '#868a5f']],
        'jungle': [['#479a46', '#3f9044', '#53a04a', '#378a4a'], ['#3c8c41', '#36843f', '#479444', '#307c46'], ['#54903f', '#4e8a3b', '#609240', '#448440'], ['#437f48', '#3d7744', '#4d8450', '#387246']], 'pine': [['#4a8660', '#427a56'], ['#427c54', '#3b714b'], ['#497e54', '#417450'], ['#507b66', '#4a745f']], 'palm': [['#6fb04e', '#5fa248', '#7ab654', '#67a556']] * 4, 'fruit': [['#6cb052', '#76b652', '#63a956', '#7db65a']] * 3 + [['#829659'] * 4], 'berry': [['#5c9a50', '#689f50', '#549149', '#6fa656']] * 4}


def tree(m, k, v, s, full=1):
    col = 'Leaf' + LEAF[k][s][v % len(LEAF[k][s])]; T, L = m.part('Trunk'), m.part('Leaves'); r = random.Random(f'{k}{v}')
    if k == 'broad':
        T.beam((0, 0, 0), (.04, .02, 1.05), .14, 'Trunk', 1, 6, .08); T.beam((.02, 0, .7), (.38, -.05, 1.25), .05, 'Trunk', .9, 4, .03); z = 1.55
        for i in range(6): a = i * TAU / 6 + v; L.ball(math.cos(a) * .42, math.sin(a) * .36, z - .12 + r.random() * .22, .4 + r.random() * .1, col, .94 + r.random() * .12, 1, .85)
        L.ball(0, 0, z + .42, .5, col, 1.1, 1, .85); L.ball(.05, -.05, z, .52, col, 1, 1)
    if k == 'jungle':
        T.beam((0, 0, 0), (0, .05, 1.7), .13, 'Trunk', .9, 6, .09)
        for i in range(5): a = i * TAU / 5; T.beam((math.cos(a) * .32, math.sin(a) * .28, 0), (0, 0, .55), .07, 'Trunk', .85, 4, .04)
        for x, y, z, q in ((-.5, .05, 1.72, .46), (.52, 0, 1.82, .48), (0, -.3, 1.65, .42), (0, .25, 2.15, .55), (-.22, -.05, 2.35, .5), (.28, -.05, 2.3, .5)): L.ball(x + r.uniform(-.08, .08), y, z, q, col, .92 + r.random() * .14, 1, .78)
        for i in range(5): x = -.6 + i * .3; L.beam((x, -.3, 1.6), (x + .03, -.33, 1.0 + r.random() * .3), .018, 'Leaf#2f6d3c', .9, 3)
    if k == 'pine':
        T.beam((0, 0, 0), (0, 0, .6), .1, 'Trunk', 1, 6, .07); H = 2.5 + (v % 4) * .12; n = 5
        for i in range(n):
            z0 = .38 + i * (H - .7) / n; R = .74 - i * .125; z1 = z0 + .75; e = 9; rot = r.random()
            for j in range(e):
                a, b = (j + rot) * TAU / e, (j + 1 + rot) * TAU / e; c = (a + b) / 2; A, B, C = (math.cos(a) * R * .84, math.sin(a) * R * .84, z0 + .06), (math.cos(b) * R * .84, math.sin(b) * R * .84, z0 + .06), (math.cos(c) * R, math.sin(c) * R, z0 - .06); t = L.jit(.12) * (.84 + i * .05)
                L.face([A, C, (0, 0, z1)], col, t); L.face([C, B, (0, 0, z1)], col, t * .94)
                if s == 3: P = lambda q, f: (q[0] * f, q[1] * f, z1 + (q[2] - z1) * f + .03); L.face([P(A, .72), P(C, .7), (0, 0, z1 + .03)], 'Snow', 1.1); L.face([P(C, .7), P(B, .72), (0, 0, z1 + .03)], 'Snow', 1.04)
    if k == 'palm':
        lx = (v - 1.5) * .22; p = (0, 0, 0)
        for i in range(5): t = (i + 1) / 5; q = (lx * t * t, 0, 1.95 * t); T.beam(p, q, .1 - i * .008, 'Trunk#a5835a', 1 if i % 2 else .88, 6, .085 - i * .008); p = q
        n = 9
        for i in range(n):
            a = i * TAU / n + v * .4; R = .98 + r.random() * .16; c, s2 = math.cos(a), math.sin(a); pts = [(0, .02), (.35, .2), (.7, .1), (1, -.26)]; wd = [.04, .15, .13, .0]; t = L.jit(.2)
            for (u0, h0), (u1, h1), w0, w1 in zip(pts, pts[1:], wd, wd[1:]):
                for sd in (-1, 1):
                    P = lambda u, hh, ww: (p[0] + c * R * u - s2 * ww, s2 * R * u + c * ww, p[2] + hh * R); A, B, C, D = P(u0, h0, 0), P(u1, h1, 0), P(u1, h1 - .07, sd * w1), P(u0, h0 - .07, sd * w0); f = [A, B, C, D]; L.face(f if sd < 0 else f[::-1], col, t * (1.08 if sd > 0 else .9)); L.face(f[::-1] if sd < 0 else f, col, t * .62)
        if full:
            for i in range(3): L.ball(p[0] - .1 + i * .1, -.1, p[2] - .08, .08, 'Trunk#6b4a2a', 1, 0)
    if k == 'fruit':
        T.beam((0, 0, 0), (0, 0, .85), .11, 'Trunk', 1, 6, .08)
        for i in range(5): a = i * TAU / 5 + v; L.ball(math.cos(a) * .34, math.sin(a) * .3, 1.12 + r.random() * .15, .36, col, 1, 1, .9)
        L.ball(0, 0, 1.45, .42, col, 1.08, 1, .85); L.ball(0, 0, 1.15, .42, col, 1, 1)
        if full:
            for i in range(12): a = math.pi + r.random() * math.pi; h = r.uniform(-.25, .5); q = .66 * math.cos(h * .9); L.ball(math.cos(a) * q, math.sin(a) * q * .92, 1.22 + h * .6, .075, 'Fruit' if i % 3 else 'Accent', 1.1, 0)
    if k == 'berry':
        for i in range(4): a = i * TAU / 4 + v; L.ball(math.cos(a) * .2, math.sin(a) * .16, .2 + r.random() * .06, .24, col, 1, 1, .85)
        L.ball(0, 0, .33, .24, col, 1.08, 1)
        if full:
            for i in range(9): a = math.pi + r.random() * math.pi; h = r.uniform(.1, .45); L.ball(math.cos(a) * .36, math.sin(a) * .32, h, .055, 'Accent' if v % 2 else 'Accent#6b46ac', 1.1, 0)


def rockpile(m, k, v, full=1):
    P = m.part('Rocks'); c = {'stone': 'Stone#b0aca0', 'clay': 'Stone#bd7a52', 'iron': 'Stone#9a6150'}[k]
    if full: P.ball(.16, .08, .24, .42, c, 1, 1, .95 + v * .08, .2)
    P.ball(-.3, -.06, .12, .3, c, .95, 1, .75, .2); P.ball(.34, -.24, .08, .24, c, 1.02, 0, .8, .15)
    if k == 'iron':
        for i in range(5): P.ball(-.3 + i * .15, -.2 - .05 * (i % 2), .22 + .08 * (i % 3), .06, 'Ember', .9, 0)


# --- animals ---------------------------------------------------------------------------------------------------------------
def panther(m, w, h, v):
    """v 0-3: one stride of the walk. Faces +X."""
    B = m.part('Body'); B.ball(.02, 0, .42, .2, 'Fur', 1.25, 1, .88, .02, .3, (1.9, .78)); B.ball(.34, 0, .46, .19, 'Fur', 1.3, 1, .95, .02, .3, (1, .85)); B.ball(-.34, 0, .44, .19, 'Fur', 1.2, 1, .95, .02, .3, (1, .85)); H = m.part('Head')
    B.beam((.42, 0, .5), (.64, 0, .58), .12, 'Fur', 1.3, 7, .1); H.ball(.72, 0, .6, .14, 'Fur', 1.5, 1, .9, .02, .25, (1.05, .9)); H.ball(.84, 0, .56, .075, 'Fur', 1.6, 0, .8, .02)
    for s in (-1, 1): H.cyl(.68, s * .08, .69, .79, .045, 0, 4, 'Fur', 1.5); H.ball(.815, s * .07, .635, .024, 'Eye', 1.15, 0)
    L = m.part('Legs'); ph = v * TAU / 4
    for i, (x, y) in enumerate(((.38, -.1), (.38, .1), (-.38, -.1), (-.38, .1))):
        a = math.sin(ph + (math.pi if i in (1, 2) else 0)) * .2; lift = max(0, math.cos(ph + (math.pi if i in (1, 2) else 0))) * .05; k = (x + a * .45 + (.05 if i > 1 else .02), y, .2 + lift); f = (x + a, y, .03 + lift); L.beam((x, y, .42), k, .07, 'Fur', 1.2, 6, .05); L.beam(k, f, .048, 'Fur', 1.15, 6, .04); L.ball(f[0] + .04, y, f[2] + .01, .055, 'Fur', 1.3, 0, .6)
    T = m.part('Tail'); p = (-.5, 0, .48)
    for i, q in enumerate(((-.68, .02, .36), (-.84, .03, .32), (-.98, .02, .42), (-1.04, 0, .56))): q = (q[0], q[1] + math.sin(ph) * .03 * i, q[2]); T.beam(p, q, .04, 'Fur', 1.2, 5, .035); p = q


# --- marks that history leaves ----------------------------------------------------------------------------------------------
def mark(m, k):
    P = m.part('Mark')
    if k == 'memorial': P.box(0, 0, 0, .9, .5, .1, 'Stone', .9); P.box(0, 0, .1, .62, .2, .8, 'Stone'); P.cyl(0, 0, .9, 1.0, .0, .0, 3, 'Stone'); P.box(0, -.11, .35, .4, .02, .4, 'DarkStone', .8); [P.ball(-.3 + i * .15, -.32, .05, .06, ['Accent', 'Gold', 'Cloth'][i % 3], 1.1, 0) for i in range(5)]
    if k == 'stone': P.cyl(0, 0, 0, 1.3, .3, .2, 5, 'Stone', vary=.1); P.cyl(0, 0, 1.3, 1.5, .2, .08, 5, 'Stone'); P.rocks([(-.4, -.2), (.4, -.15), (.1, -.38)], .13)
    if k == 'flag': P.cyl(0, 0, 0, .16, .32, .28, 7, 'Stone', vary=.15); P.beam((0, 0, .1), (0, 0, 2.3), .04, 'DarkWood'); [P.face(f, 'Accent', .9 + .15 * i) for i, f in enumerate(([(.02, 0, 2.25), (.02, 0, 1.7), (.8, .05, 1.8), (.8, .05, 2.2)], [(.8, .05, 2.2), (.8, .05, 1.8), (.02, 0, 1.7), (.02, 0, 2.25)]))]
    if k == 'battle':
        P.rocks([(-.5, .1), (.4, .2), (-.2, -.3), (.5, -.25)], .16, 'DarkStone')
        for x, a in ((-.45, .2), (-.15, -.12), (.2, .1), (.5, -.25)): P.beam((x, 0, 0), (x + a, .05, 1.1), .03, 'Wood'); P.beam((x + a, .05, 1.1), (x + a * 1.2, .05, 1.32), .05, 'Iron', 1, 4, 0)
        P.box(.05, -.15, .12, .5, .1, .42, 'Accent#8d3f35', 1, .3)
    if k == 'post':
        P.box(0, 0, 0, .18, .18, 1.5, 'PaleWood'); P.rocks([(-.2, -.1), (.2, -.08)], .12)
        for i in range(5): P.box(0, -.1, .25 + i * .24, .2, .02, .04, 'Accent' if i == 4 else 'DarkWood')
    if k == 'totem':
        for i, c in enumerate(('Wood', 'Accent#b5583f', 'PaleWood', 'Teal')): P.cyl(0, 0, i * .42, i * .42 + .4, .2, .22, 8, c, vary=.06); P.ball(-.08, -.19, i * .42 + .26, .045, 'Cloth', 1.1, 0); P.ball(.08, -.19, i * .42 + .26, .045, 'Cloth', 1.1, 0)
        P.box(0, 0, 1.44, 1.0, .07, .16, 'Wood')
    if k == 'sacred': P.cyl(0, 0, 0, .14, .5, .46, 9, 'Stone', vary=.15); P.cyl(0, 0, .14, .6, .12, .22, 7, 'Marble'); P.ball(0, 0, .72, .16, 'Ember', 1.15, 0); [P.beam((math.cos(a) * .62, math.sin(a) * .55, 0), (math.cos(a) * .62, math.sin(a) * .55, .62), .07, 'Stone', P.jit(.2), 5, .05) for a in [i * TAU / 7 for i in range(7)]]
    if k == 'taboo':
        for s in (-1, 1): P.beam((s * .35, 0, 0), (-s * .25, 0, 1.3), .05, 'DarkWood', .8)
        P.ball(0, -.06, .72, .14, 'Cloth', 1, 1, 1.05, .03); P.box(-.05, -.19, .72, .05, .02, .05, 'Dark'); P.box(.05, -.19, .72, .05, .02, .05, 'Dark'); [P.beam((-.3 + i * .2, 0, .62 + .1 * (i % 2)), (-.3 + i * .2, 0, .3), .012, 'Accent', 1, 3) for i in range(4)]
    if k == 'deadtree':
        P.beam((0, 0, 0), (.05, 0, .9), .15, 'Dark', 1.6, 6, .1); P.beam((.05, 0, .9), (-.1, 0, 1.6), .09, 'Dark', 1.6, 5, .03); P.beam((.03, 0, .7), (.5, 0, 1.3), .06, 'Dark', 1.6, 5, .02); P.beam((.02, 0, .55), (-.45, -.05, 1.1), .05, 'Dark', 1.6, 5, .02)
    if k == 'arch': [P.box(s * .6, 0, 0, .3, .4, 1.3, 'Stone', .95) for s in (-1, 1)]; P.box(0, 0, 1.3, 1.7, .46, .26, 'Stone', 1.05); P.box(0, -.25, 1.36, .5, .04, .14, 'Bronze')


# --- the list ----------------------------------------------------------------------------------------------------------------
B2 = {'pile': (2, 2, 1, pile), 'lean': (2, 2, 4, lean), 'hut': (3, 2, 4, hut), 'house': (3, 3, 4, timber), 'well': (2, 2, 1, well), 'cistern': (2, 2, 1, cistern), 'granary': (3, 2, 1, granary), 'workshop': (3, 2, 1, workshop), 'smithy': (3, 2, 1, smithy), 'hall': (5, 3, 1, hall), 'market': (4, 3, 1, market), 'tower': (2, 2, 1, tower), 'school': (4, 2, 1, school), 'infirmary': (4, 2, 1, infirmary), 'temple': (4, 3, 1, temple), 'pyre': (2, 2, 1, pyre), 'cottage': (3, 2, 2, cottage), 'row': (3, 2, 2, row), 'stonehouse': (3, 3, 2, stonehouse), 'brick': (3, 3, 2, brick), 'manor': (4, 3, 1, manor), 'kiln': (2, 2, 1, kiln), 'sawmill': (4, 2, 1, sawmill), 'mill': (3, 3, 1, mill), 'warehouse': (4, 3, 1, warehouse), 'lighthouse': (2, 2, 1, lighthouse), 'archive': (3, 3, 1, archive), 'counting': (3, 3, 1, counting), 'press': (3, 3, 1, press), 'fountain': (2, 2, 1, fountain), 'watch': (3, 2, 1, watch), 'fort': (4, 3, 1, fort), 'mission': (4, 3, 1, mission), 'tavern': (4, 2, 1, tavern), 'statue': (2, 2, 2, statue)}
SHORE = {'pier': (3, 2, pier), 'harbor': (4, 4, harbor), 'shipyard': (4, 3, shipyard)}
MARKS = ['memorial', 'stone', 'flag', 'battle', 'post', 'totem', 'sacred', 'taboo', 'deadtree', 'arch']
NICE = {'house': 'TimberHouse', 'stonehouse': 'StoneHouse', 'infirmary': 'Clinic', 'smithy': 'Forge', 'hall': 'CouncilHall', 'row': 'RowHouse', 'brick': 'BrickHouse', 'lean': 'Shelter', 'pile': 'SupplyPile', 'tower': 'Watchtower', 'counting': 'CountingHouse', 'press': 'PrintingHouse', 'watch': 'WatchHouse', 'pyre': 'SignalPyre'}

# the small set for approving the style: file name, footprint, builder
TEST = {
    'hut': (3, 2, lambda m: hut(m, 3, 2, 0)), 'timber_house': (3, 3, lambda m: timber(m, 3, 3, 0)), 'stone_house': (3, 3, lambda m: stonehouse(m, 3, 3, 0)), 'pine_tree': (2, 2, lambda m: tree(m, 'pine', 1, 0)), 'palm_tree': (2, 2, lambda m: tree(m, 'palm', 2, 0)),
    'jungle_tree': (2, 2, lambda m: tree(m, 'jungle', 0, 0)), 'fishing_boat': (2, 1, lambda m: boat(m, 2, 1, 0)), 'harbor_pier': (3, 2, lambda m: pier(m, 3, 2, 0)), 'temple': (4, 3, lambda m: temple(m, 4, 3, 0)), 'monument': (2, 2, lambda m: monument(m, 2, 2, 0)), 'panther': (2, 1, lambda m: panther(m, 2, 1, 1)),
}


def nice(k):
    return NICE.get(k, ''.join(q.capitalize() for q in k.split('_')))


def every():
    """(key, w, h, build) for everything the game draws. key is how the game asks for the picture."""
    out = []
    for k, (w, h, n, f) in B2.items():
        for v in range(n): out.append((f'b/{k}/{v}', w, h, nice(k) + (f'_{v + 1}' if n > 1 else ''), lambda m, f=f, w=w, h=h, v=v: f(m, w, h, v)))
    for k, n in (('broad', 4), ('jungle', 4), ('pine', 4), ('palm', 4), ('fruit', 4), ('berry', 4)):
        for s in ((0,) if k == 'palm' else (0, 3) if k == 'fruit' else (0,) if k == 'berry' else (0, 1, 2, 3)):
            for v in range(n):
                for full in ((1, 0) if k in ('palm', 'fruit', 'berry') else (1,)): out.append((f't/{k}/{v}/{s}/{full}', 2, 2, f'{k.capitalize()}_{v + 1}_S{s}{"" if full else "_Picked"}', lambda m, k=k, v=v, s=s, full=full: tree(m, k, v, s, full)))
    for k in ('stone', 'clay', 'iron'):
        for v in range(2):
            for full in (1, 0): out.append((f'r/{k}/{v}/{full}', 1, 1, f'{k.capitalize()}Rock_{v + 1}{"" if full else "_Mined"}', lambda m, k=k, v=v, full=full: rockpile(m, k, v, full)))
    for v in range(4): out.append((f'a/panther/{v}', 2, 1, f'Panther_Stride{v + 1}', lambda m, v=v: panther(m, 2, 1, v)))
    for v in range(3): out.append((f'v/row/{v}', 2, 1, f'FishingBoat_{v + 1}', lambda m, v=v: boat(m, 2, 1, v)))
    out.append(('v/ship/0', 5, 2, 'TallShip', lambda m: ship(m, 5, 2, 0)))
    for k in MARKS: out.append((f'm/{k}', 2, 2, 'Mark_' + k.capitalize(), lambda m, k=k: mark(m, k)))
    out.append(('m/monument', 2, 2, 'Monument', lambda m: monument(m, 2, 2, 0)))
    for k, (w, h, f) in SHORE.items():
        for a, n in enumerate(('E', 'N', 'W', 'S')): out.append((f's/{k}/{n}', 7, 7, f'{nice(k)}_{n}', (lambda m, f=f, w=w, h=h: f(m, w, h, 0)), a * 90))
    return out
