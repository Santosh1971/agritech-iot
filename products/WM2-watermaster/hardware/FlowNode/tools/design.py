"""WM2 FlowNode v0.1 - single source of truth for parts and nets.

Solar wireless 3-channel flow transmitter for WM2 WaterMaster (REI Solar AC-DC IP box 180x130x100,
clear lid). ESP32-C3-WROOM-02 on farm WiFi, 5 V solar panel -> CN3058E -> LiFePO4 32700,
RT9080 LDO, MT3608 5 V boost switched by a P-FET so the YF Hall flow sensors are powered only while
sampling. Forked from TH2-FieldNode (same charger / LDO / battery block).

Net names follow KiCad's convention for local labels on the root sheet ("/NAME");
power nets (GND, +3V3) are global.
"""

PROJECT = "WM2-FlowNode"
POWER_NETS = {"GND", "+3V3"}

# ---- parts --------------------------------------------------------------------
# (ref, lib_id, value, footprint, sch_xy, {pin (number or name): net})
# Unlisted pins are marked no-connect in the schematic.
P = []
def part(ref, lib, val, fp, xy, pins, **kw):
    P.append(dict(ref=ref, lib=lib, value=val, fp=fp, xy=xy, pins=pins, **kw))

R0603 = "Resistor_SMD:R_0603_1608Metric"
C0603 = "Capacitor_SMD:C_0603_1608Metric"
C0805 = "Capacitor_SMD:C_0805_2012Metric"
C1206 = "Capacitor_SMD:C_1206_3216Metric"
LED0603 = "LED_SMD:LED_0603_1608Metric"
SOT23 = "Package_TO_SOT_SMD:SOT-23"
SMA = "Diode_SMD:D_SMA"
SOD323 = "Diode_SMD:D_SOD-323"
JST2 = "Connector_JST:JST_PH_S2B-PH-SM4-TB_1x02-1MP_P2.00mm_Horizontal"
TB3 = "TerminalBlock_Phoenix:TerminalBlock_Phoenix_MKDS-1,5-3-5.08_1x03_P5.08mm_Horizontal"

# ---- Solar input: 5 V panel (Voc <= 6.2 V; CN3058E VIN max 6 V) -------------------------------
part("J1", "Connector_Generic:Conn_01x02", "SOLAR 5V 1W", JST2, (30.48, 63.5), {"1": "SOL_RAW", "2": "GND"})
part("D1", "Diode:SS14", "SS14", SMA, (50.8, 58.42), {"K": "VSOL", "A": "SOL_RAW"})
part("D2", "Diode:SMAJ5.0A", "SMAJ5.0A", SMA, (63.5, 71.12), {"1": "VSOL", "2": "GND"})
part("C1", "Device:C", "10u", C0805, (76.2, 63.5), {"1": "VSOL", "2": "GND"})

# ---- LiFePO4 charger: CN3058E, 3.6 V CV, ICH = 1218 V / R3 = 0.31 A (panel-limited to ~0.2 A) ----
part("U2", "FN:CN3058E", "CN3058E", "Package_SO:SOIC-8-1EP_3.9x4.9mm_P1.27mm_EP2.41x3.3mm_ThermalVias",
     (127.0, 71.12), {"VIN": "VSOL", "CE": "VSOL", "TEMP": "CHG_TEMP", "ISET": "ISET", "GND": "GND", "EP": "GND",
                      "BAT": "VBAT"})
part("R3", "Device:R", "3.9k", R0603, (111.76, 96.52), {"1": "ISET", "2": "GND"})
# NTC on the cell: R4 from VSOL + 10k B3950 to GND. TEMP window 45-80 % of VIN -> charge ~10..46 C
part("R4", "Device:R", "5.1k", R0603, (91.44, 78.74), {"1": "VSOL", "2": "CHG_TEMP"})
part("J3", "Connector_Generic:Conn_01x02", "NTC 10k B3950 (on cell)", JST2, (88.9, 101.6), {"1": "CHG_TEMP", "2": "GND"})
part("C2", "Device:C", "10u", C0805, (152.4, 63.5), {"1": "VBAT", "2": "GND"})

# ---- Battery: LiFePO4 32700 6 Ah in a wired holder + P-FET reverse protection ----------
part("J2", "Connector_Generic:Conn_01x02", "LiFePO4 32700", JST2, (175.26, 71.12), {"1": "VBAT_RAW", "2": "GND"})
part("Q1", "Transistor_FET:AO3401A", "AO3401A", SOT23, (200.66, 63.5), {"G": "Q1_G", "S": "VBAT", "D": "VBAT_RAW"})
part("R7", "Device:R", "100k", R0603, (200.66, 86.36), {"1": "Q1_G", "2": "GND"})
part("C3", "Device:C", "47u", C1206, (215.9, 63.5), {"1": "VBAT", "2": "GND"})

