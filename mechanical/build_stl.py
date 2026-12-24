"""
Biomimetic Butterfly — 3D printable bracket generator (parametric).
Run:  python build_stl.py
Deps: pip install numpy trimesh manifold3d

Outputs (same folder):
  servo_mount.stl      PTK 7465 Plus MG-D 9g servo caddy (print 4x, one per servo)
  battery_holder.stl   1S 720mAh 100C pack tray (66 x 18 x 7.3 mm) with PH2.0 slot
Units: mm.  Print with PETG / PLA+, 0.2 mm layers, 4 perimeters, 25% infill.
"""
import os
import trimesh

HERE = os.path.dirname(os.path.abspath(__file__))


def box(x0, x1, y0, y1, z0, z1):
    m = trimesh.creation.box(extents=[x1 - x0, y1 - y0, z1 - z0])
    m.apply_translation([(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2])
    return m


def cyl(r, h, x, y, z0, sections=32):
    m = trimesh.creation.cylinder(radius=r, height=h, sections=sections)
    m.apply_translation([x, y, z0 + h / 2])
    return m


def diff(a, b):
    return trimesh.boolean.difference([a, b], engine="manifold")


def union(parts):
    return trimesh.boolean.union(parts, engine="manifold")


# ----------------------------------------------------------------------------
# 1) Servo caddy — PTK 7465 Plus MG-D 9g: 23.7 x 12 x 26.6 mm, 25T spline, JR plug
# ----------------------------------------------------------------------------
def servo_mount():
    L, W, SH = 23.7, 12.0, 26.6  # PTK 7465 Plus body length / width / height
    wall, floor = 2.2, 1.8
    H = 17.5                   # sleeve height (body sticks out top for horn clearance)
    clr = 0.3                  # fit clearance per side

    ox, oy = L / 2 + wall, W / 2 + wall
    body = box(-ox, ox, -oy, oy, 0, H)
    cavity = box(-(L / 2 + clr), L / 2 + clr, -(W / 2 + clr), W / 2 + clr, floor, H + 2)
    # wire exit window on +X wall and cooling slots on both long walls
    wire = box(ox - wall - 1, ox + 1, -4.2, 4.2, 5.5, 11.0)
    vent_a = box(-9.5, -4.5, -oy - 1, -oy + wall + 1, 5.5, 10.5)
    vent_b = box(4.5, 9.5, oy - wall - 1, oy + 1, 5.5, 10.5)
    m = diff(diff(diff(body, cavity), wire), union([vent_a, vent_b]))

    # mounting ears (both Y sides), 2.4 mm thick, 2 x M2 holes each
    ears = []
    holes = []
    for s in (-1, 1):
        y0, y1 = (oy - 0.5, oy + 7.5) if s > 0 else (-oy - 7.5, -oy + 0.5)
        ears.append(box(-7.0, 7.0, y0, y1, H - 3.4, H - 1.0))
        for hx in (-4.0, 4.0):
            holes.append(cyl(1.15, 6, hx, s * (oy + 4.0), H - 4.5))
    m = diff(union([m] + ears), union(holes))

    # bottom locating lip (prevents servo falling through, still open for horn)
    lip_l = box(-ox + wall, -ox + wall + 2.5, -oy + wall, oy - wall, 0, 1.8)
    lip_r = box(ox - wall - 2.5, ox - wall, -oy + wall, oy - wall, 0, 1.8)
    m = union([m, lip_l, lip_r])

    # strain-relief clip for JR connector on the wire window top edge
    clip = box(ox - wall - 0.2, ox + 2.6, -6.0, 6.0, 11.0, 13.0)
    clip = diff(clip, box(ox - wall - 1, ox + 3.6, -4.4, 4.4, 10.5, 14.2))
    m = union([m, clip])
    return m


# ----------------------------------------------------------------------------
# 2) Battery tray — 2S 550mAh 95C, 82 x 17 x 13 mm, XT30 lead exit
# ----------------------------------------------------------------------------
def battery_holder():
    """1S 720mAh 100C LiPo: 7.3 x 18 x 66 mm, ~16.5 g, PH2.0 discharge plug.
    Slim tray with open top / lead exit; two velcro strap slots + M3 ears.
    """
    L, W, H = 66.0, 18.0, 7.3
    wall, floor = 2.2, 1.8
    clr = 0.4
    ox, oy = L / 2 + wall, W / 2 + wall
    sleeve_h = H + wall + 1.6          # 11.1 mm tall rim above slim 1S cell
    body = box(-ox, ox, -oy, oy, 0, sleeve_h)
    cavity = box(-(L / 2 + clr), L / 2 + clr, -(W / 2 + clr), W / 2 + clr, floor, sleeve_h + 2)
    m = diff(body, cavity)

    # PH2.0 discharge plug / lead exit on +X wall (small notch), wire relief on -X wall
    ph20 = box(ox - wall - 1, ox + 1, -4.2, 4.2, 2.4, 9.2)
    lead = box(-ox - 1, -ox + wall + 1, -2.6, 2.6, 3.0, 9.0)
    m = diff(diff(m, ph20), lead)

    # two 20 mm velcro strap slots through the floor
    straps = [box(x - 10, x + 10, -1.8, 1.8, -1, floor + 1) for x in (-19, 19)]
    for s in straps:
        m = diff(m, s)

    # side mounting ears with M3 holes (screw to fuselage frame or nylon standoffs)
    ears, holes = [], []
    for s in (-1, 1):
        y0, y1 = (oy - 0.5, oy + 8.0) if s > 0 else (-oy - 8.0, -oy + 0.5)
        ears.append(box(-8, 8, y0, y1, sleeve_h - 3.2, sleeve_h - 0.6))
        holes.append(cyl(1.65, 6, 0.0, s * (oy + 4.0), sleeve_h - 4.2))
    m = diff(union([m] + ears), union(holes))

    # low corner gussets for stiffness
    gus = []
    for sx in (-1, 1):
        for sy in (-1, 1):
            x0, x1 = (ox - 4, ox) if sx > 0 else (-ox, -ox + 4)
            y0, y1 = (oy - 4, oy) if sy > 0 else (-oy, -oy + 4)
            gus.append(box(x0, x1, y0, y1, 0, 2.2))
    m = union([m] + gus)
    return m


def main():
    servo = servo_mount()
    battery = battery_holder()
    servo.export(os.path.join(HERE, "servo_mount.stl"))
    battery.export(os.path.join(HERE, "battery_holder.stl"))
    for name, m in (("servo_mount", servo), ("battery_holder", battery)):
        b = m.bounds
        print(f"{name}: watertight={m.is_watertight} tris={len(m.faces)} "
              f"size=({b[1][0]-b[0][0]:.1f} x {b[1][1]-b[0][1]:.1f} x {b[1][2]-b[0][2]:.1f}) mm, "
              f"volume={m.volume/1000:.1f} cm3")


if __name__ == "__main__":
    main()
