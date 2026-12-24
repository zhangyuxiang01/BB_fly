// Biomimetic Butterfly — parametric brackets (OpenSCAD 2021.01+, F6 to render/export)
// Mirror of build_stl.py; tweak dimensions here if your servo/horn variant differs.

// ---------- parameters ----------
servo_L = 23.7;  servo_W = 12.0;  servo_H = 26.6;   // PTK 7465 Plus MG-D 9g
servo_wall = 2.2; servo_floor = 1.8; servo_sleeve_h = 17.5; servo_clr = 0.3;
batt_L = 66; batt_W = 18; batt_H = 7.3;           // 1S 720mAh 100C PH2.0
batt_wall = 2.2; batt_floor = 1.8; batt_clr = 0.4;
$fn = 48;

module rbox(a, b, c) translate([-a/2, -b/2, 0]) cube([a, b, c]);

module servo_mount() {
  ox = servo_L/2 + servo_wall;  oy = servo_W/2 + servo_wall;
  H = servo_sleeve_h;
  difference() {
    union() {
      difference() {
        rbox(2*ox, 2*oy, H);
        translate([0, 0, servo_floor]) rbox(servo_L + 2*servo_clr, servo_W + 2*servo_clr, H + 2);
        translate([ox - servo_wall - 1, -4.2, 5.5]) cube([servo_wall + 2, 8.4, 5.5]);   // wire exit
        translate([-9.5, -oy - 1, 5.5]) cube([5, servo_wall + 2, 5]);                    // vent A
        translate([4.5, oy - servo_wall - 1, 5.5]) cube([5, servo_wall + 2, 5]);         // vent B
      }
      // ears + M2 holes
      for (s = [-1, 1]) {
        translate([-7, min(s*(oy - 0.5), s*(oy + 7.5)), H - 3.4]) cube([14, 8.0, 2.4]);
      }
    }
    for (s = [-1, 1]) for (hx = [-4.0, 4.0])
      translate([hx, s*(oy + 4.0), H - 4.5]) cylinder(h = 6, r = 1.15);
  }
  // bottom lips
  translate([-ox + servo_wall, -oy + servo_wall, 0]) cube([2.5, 2*oy - 2*servo_wall, 1.8]);
  translate([ox - servo_wall - 2.5, -oy + servo_wall, 0]) cube([2.5, 2*oy - 2*servo_wall, 1.8]);
}

module battery_holder() {
  ox = batt_L/2 + batt_wall;  oy = batt_W/2 + batt_wall;
  H = batt_H + batt_wall + 1.6;
  difference() {
    union() {
      difference() {
        rbox(2*ox, 2*oy, H);
        translate([0, 0, batt_floor]) rbox(batt_L + 2*batt_clr, batt_W + 2*batt_clr, H + 2);
        translate([ox - batt_wall - 1, -4.2, 2.4]) cube([batt_wall + 2, 8.4, 6.8]);      // PH2.0 plug notch
        translate([-ox - 1, -2.6, 3]) cube([batt_wall + 2, 5.2, 6]);                     // lead relief
        for (x = [-19, 19]) translate([x - 10, -1.8, -1]) cube([20, 3.6, batt_floor + 2]);// strap slots
      }
      for (s = [-1, 1]) translate([-8, s > 0 ? oy - 0.5 : -oy - 8, H - 3.2]) cube([16, 8.5, 2.6]);
    }
    for (s = [-1, 1]) translate([0, s*(oy + 4.0), H - 4.2]) cylinder(h = 6, r = 1.65);
  }
  for (sx = [-1, 1], sy = [-1, 1])
    translate([sx > 0 ? ox - 4 : -ox, sy > 0 ? oy - 4 : -oy, 0]) cube([4, 4, 2.2]);
}

// preview both; uncomment one and press F6 then Export STL
servo_mount();
translate([0, 46, 0]) battery_holder();
