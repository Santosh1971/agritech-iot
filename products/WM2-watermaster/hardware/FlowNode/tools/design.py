"""WM2 FlowNode v0.2 - single source of truth for parts, nets, placement and wiring.

Solar wireless 3-channel flow transmitter for WM2 WaterMaster (spec: Claude Doc "WM2 FlowNode
specification"). ESP32-C3-WROOM-02 on farm WiFi, solar -> CN3058E -> LiFePO4 32700, RT9080 LDO,
MT3608 5 V boost behind a P-FET so the YF Hall flow sensors are powered only while sampling.

Drawing style (house rule): wired, left-to-right blocks with junction dots and a note per block.
Rails (GND, +3V3, VBAT, VSOL, V5_SENS) are power symbols; every other net is drawn as wires, and
net labels are used only where a signal crosses between blocks (MCU pins <-> the circuits they serve).

Part pins map pin (number or name) -> net. Unlisted pins become no-connects.
part(..., rot=deg CCW, mirror='x'|'y') places the symbol; WIRES are point lists where a point is
(x, y) or "REF.PIN"; LABELS put a local net label at a point; PWR places a rail symbol on a wire point.
"""

PROJECT = "WM2-FlowNode"
POWER_NETS = {"GND", "+3V3", "VBAT", "VSOL", "V5_SENS"}

P, WIRES, LABELS, PWR, NOTES = [], [], [], [], []
def part(ref, lib, val, fp, xy, pins, rot=0, mirror=None, **kw):
    P.append(dict(ref=ref, lib=lib, value=val, fp=fp, xy=xy, pins=pins, rot=rot, mirror=mirror, **kw))
def wire(*pts):
    WIRES.append(list(pts))
def label(net, pt, ang):          # ang: direction the label text runs from the point (0 right, 180 left)
    LABELS.append((net, pt, ang))
def pwr(net, pt):
    PWR.append((net, pt))
def note(x, y, *lines):
    NOTES.append((x, y, lines))

# hand-solder footprints (Avinash assembles by hand: 0805/1206, no SOD-323)
R0805 = "Resistor_SMD:R_0805_2012Metric_Pad1.20x1.40mm_HandSolder"
C0805 = "Capacitor_SMD:C_0805_2012Metric_Pad1.18x1.45mm_HandSolder"
C1206 = "Capacitor_SMD:C_1206_3216Metric_Pad1.33x1.80mm_HandSolder"
LED0805 = "LED_SMD:LED_0805_2012Metric_Pad1.15x1.40mm_HandSolder"
SOT23 = "Package_TO_SOT_SMD:SOT-23_Handsoldering"
SMA = "Diode_SMD:D_SMA_Handsoldering"
SMC = "Diode_SMD:D_SMC_Handsoldering"
JST2 = "Connector_JST:JST_PH_S2B-PH-SM4-TB_1x02-1MP_P2.00mm_Horizontal"
TB3 = "TerminalBlock_Phoenix:TerminalBlock_Phoenix_MKDS-1,5-3-5.08_1x03_P5.08mm_Horizontal"
L_CD54 = "Inductor_SMD:L_Sunlord_SWPA5040S"   # stand-in: KiCad has no CD54 footprint; make one before the PCB

# =========================== A. Solar input + charger ===========================
note(30.48, 27.94, "A. SOLAR INPUT + CHARGER",
     "Panel -> D1 (blocks reverse and night drain) -> VSOL; D2 clamps surges.",
     "Panel must be 5 V nominal: CN3058E VIN is rated to 6 V.",
     "Charge current ICH = 1218 V / R3 = 0.31 A (the panel limits it to ~0.2 A).",
     "R4 + 10k NTC taped to the cell (J3): charging only between ~10 and 46 C.")
