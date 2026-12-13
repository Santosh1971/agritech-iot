"""Generate the WM2 FlowNode schematic (wired style), project library and netlist.json.

Parts, wires, labels and rail symbols come from design.py; the script checks that every pin
lands on its intended net before it writes anything. Run with system python3.
"""
import copy, json, os, re, uuid
import sexpr
from sexpr import Sym, find, first, dump
import design as D

HERE = os.path.dirname(os.path.abspath(__file__))
PRJ = os.path.dirname(HERE)
KLIB = "/Applications/KiCad/KiCad.app/Contents/SharedSupport/symbols/"

def uid():
    return str(uuid.uuid4())

# ---- symbol libraries ---------------------------------------------------------
_libs = {}
def lib_tree(lib):
    if lib not in _libs:
        _libs[lib] = sexpr.parse(open(KLIB + lib + ".kicad_sym").read())
    return _libs[lib]

def raw_symbol(lib, name):
    for s in find(lib_tree(lib), "symbol"):
        if s[1] == name:
            return s
    raise KeyError(lib + ":" + name)

def flat_symbol(lib, name):
    """Resolve (extends ...) into a stand-alone symbol named `name`."""
    s = copy.deepcopy(raw_symbol(lib, name))
    ext = first(s, "extends")
    if not ext:
        return s
    parent = flat_symbol(lib, ext[1])
    out = [Sym("symbol"), name]
    child_props = {p[1]: p for p in find(s, "property")}
    for e in parent[2:]:
        if isinstance(e, list) and e[0] == "property":
            out.append(child_props.pop(e[1], e))
        elif isinstance(e, list) and e[0] == "symbol":
            e = copy.deepcopy(e)
            e[1] = name + e[1][len(parent[1]):]
            out.append(e)
        else:
            out.append(e)
    out[2:2] = list(child_props.values())
    return out

def _pin(kind, x, y, ang, name, num):
    return ('(pin %s line (at %s %s %d) (length 2.54) (name "%s" (effects (font (size 1.27 1.27)))) '
            '(number "%s" (effects (font (size 1.27 1.27)))))' % (kind, x, y, ang, name, num))

# CN3058E (Consonance) 1 A linear LiFePO4 charger, eSOP-8 + exposed pad. Pin functions per datasheet DSE-CN3058E:
# 1 TEMP, 2 ISET (ICH = 1218 V / RISET), 3 GND, 4 VIN (3.8-6 V), 5 BAT (3.6 V CV), 6 DONE, 7 CHRG (open drain), 8 CE.
CN3058E = sexpr.parse('''(symbol "CN3058E" (pin_names (offset 1.016)) (exclude_from_sim no) (in_bom yes) (on_board yes)
 (property "Reference" "U" (at -7.62 11.43 0) (effects (font (size 1.27 1.27)) (justify left)))
 (property "Value" "CN3058E" (at 1.27 11.43 0) (effects (font (size 1.27 1.27)) (justify left)))
 (property "Footprint" "Package_SO:SOIC-8-1EP_3.9x4.9mm_P1.27mm_EP2.41x3.3mm_ThermalVias" (at 0 0 0) (effects (font (size 1.27 1.27)) (hide yes)))
 (property "Datasheet" "http://www.consonance-elec.com/pdf/datasheet/DSE-CN3058E.pdf" (at 0 0 0) (effects (font (size 1.27 1.27)) (hide yes)))
 (property "Description" "1A linear LiFePO4 charger, 3.6V CV, eSOP-8 with exposed pad (Consonance)" (at 0 0 0) (effects (font (size 1.27 1.27)) (hide yes)))
 (symbol "CN3058E_0_1"
  (rectangle (start -7.62 10.16) (end 7.62 -7.62) (stroke (width 0.254) (type default)) (fill (type background))))
 (symbol "CN3058E_1_1"
  %s %s %s %s %s %s %s %s %s)
 (embedded_fonts no))''' % (
    _pin("power_in", -10.16, 7.62, 0, "VIN", "4"),
    _pin("input", -10.16, 2.54, 0, "CE", "8"),
    _pin("input", -10.16, -2.54, 0, "TEMP", "1"),
    _pin("passive", -10.16, -5.08, 0, "ISET", "2"),
    _pin("passive", 10.16, 7.62, 180, "BAT", "5"),
    _pin("open_collector", 10.16, 2.54, 180, "~{CHRG}", "7"),
    _pin("open_collector", 10.16, 0, 180, "~{DONE}", "6"),
    _pin("power_in", -1.27, -10.16, 90, "GND", "3"),
    _pin("passive", 5.08, -10.16, 90, "EP", "9")))