# ---- 3V3 LDO: RT9080-33 (2 uA Iq); charge voltage 3.6 V is the C3 absolute max ------------
part("U3", "Regulator_Linear:AP2112K-3.3", "RT9080-33GJ5", "Package_TO_SOT_SMD:SOT-23-5", (243.84, 66.04),
     {"VIN": "VBAT", "EN": "VBAT", "GND": "GND", "VOUT": "+3V3"})
part("C4", "Device:C", "22u", C0805, (266.7, 63.5), {"1": "+3V3", "2": "GND"})
part("C5", "Device:C", "100n", C0603, (279.4, 63.5), {"1": "+3V3", "2": "GND"})

# ---- Sense: VBAT 2.2M/2.2M (0.7 uA), VSOL 1M/470k (panel-powered only) ------------------
part("R8", "Device:R", "2.2M", R0603, (304.8, 55.88), {"1": "VBAT", "2": "VBAT_ADC"})
part("R9", "Device:R", "2.2M", R0603, (304.8, 83.82), {"1": "VBAT_ADC", "2": "GND"})
part("C6", "Device:C", "100n", C0603, (292.1, 71.12), {"1": "VBAT_ADC", "2": "GND"})
part("R10", "Device:R", "1M", R0603, (337.82, 55.88), {"1": "VSOL", "2": "VSOL_ADC"})
part("R11", "Device:R", "470k", R0603, (337.82, 83.82), {"1": "VSOL_ADC", "2": "GND"})
part("C7", "Device:C", "100n", C0603, (325.12, 71.12), {"1": "VSOL_ADC", "2": "GND"})

# ---- MCU: ESP32-C3-WROOM-02 ------------------------------------------------------
esp = {"3V3": "+3V3", "GND": "GND", "EN": "EN",
       "IO0": "VBAT_ADC", "IO1": "VSOL_ADC", "IO2": "IO2_PU", "IO3": "REED", "IO4": "FLOW1", "IO5": "FLOW2",
       "IO6": "FLOW3", "IO7": "SENS_EN", "IO8": "IO8_PU", "IO9": "BOOT", "IO10": "LED",
       "IO18": "USB_DN", "IO19": "USB_DP", "IO20/RXD": "RXD0", "IO21/TXD": "TXD0"}
part("U1", "RF_Module:ESP32-C3-WROOM-02", "ESP32-C3-WROOM-02-N4", "RF_Module:ESP32-C3-WROOM-02",
     (215.9, 162.56), esp)
part("C8", "Device:C", "10u", C0805, (127.0, 139.7), {"1": "+3V3", "2": "GND"})
part("C9", "Device:C", "100n", C0603, (139.7, 139.7), {"1": "+3V3", "2": "GND"})
part("R13", "Device:R", "10k", R0603, (40.64, 139.7), {"1": "+3V3", "2": "EN"})
part("C10", "Device:C", "1u", C0603, (40.64, 160.02), {"1": "EN", "2": "GND"})
part("R14", "Device:R", "10k", R0603, (58.42, 139.7), {"1": "+3V3", "2": "BOOT"})
part("SW1", "Switch:SW_Push", "BOOT (inside)", "Button_Switch_SMD:SW_SPST_TL3342", (58.42, 162.56), {"1": "BOOT", "2": "GND"})
# Strap pull-ups: IO2 and IO8 must be high at boot; both left spare
part("R15", "Device:R", "10k", R0603, (76.2, 139.7), {"1": "+3V3", "2": "IO2_PU"})
part("R16", "Device:R", "10k", R0603, (93.98, 139.7), {"1": "+3V3", "2": "IO8_PU"})

# Status LED (visible through the clear lid window)
part("R17", "Device:R", "1k", R0603, (281.94, 139.7), {"1": "LED", "2": "LED_A"})
part("D3", "Device:LED", "GREEN", LED0603, (281.94, 162.56), {"A": "LED_A", "K": "GND"})
# Setup reed: hold a magnet on the box -> REED low -> deep-sleep wake + SoftAP (box stays shut)
part("R18", "Device:R", "1M", R0603, (304.8, 139.7), {"1": "+3V3", "2": "REED"})
part("SW2", "Switch:SW_Reed", "MKA-10110 reed", "Diode_THT:D_DO-35_SOD27_P10.16mm_Horizontal",
     (304.8, 162.56), {"1": "REED", "2": "GND"})