part("J1", "Connector_Generic:Conn_01x02", "SOLAR 5V", JST2, (40.64, 55.88), {"1": "SOL_RAW", "2": "GND"}, mirror="y")
part("D1", "Diode:SS34", "SS34", SMC, (53.34, 55.88), {"K": "VSOL", "A": "SOL_RAW"}, rot=180)
part("D2", "Diode:SMAJ5.0A", "SMAJ5.0A", SMA, (62.23, 59.69), {"1": "VSOL", "2": "GND"}, rot=270)
part("C1", "Device:C", "10u", C0805, (71.12, 59.69), {"1": "VSOL", "2": "GND"})
part("R4", "Device:R", "5.1k", R0805, (82.55, 59.69), {"1": "VSOL", "2": "CHG_TEMP"})
part("J3", "Connector_Generic:Conn_01x02", "NTC 10k", JST2, (74.93, 71.12), {"1": "CHG_TEMP", "2": "GND"}, mirror="y")
part("R3", "Device:R", "3.9k", R0805, (90.17, 76.2), {"1": "ISET", "2": "GND"})
part("U2", "FN:CN3058E", "CN3058E", "Package_SO:SOIC-8-1EP_3.9x4.9mm_P1.27mm_EP2.41x3.3mm_ThermalVias",
     (105.41, 63.5), {"VIN": "VSOL", "CE": "VSOL", "TEMP": "CHG_TEMP", "ISET": "ISET", "GND": "GND", "EP": "GND", "BAT": "VBAT"})
part("C2", "Device:C", "10u", C0805, (123.19, 59.69), {"1": "VBAT", "2": "GND"})
wire("J1.1", "D1.A")
wire("D1.K", "U2.VIN")                                    # VSOL rail
wire("U2.CE", (92.71, 60.96), (92.71, 55.88))
wire("R4.2", (82.55, 66.04), "U2.TEMP")
wire("J3.1", (82.55, 71.12), (82.55, 66.04))
wire("J3.2", (80.01, 78.74)); pwr("GND", (80.01, 78.74))
wire("J1.2", (48.26, 58.42), (48.26, 63.5)); pwr("GND", (48.26, 63.5))
wire("U2.ISET", (90.17, 68.58), "R3.1")
wire("U2.BAT", "C2.1")
wire((77.47, 55.88), (77.47, 50.8)); pwr("VSOL", (77.47, 50.8))
pwr("VBAT", (123.19, 55.88))

# =========================== B. Battery + 3.3 V ===========================
note(144.78, 27.94, "B. BATTERY + 3.3 V",
     "LiFePO4 32700 6 Ah (2.5-3.6 V). Q1 = reverse-polarity protection.",
     "U3 RT9080-33, 2 uA quiescent (AP2112K symbol, same SOT-23-5 pins),",
     "keeps the 3.6 V charge voltage off the ESP32-C3.")
part("J2", "Connector_Generic:Conn_01x02", "LiFePO4 32700", JST2, (147.32, 58.42), {"1": "VBAT_RAW", "2": "GND"}, mirror="y")
part("Q1", "Transistor_FET:AO3401A", "AO3401A", SOT23, (162.56, 60.96), {"G": "Q1_G", "S": "VBAT", "D": "VBAT_RAW"}, rot=90)
part("R7", "Device:R", "100k", R0805, (162.56, 72.39), {"1": "Q1_G", "2": "GND"})
part("C3", "Device:C", "47u", C1206, (172.72, 62.23), {"1": "VBAT", "2": "GND"})
part("U3", "Regulator_Linear:AP2112K-3.3", "RT9080-33GJ5", "Package_TO_SOT_SMD:SOT-23-5_HandSoldering",
     (193.04, 60.96), {"VIN": "VBAT", "EN": "VBAT", "GND": "GND", "VOUT": "+3V3"})
part("C4", "Device:C", "22u", C0805, (208.28, 62.23), {"1": "+3V3", "2": "GND"})
part("C5", "Device:C", "100n", C0805, (220.98, 62.23), {"1": "+3V3", "2": "GND"})
wire("J2.1", "Q1.D")
wire("J2.2", (154.94, 60.96), (154.94, 66.04)); pwr("GND", (154.94, 66.04))
wire("Q1.G", "R7.1")
wire("Q1.S", "U3.VIN")                                    # VBAT rail
wire("U3.EN", (182.88, 60.96), (182.88, 58.42))
wire("Q1.S", (167.64, 53.34)); pwr("VBAT", (167.64, 53.34))
wire("U3.VOUT", "C5.1")
pwr("+3V3", (220.98, 58.42))

# =========================== C. Battery / panel sense ===========================
note(238.76, 27.94, "C. SENSE DIVIDERS",
     "VBAT_ADC: 2.2M / 2.2M, always on (0.7 uA).",
     "VSOL_ADC: 1M / 470k, powered by the panel only.")