def get_symbol(p):
    lib, name = p["lib"].split(":")
    if lib == "FN":
        return copy.deepcopy(CN3058E)
    return flat_symbol(lib, name)

def sym_pins(sym):
    """[(number, name, x, y, angle, hidden)] for unit 1 / body style 1 (and unit 0)."""
    pins = []
    for sub in find(sym, "symbol"):
        m = re.search(r"_(\d+)_(\d+)$", sub[1])
        if not m or m.group(2) != "1" or m.group(1) not in ("0", "1"):
            continue
        for p in find(sub, "pin"):
            at = first(p, "at")
            hid = any(isinstance(e, list) and e[0] == "hide" for e in p) or Sym("hide") in p
            pins.append((first(p, "number")[1], first(p, "name")[1], float(at[1]), float(at[2]), int(float(at[3])), hid))
    return pins

def resolve(pins, key):
    nums = [p for p in pins if p[0] == key]
    if nums:
        return nums
    hits = [p for p in pins if p[1] == key or key in p[1].split("/")]
    if not hits:
        raise KeyError(key)
    return hits

# ---- schematic items ------------------------------------------------------------
# Wired drawing: symbols (with rotation / mirror), wires split at every connection point,
# junction dots where 3+ items meet, rail power symbols, local labels only where design.py asks.
ROOT = uid()
items, lib_syms, pwr_n = [], {}, [0]
font = [Sym("effects"), [Sym("font"), [Sym("size"), 1.27, 1.27]]]
RAILS = ("VBAT", "VSOL", "V5_SENS")

def rail_symbol(net):
    """A rail power symbol shaped like power:+3V3, named after the net (FN library)."""
    s = copy.deepcopy(flat_symbol("power", "+3V3"))
    s[1] = net
    for sub in find(s, "symbol"):
        sub[1] = net + sub[1][len("+3V3"):]
    for pr in find(s, "property"):
        if pr[1] == "Value":
            pr[2] = net
        if pr[1] == "Description":
            pr[2] = "Power symbol creates a global label with name \"%s\"" % net
    for sub in find(s, "symbol"):
        for p in find(sub, "pin"):
            first(p, "name")[1] = net
    return s

RAIL_SYMS = {n: rail_symbol(n) for n in RAILS}

def power_sym(net):
    if net in RAIL_SYMS:
        return "FN:" + net, RAIL_SYMS[net]
    return "power:" + net, flat_symbol("power", net)

def prop(name, val, x, y, hide=False, justify=None, ang=0):
    eff = copy.deepcopy(font)
    if justify:
        eff.append([Sym("justify")] + [Sym(j) for j in justify.split()])
    if hide:
        eff.append([Sym("hide"), Sym("yes")])
    return [Sym("property"), name, val, [Sym("at"), x, y, ang], eff]

FIELD_ANGLE = {90: 90, 270: 90}   # keeps reference/value text horizontal on rotated parts

def place_symbol(lib_id, sym, ref, value, fp, x, y, rot=0, mirror=None, in_bom=True, desc_xy=None, desc_hide=False):
    lib_syms.setdefault(lib_id, sym)
    s = [Sym("symbol"), [Sym("lib_id"), lib_id], [Sym("at"), x, y, rot]]
    if mirror:
        s.append([Sym("mirror"), Sym(mirror)])
    s += [[Sym("unit"), 1], [Sym("exclude_from_sim"), Sym("no")], [Sym("in_bom"), Sym("yes" if in_bom else "no")],
          [Sym("on_board"), Sym("yes")], [Sym("dnp"), Sym("no")], [Sym("uuid"), uid()]]
    power = ref.startswith("#")
    rx, ry = desc_xy or (x + 3.81, y - 1.27)
    fa = FIELD_ANGLE.get(rot % 360, 0) if not power else 0
    s.append(prop("Reference", ref, rx, ry, hide=power or desc_hide, justify="left", ang=fa))
    s.append(prop("Value", value, rx, ry + 2.54, hide=desc_hide or value == "GND", justify="left", ang=fa))
    s.append(prop("Footprint", fp, x, y, hide=True))
    s.append(prop("Datasheet", "", x, y, hide=True))
    for num in sorted({p[0] for p in sym_pins(sym)}):
        s.append([Sym("pin"), num, [Sym("uuid"), uid()]])
    s.append([Sym("instances"), [Sym("project"), D.PROJECT,
             [Sym("path"), "/" + ROOT, [Sym("reference"), ref], [Sym("unit"), 1]]]])
    items.append(s)
    return [e for e in s if isinstance(e, list) and e and e[0] == Sym("uuid")][0][1]