part("C11", "Device:C", "100n", C0603, (322.58, 160.02), {"1": "REED", "2": "GND"})

# Programming / jig pads: native USB (flash + log) and UART0
part("J4", "Connector_Generic:Conn_01x08", "PROG", "Connector_PinHeader_1.27mm:PinHeader_1x08_P1.27mm_Vertical",
     (358.14, 172.72), {"1": "+3V3", "2": "GND", "3": "EN", "4": "BOOT", "5": "USB_DN", "6": "USB_DP",
                        "7": "TXD0", "8": "RXD0"})

# ---- Sensor power: Q2 high-side P-FET cuts the boost input (a disabled non-sync boost still
#      passes VIN to its output), MT3608 -> 5 V for the YF Hall sensors only while sampling ----
part("Q2", "Transistor_FET:AO3401A", "AO3401A", SOT23, (40.64, 215.9), {"G": "SENS_G", "S": "VBAT", "D": "BOOST_IN"})
part("R19", "Device:R", "100k", R0603, (55.88, 208.28), {"1": "VBAT", "2": "SENS_G"})
part("Q3", "Transistor_FET:2N7002", "2N7002", SOT23, (55.88, 233.68), {"D": "SENS_G", "S": "GND", "G": "SENS_EN"})
part("R20", "Device:R", "100k", R0603, (71.12, 241.3), {"1": "SENS_EN", "2": "GND"})
part("C12", "Device:C", "10u", C0805, (83.82, 215.9), {"1": "BOOST_IN", "2": "GND"})
part("L1", "Device:L", "22u", "Inductor_SMD:L_Sunlord_MWSA0412S", (101.6, 208.28), {"1": "BOOST_IN", "2": "BOOST_SW"})
part("U4", "Regulator_Switching:MT3608", "MT3608", "Package_TO_SOT_SMD:SOT-23-6", (124.46, 220.98),
     {"IN": "BOOST_IN", "EN": "BOOST_IN", "GND": "GND", "SW": "BOOST_SW", "FB": "BOOST_FB"})
part("D4", "Diode:SS14", "SS14", SMA, (149.86, 213.36), {"A": "BOOST_SW", "K": "V5_SENS"})
# VOUT = 0.6 V x (1 + R21/R22) = 5.0 V
part("R21", "Device:R", "22k", R0603, (165.1, 215.9), {"1": "V5_SENS", "2": "BOOST_FB"})
part("R22", "Device:R", "3.0k", R0603, (165.1, 241.3), {"1": "BOOST_FB", "2": "GND"})
part("C13", "Device:C", "22u", C1206, (180.34, 215.9), {"1": "V5_SENS", "2": "GND"})
part("C14", "Device:C", "100n", C0603, (193.04, 215.9), {"1": "V5_SENS", "2": "GND"})

# ---- 3 flow inputs (YF Hall, 3-wire): pull-up to the switched 5 V, ESD, 10k/22k divider -> ~3.0 V high
for n in range(1, 4):
    bx = 215.9 + 58.42 * (n - 1)
    sig, gpio = "FLOW%d_SIG" % n, "FLOW%d" % n
    part("J%d" % (4 + n), "Connector:Screw_Terminal_01x03", "FLOW%d +5V/SIG/GND" % n, TB3, (bx, 226.06),
         {"1": "V5_SENS", "2": sig, "3": "GND"})
    part("R%d" % (20 + 3 * n), "Device:R", "4.7k", R0603, (bx + 12.7, 213.36), {"1": "V5_SENS", "2": sig})
    part("D%d" % (4 + n), "Device:D_TVS", "PESD5V0S1BL", SOD323, (bx + 22.86, 233.68), {"A1": sig, "A2": "GND"})
    part("R%d" % (21 + 3 * n), "Device:R", "10k", R0603, (bx + 33.02, 215.9), {"1": sig, "2": gpio})
    part("R%d" % (22 + 3 * n), "Device:R", "22k", R0603, (bx + 43.18, 241.3), {"1": gpio, "2": "GND"})
    part("C%d" % (14 + n), "Device:C", "1n", C0603, (bx + 50.8, 241.3), {"1": gpio, "2": "GND"})

PWR_FLAGS = [("GND", (200.66, 116.84)), ("VSOL", (213.36, 116.84)), ("VBAT", (226.06, 116.84)),
             ("BOOST_IN", (238.76, 116.84))]

def netname(n):
    return n if n in POWER_NETS else "/" + n