part("R8", "Device:R", "2.2M", R0805, (243.84, 55.88), {"1": "VBAT", "2": "VBAT_ADC"})
part("R9", "Device:R", "2.2M", R0805, (243.84, 67.31), {"1": "VBAT_ADC", "2": "GND"})
part("C6", "Device:C", "100n", C0805, (256.54, 63.5), {"1": "VBAT_ADC", "2": "GND"})
part("R10", "Device:R", "1M", R0805, (284.48, 55.88), {"1": "VSOL", "2": "VSOL_ADC"})
part("R11", "Device:R", "470k", R0805, (284.48, 67.31), {"1": "VSOL_ADC", "2": "GND"})
part("C7", "Device:C", "100n", C0805, (297.18, 63.5), {"1": "VSOL_ADC", "2": "GND"})
wire("R8.2", "R9.1"); wire("R8.2", "C6.1", (261.62, 59.69)); label("VBAT_ADC", (261.62, 59.69), 0)
wire("R10.2", "R11.1"); wire("R10.2", "C7.1", (302.26, 59.69)); label("VSOL_ADC", (302.26, 59.69), 0)

# =========================== D. MCU ===========================
note(25.4, 96.52, "D. ESP32-C3 + SUPPORT  (labels link U1 to the circuits it serves)",
     "Straps: IO2 and IO8 pulled up (spare), IO9 = BOOT. USB on IO18/IO19 (flash + log), UART0 on IO20/IO21.",
     "IO3 REED = setup magnet (wakes from deep sleep). IO10 LED shows through the lid window.")
esp = {"3V3": "+3V3", "GND": "GND", "EN": "EN", "IO0": "VBAT_ADC", "IO1": "VSOL_ADC", "IO2": "IO2_PU", "IO3": "REED",
       "IO4": "FLOW1", "IO5": "FLOW2", "IO6": "FLOW3", "IO7": "SENS_EN", "IO8": "IO8_PU", "IO9": "BOOT", "IO10": "LED",
       "IO18": "USB_DN", "IO19": "USB_DP", "IO20/RXD": "RXD0", "IO21/TXD": "TXD0"}
part("U1", "RF_Module:ESP32-C3-WROOM-02", "ESP32-C3-WROOM-02-N4", "RF_Module:ESP32-C3-WROOM-02", (101.6, 147.32), esp)
for pin, net in esp.items():
    if net in POWER_NETS:
        continue
    left = pin not in ("IO20/RXD", "IO21/TXD")
    tip_y = {"EN": 129.54, "IO0": 134.62, "IO1": 137.16, "IO2": 139.7, "IO3": 142.24, "IO4": 144.78, "IO5": 147.32,
             "IO6": 149.86, "IO7": 152.4, "IO8": 154.94, "IO9": 157.48, "IO10": 160.02, "IO18": 162.56, "IO19": 165.1,
             "IO20/RXD": 129.54, "IO21/TXD": 132.08}[pin]
    end = (78.74, tip_y) if left else (124.46, tip_y)
    wire("U1." + pin, end); label(net, end, 180 if left else 0)
part("C8", "Device:C", "10u", C0805, (127.0, 119.38), {"1": "+3V3", "2": "GND"})
part("C9", "Device:C", "100n", C0805, (137.16, 119.38), {"1": "+3V3", "2": "GND"})
# EN: RC reset
part("R13", "Device:R", "10k", R0805, (35.56, 118.11), {"1": "+3V3", "2": "EN"})
part("C10", "Device:C", "1u", C0805, (35.56, 125.73), {"1": "EN", "2": "GND"})
wire((27.94, 121.92), "R13.2"); label("EN", (27.94, 121.92), 180)
# BOOT button
part("R14", "Device:R", "10k", R0805, (55.88, 118.11), {"1": "+3V3", "2": "BOOT"})
part("SW1", "Switch:SW_Push", "BOOT", "Button_Switch_SMD:SW_SPST_TL3342", (55.88, 127.0), {"1": "BOOT", "2": "GND"}, rot=270)
wire((48.26, 121.92), "R14.2"); label("BOOT", (48.26, 121.92), 180)
# REED setup magnet
part("R18", "Device:R", "1M", R0805, (35.56, 143.51), {"1": "+3V3", "2": "REED"})
part("SW2", "Switch:SW_Reed", "Reed", "Diode_THT:D_DO-35_SOD27_P10.16mm_Horizontal", (35.56, 152.4), {"1": "REED", "2": "GND"}, rot=270)
part("C11", "Device:C", "100n", C0805, (43.18, 151.13), {"1": "REED", "2": "GND"})
wire((27.94, 147.32), "R18.2", "C11.1")
label("REED", (27.94, 147.32), 180)
# status LED
part("R17", "Device:R", "1k", R0805, (60.96, 151.13), {"1": "LED", "2": "LED_A"})
part("D3", "Device:LED", "GREEN", LED0805, (60.96, 158.75), {"A": "LED_A", "K": "GND"}, rot=90)
wire((53.34, 147.32), "R17.1"); label("LED", (53.34, 147.32), 180)
# strap pull-ups
part("R15", "Device:R", "10k", R0805, (33.02, 173.99), {"1": "+3V3", "2": "IO2_PU"})
part("R16", "Device:R", "10k", R0805, (58.42, 173.99), {"1": "+3V3", "2": "IO8_PU"})
wire((25.4, 177.8), "R15.2"); label("IO2_PU", (25.4, 177.8), 180)
wire((50.8, 177.8), "R16.2"); label("IO8_PU", (50.8, 177.8), 180)
# programming / jig header
part("J4", "Connector_Generic:Conn_01x08", "PROG", "Connector_PinHeader_1.27mm:PinHeader_1x08_P1.27mm_Vertical",
     (147.32, 147.32), {"1": "+3V3", "2": "GND", "3": "EN", "4": "BOOT", "5": "USB_DN", "6": "USB_DP", "7": "TXD0", "8": "RXD0"})