def r2(v):
    return round(v + 0.0, 2)

def xform(px, py, rot, mirror):
    """Library point (y up) -> offset on the sheet (y down), for rotation CCW and mirror x|y."""
    if mirror == "y":
        px = -px
    elif mirror == "x":
        py = -py
    c, s = {0: (1, 0), 90: (0, 1), 180: (-1, 0), 270: (0, -1)}[rot % 360]
    rx, ry = px * c - py * s, px * s + py * c
    return rx, -ry

def pin_angle(ang, rot, mirror):
    if mirror == "y":
        ang = (180 - ang) % 360
    elif mirror == "x":
        ang = (-ang) % 360
    return (ang + rot) % 360

def pin_tip(part, pin):
    dx, dy = xform(pin[2], pin[3], part["rot"], part.get("mirror"))
    return r2(part["xy"][0] + dx), r2(part["xy"][1] + dy)

LABEL_JUST = {0: "left bottom", 180: "right bottom", 90: "left bottom", 270: "right bottom"}
POWER_ROT = {"GND": {90: 0, 270: 180, 0: 270, 180: 90}, "RAIL": {270: 0, 90: 180, 0: 90, 180: 270}}

def add_label(net, x, y, ang):
    eff = copy.deepcopy(font)
    eff.append([Sym("justify")] + [Sym(j) for j in LABEL_JUST[ang].split()])
    items.append([Sym("label"), net, [Sym("at"), x, y, ang], [Sym("fields_autoplaced"), Sym("yes")], eff, [Sym("uuid"), uid()]])

def add_power(net, x, y, rot):
    pwr_n[0] += 1
    lib_id, sym = power_sym(net)
    place_symbol(lib_id, sym, "#PWR%02d" % pwr_n[0], net, "", x, y, rot, in_bom=False,
                 desc_xy=(x, y + (5.08 if net == "GND" and rot == 0 else -5.08)))

def no_connect(x, y):
    items.append([Sym("no_connect"), [Sym("at"), x, y], [Sym("uuid"), uid()]])

def add_wire(a, b):
    items.append([Sym("wire"), [Sym("pts"), [Sym("xy"), a[0], a[1]], [Sym("xy"), b[0], b[1]]],
                  [Sym("stroke"), [Sym("width"), 0], [Sym("type"), Sym("default")]], [Sym("uuid"), uid()]])

def add_junction(x, y):
    items.append([Sym("junction"), [Sym("at"), x, y], [Sym("diameter"), 0], [Sym("color"), 0, 0, 0, 0], [Sym("uuid"), uid()]])

def text(t, x, y, size=1.27, bold=False):
    f = [Sym("font"), [Sym("size"), size, size]] + ([[Sym("bold"), Sym("yes")]] if bold else [])
    items.append([Sym("text"), t, [Sym("exclude_from_sim"), Sym("no")], [Sym("at"), x, y, 0],
                  [Sym("effects"), f, [Sym("justify"), Sym("left"), Sym("bottom")]], [Sym("uuid"), uid()]])

# reference/value text offsets for the large symbols (relative to the symbol origin)
DESC = {"U1": (16.51, 25.4), "U2": (-7.62, -15.24), "U3": (-7.62, -10.16), 
        "Q1": (-7.62, -8.89), "Q2": (5.08, 1.27), "Q3": (5.08, -1.27), "J4": (2.54, -11.43),
        "J1": (-3.81, -6.35), "J2": (-2.54, -7.62), "J3": (-3.81, 6.35), "D1": (3.81, -5.08), "D4": (5.08, -5.08),
        "L1": (-3.81, -7.62), "D2": (-10.16, 2.54), "U4": (-7.62, 12.7), "SW1": (2.54, 1.27), "SW2": (-8.89, 2.54), "D3": (7.62, 0)}
for _n in (5, 6, 7):
    DESC["J%d" % _n] = (-3.81, -6.35)
    DESC["R%d" % (21 + 3 * (_n - 4))] = (3.81, 3.81)
    DESC["D%d" % _n] = (-10.16, 2.54)
    DESC["D%d" % (_n + 3)] = (7.62, -2.54)

# ---- 1. place parts, collect pin tips --------------------------------------------
parts = {p["ref"]: p for p in D.P}
tips = {}          # (x, y) -> list of (ref, pin_number, intended_net or None)
pin_xy = {}        # (ref, key) -> (x, y)
netlist = []
for p in D.P:
    sym = get_symbol(p)
    x, y = p["xy"]
    pins = sym_pins(sym)
    desc = (x + DESC[p["ref"]][0], y + DESC[p["ref"]][1]) if p["ref"] in DESC else None
    suuid = place_symbol(p["lib"], sym, p["ref"], p["value"], p["fp"], x, y, p["rot"], p.get("mirror"), desc_xy=desc)
    padnets, nc = {}, {}
    for key, net in p["pins"].items():
        for pin in resolve(pins, key):
            padnets[pin[0]] = D.netname(net)
    for pin in pins:
        t = pin_tip(p, pin)
        pin_xy[(p["ref"], pin[0])] = t
        pin_xy[(p["ref"], pin[1])] = t
        for alias in pin[1].split("/"):
            pin_xy[(p["ref"], alias)] = t
        net = padnets.get(pin[0])
        tips.setdefault(t, []).append((p["ref"], pin[0], net, pin_angle(pin[4], p["rot"], p.get("mirror")), pin[5]))
        if net is None and not pin[5]:
            nc[pin[0]] = "unconnected-(%s-%s-Pad%s)" % (p["ref"], pin[1].replace("/", "{slash}"), pin[0])
    netlist.append(dict(ref=p["ref"], fp=p["fp"], value=p["value"], uuid=suuid, pads=padnets, nc=nc, in_bom=True))

def pt(spec):
    if isinstance(spec, str):
        ref, key = spec.split(".", 1)
        if (ref, key) not in pin_xy:
            raise KeyError("no pin %s" % spec)
        return pin_xy[(ref, key)]
    return r2(spec[0]), r2(spec[1])

# ---- 2. wires: resolve, split at every connection point ----------------------------
segs = []
for w in D.WIRES:
    ps = [pt(s) for s in w]
    for a, b in zip(ps, ps[1:]):
        if a == b:
            raise ValueError("zero-length wire at %s in %s" % (a, w))
        if a[0] != b[0] and a[1] != b[1]:
            raise ValueError("diagonal wire %s -> %s in %s" % (a, b, w))
        segs.append((a, b))
lab_pts = [(net, pt(s), ang) for net, s, ang in D.LABELS]
pwr_pts = [(net, pt(s)) for net, s in D.PWR]
cpoints = set(tips) | {p for _, p, _ in lab_pts} | {p for _, p in pwr_pts}
cpoints |= {pt(p) for net, p in D.PWR_FLAGS if net == "WIRE"}
for a, b in segs:
    cpoints.add(a); cpoints.add(b)

def on_interior(p, a, b):
    if a[0] == b[0] == p[0]:
        return min(a[1], b[1]) < p[1] < max(a[1], b[1])
    if a[1] == b[1] == p[1]:
        return min(a[0], b[0]) < p[0] < max(a[0], b[0])
    return False

changed = True
while changed:
    changed = False
    out = []
    for a, b in segs:
        cut = next((p for p in cpoints if on_interior(p, a, b)), None)
        if cut:
            out += [(a, cut), (cut, b)]; changed = True
        else:
            out.append((a, b))
    segs = out
# overlapping collinear segments would merge nets silently: refuse them
seen = set()
for a, b in segs:
    k = tuple(sorted((a, b)))
    if k in seen:
        raise ValueError("duplicate wire %s" % (k,))
    seen.add(k)

# ---- 3. connectivity: union-find over points ----------------------------------------
parent = {}
def find_(p):
    parent.setdefault(p, p)
    while parent[p] != p:
        parent[p] = parent[parent[p]]; p = parent[p]
    return p
def union(a, b):
    parent[find_(a)] = find_(b)
for a, b in segs:
    union(a, b)
group_nets = {}
def claim(p, net, why):
    g = find_(p)
    group_nets.setdefault(g, set()).add((net, why))
for t, lst in tips.items():
    for ref, num, net, ang, hid in lst:
        if net:
            claim(t, net, "%s.%s" % (ref, num))
for net, p, _ in lab_pts:
    claim(p, D.netname(net), "label")
for net, p in pwr_pts:
    claim(p, D.netname(net), "power")
errors = []
for g, claims in group_nets.items():
    nets = {n for n, _ in claims}
    if len(nets) > 1:
        errors.append("SHORT %s: %s" % (sorted(nets), sorted(w for _, w in claims)))
wired = {find_(a) for a, b in segs} | {find_(b) for a, b in segs}

# ---- 4. power symbols: explicit ones, plus one at every unwired power pin -------------
for net, p in pwr_pts:
    add_power(net, p[0], p[1], 0 if net == "GND" else 0)