for n, net in ((3, "EN"), (4, "BOOT"), (5, "USB_DN"), (6, "USB_DP"), (7, "TXD0"), (8, "RXD0")):
    y = 139.7 + 2.54 * (n - 1)
    wire("J4.%d" % n, (134.62, y)); label(net, (134.62, y), 180)
wire("J4.1", (139.7, 139.7), (139.7, 134.62)); pwr("+3V3", (139.7, 134.62))

# =========================== E. Switched 5 V for the sensors ===========================
note(25.4, 182.88, "E. SENSOR POWER (switched 5 V)",
     "SENS_EN high -> Q3 on -> Q2 on -> MT3608 makes 5 V. R20 keeps it off at boot and in sleep.",
     "Q2 cuts the boost INPUT: a disabled non-synchronous boost still passes VBAT through L1 + D4.",
     "VOUT = 0.6 V x (1 + R21 / R22) = 5.0 V.")
part("R20", "Device:R", "100k", R0805, (35.56, 224.79), {"1": "SENS_EN", "2": "GND"})
part("Q3", "Transistor_FET:2N7002", "2N7002", SOT23, (45.72, 220.98), {"G": "SENS_EN", "D": "SENS_G", "S": "GND"})
part("R19", "Device:R", "100k", R0805, (48.26, 207.01), {"1": "VBAT", "2": "SENS_G"})
part("Q2", "Transistor_FET:AO3401A", "AO3401A", SOT23, (58.42, 210.82), {"G": "SENS_G", "S": "VBAT", "D": "BOOST_IN"}, mirror="x")
part("C12", "Device:C", "10u", C0805, (66.04, 224.79), {"1": "BOOST_IN", "2": "GND"})
part("L1", "Device:L", "22u CD54", L_CD54, (85.09, 213.36), {"1": "BOOST_IN", "2": "BOOST_SW"}, rot=90)
part("U4", "Regulator_Switching:MT3608", "MT3608", "Package_TO_SOT_SMD:SOT-23-6_Handsoldering", (88.9, 223.52),
     {"IN": "BOOST_IN", "EN": "BOOST_IN", "GND": "GND", "SW": "BOOST_SW", "FB": "BOOST_FB"})
part("D4", "Diode:SS34", "SS34", SMC, (104.14, 220.98), {"A": "BOOST_SW", "K": "V5_SENS"}, rot=180)
part("R21", "Device:R", "22k", R0805, (114.3, 224.79), {"1": "V5_SENS", "2": "BOOST_FB"})
part("R22", "Device:R", "3.0k", R0805, (114.3, 234.95), {"1": "BOOST_FB", "2": "GND"})
part("C13", "Device:C", "22u", C1206, (124.46, 224.79), {"1": "V5_SENS", "2": "GND"})
part("C14", "Device:C", "100n", C0805, (134.62, 224.79), {"1": "V5_SENS", "2": "GND"})
wire((27.94, 220.98), "R20.1"); wire("R20.1", "Q3.G"); label("SENS_EN", (27.94, 220.98), 180)
wire("Q3.D", "R19.2"); wire("R19.2", "Q2.G")
wire("Q2.D", (60.96, 220.98), "U4.IN")                    # BOOST_IN
wire("U4.EN", (76.2, 226.06), (76.2, 220.98))
wire((71.12, 220.98), (71.12, 213.36), "L1.1")
wire("L1.2", (99.06, 213.36), (99.06, 220.98), "U4.SW")
wire((99.06, 220.98), "D4.A")
wire("D4.K", "C14.1")                                     # V5_SENS rail
wire("U4.FB", (101.6, 226.06), (101.6, 229.87), (114.3, 229.87))
wire("R21.2", "R22.1")
pwr("V5_SENS", (134.62, 220.98))

# =========================== F. Flow inputs x3 ===========================
note(154.94, 182.88, "F. FLOW INPUTS (x3)   terminal pins: 1 = +5V, 2 = SIG, 3 = GND",
     "YF Hall sensor. 4.7k pull-up to V5_SENS, SMAJ6.0A clamp, 10k / 22k divider -> ~3.0 V high at the C3.",
     "Flow LED (1.5k + LED from V5_SENS to SIG) blinks with every pulse while the sensor is powered.",
     "Sensors are unpowered between samples, so each input then reads low and draws nothing.")
for n in range(1, 4):
    x0, y0 = 157.48 + 72.39 * (n - 1), 220.98
    sig, gpio = "FLOW%d_SIG" % n, "FLOW%d" % n
    J, RPU, TVS, RS, RPD, CF = "J%d" % (4 + n), "R%d" % (20 + 3 * n), "D%d" % (4 + n), "R%d" % (21 + 3 * n), "R%d" % (22 + 3 * n), "C%d" % (14 + n)
    RL, DL = "R%d" % (31 + n), "D%d" % (7 + n)
    part(J, "Connector:Screw_Terminal_01x03", "FLOW%d" % n, TB3, (x0, y0), {"1": "V5_SENS", "2": sig, "3": "GND"}, mirror="y")
    part(RPU, "Device:R", "4.7k", R0805, (x0 + 15.24, y0 - 11.43), {"1": "V5_SENS", "2": sig})
    part(RL, "Device:R", "1.5k", R0805, (x0 + 25.4, y0 - 11.43), {"1": "V5_SENS", "2": "FLED%d" % n})
    part(DL, "Device:LED", "GREEN", LED0805, (x0 + 25.4, y0 - 3.81), {"A": "FLED%d" % n, "K": sig}, rot=90)
    part(TVS, "Diode:SMAJ6.0A", "SMAJ6.0A", SMA, (x0 + 30.48, y0 + 3.81), {"1": sig, "2": "GND"}, rot=270)
    part(RS, "Device:R", "10k", R0805, (x0 + 38.1, y0), {"1": sig, "2": gpio}, rot=90)
    part(RPD, "Device:R", "22k", R0805, (x0 + 45.72, y0 + 3.81), {"1": gpio, "2": "GND"})
    part(CF, "Device:C", "1n", C0805, (x0 + 55.88, y0 + 3.81), {"1": gpio, "2": "GND"})
    wire(J + ".2", RS + ".1")                             # SIG line: pull-up, LED and TVS tap onto it
    wire(RPU + ".2", (x0 + 15.24, y0))
    wire(RS + ".2", (x0 + 60.96, y0))
    label(gpio, (x0 + 60.96, y0), 0)
    wire(J + ".1", (x0 + 7.62, y0 - 2.54), (x0 + 7.62, y0 - 15.24), RPU + ".1", RL + ".1")   # switched 5 V
    pwr("V5_SENS", (x0 + 25.4, y0 - 15.24))
    wire(J + ".3", (x0 + 7.62, y0 + 2.54), (x0 + 7.62, y0 + 7.62)); pwr("GND", (x0 + 7.62, y0 + 7.62))

# ERC drive flags: rails get a flag + symbol off to the side; wired nets ("WIRE") get a flag on the wire itself
PWR_FLAGS = [("GND", (330.2, 129.54)), ("VSOL", (345.44, 129.54)), ("VBAT", (360.68, 129.54)), ("V5_SENS", (375.92, 129.54)),
             ("WIRE", (68.58, 220.98))]   # BOOST_IN, after the Q2 switch

def netname(n):
    return n if n in POWER_NETS else "/" + n