for t, lst in tips.items():
    nets = {n for _, _, n, _, _ in lst if n}
    if not nets:
        continue
    net = nets.pop()
    plain = net.lstrip("/")
    touched = find_(t) in wired or any(p == t for _, p in pwr_pts) or len(lst) > 1
    if plain in D.POWER_NETS and not (find_(t) in wired or any(p == t for _, p in pwr_pts)):
        if any(n2 == plain and p == t for n2, p in pwr_pts):
            continue
        ang = lst[0][3]
        add_power(plain, t[0], t[1], POWER_ROT["GND" if plain == "GND" else "RAIL"][ang])
    elif plain not in D.POWER_NETS and not touched:
        if not any(p == t for _, p, _ in lab_pts):
            errors.append("UNWIRED signal pin %s at %s (net %s)" % ([(r, n) for r, n, _, _, _ in lst], t, plain))

# every wired group that holds a rail pin must also carry a power symbol for that rail
for g, claims in group_nets.items():
    rails = {n for n, w in claims if n in D.POWER_NETS}
    if rails and g in wired and not any(w == "power" for _, w in claims):
        errors.append("wired %s group without a power symbol: %s" % (rails, sorted(w for _, w in claims)))

# ---- 5. emit wires, junctions, labels, no-connects -----------------------------------
for a, b in segs:
    add_wire(a, b)
deg = {}
for a, b in segs:
    deg[a] = deg.get(a, 0) + 1; deg[b] = deg.get(b, 0) + 1
for p, d in deg.items():
    n = d + len([1 for x in tips.get(p, []) if not x[4]])
    if n >= 3:
        add_junction(p[0], p[1])
for net, p, ang in lab_pts:
    add_label(net, p[0], p[1], ang)
for t, lst in tips.items():
    if all(n is None for _, _, n, _, hid in lst) and not any(hid for *_, hid in lst):
        no_connect(t[0], t[1])

for net, (x, y) in D.PWR_FLAGS:
    pwr_n[0] += 1
    place_symbol("power:PWR_FLAG", flat_symbol("power", "PWR_FLAG"), "#FLG%02d" % pwr_n[0], "PWR_FLAG", "", x, y,
                 in_bom=False, desc_xy=(x, y - 3.81), desc_hide=True)
    if net in D.POWER_NETS:
        add_power(net, x, y, 0 if net == "GND" else 180)
    elif net != "WIRE":
        add_label(net, x, y, 270)

for x, y, lines in D.NOTES:
    text(lines[0], x, y, 1.524, bold=True)
    for i, line in enumerate(lines[1:]):
        text(line, x, y + 3.81 * (i + 1))

if errors:
    print("\n".join(errors))
    raise SystemExit("design check failed: %d problem(s)" % len(errors))
print("design check: every pin is on its intended net, no shorts")

# ---- write files -------------------------------------------------------------------
lib_block = [Sym("lib_symbols")]
for lib_id, sym in lib_syms.items():
    s = copy.deepcopy(sym)
    s[1] = lib_id
    lib_block.append(s)

sch = [Sym("kicad_sch"), [Sym("version"), 20250114], [Sym("generator"), "eeschema"], [Sym("generator_version"), "9.0"],
       [Sym("uuid"), ROOT], [Sym("paper"), "A3"],
       [Sym("title_block"), [Sym("title"), "WM2 FlowNode v0.2 - solar WiFi 3-channel flow transmitter"],
        [Sym("date"), "2026-12-13"], [Sym("rev"), "0.2"], [Sym("company"), "Agri Sensors and Controls"],
        [Sym("comment"), 1, "Generated by tools/gen_sch.py - edit design.py and regenerate, or take over by hand"]],
       lib_block] + items + [[Sym("sheet_instances"), [Sym("path"), "/", [Sym("page"), "1"]]],
                             [Sym("embedded_fonts"), Sym("no")]]
open(os.path.join(PRJ, D.PROJECT + ".kicad_sch"), "w").write(dump(sch) + "\n")

lib = [Sym("kicad_symbol_lib"), [Sym("version"), 20241209], [Sym("generator"), "kicad_symbol_editor"],
       [Sym("generator_version"), "9.0"], CN3058E] + [copy.deepcopy(s) for s in RAIL_SYMS.values()]
open(os.path.join(PRJ, "FN.kicad_sym"), "w").write(dump(lib) + "\n")
open(os.path.join(PRJ, "sym-lib-table"), "w").write(
    '(sym_lib_table\n\t(version 7)\n\t(lib (name "FN")(type "KiCad")(uri "${KIPRJMOD}/FN.kicad_sym")(options "")(descr "WM2 FlowNode parts"))\n)\n')
json.dump(netlist, open(os.path.join(HERE, "netlist.json"), "w"), indent=1)
print("schematic: %d parts, %d power symbols" % (len(netlist), pwr_n[0]))
