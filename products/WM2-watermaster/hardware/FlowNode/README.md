# WM2 FlowNode v0.2: solar WiFi 3-channel flow transmitter

This board measures up to three drip-line flow sensors far from the WM2 WaterMaster and reports over the farm WiFi, so no cable needs to be buried. It runs from a small solar panel and a LiFePO4 cell, and powers the flow sensors only while it samples them.

- **MCU:** ESP32-C3-WROOM-02, on farm WiFi. It sends UDP reports to WM2 on the local network.
- **Sensors:** 3 × YF Hall flow sensors (3-wire, 5 V), on pluggable 5.08 mm terminals, each with a flow LED.
- **Power:** 5 V / 1 W solar panel → CN3058E charger → LiFePO4 32700 (6 Ah) → RT9080 LDO → 3.3 V.
- **Enclosure:** REI Solar AC-DC IP box, 180 × 130 × 100 mm, clear lid (the same box as WPC master). The panel is glued under the lid.

The charger, LDO and battery circuit is the same as TH2-FieldNode.

## Status

| Item | State |
|---|---|
| Specification | Claude Doc *WM2 FlowNode specification* (https://claude.ai/artifact/3P3VsW5yTAT4LYJqb7EdM8), 2026-12-13 |
| Schematic | **v0.2 (2026-12-13)**, 73 parts, redrawn in the wired house style: blocks A to F read left to right, with wires, junction dots and a note per block. Rails (GND, +3V3, VBAT, VSOL, V5_SENS) are power symbols; labels only where a signal crosses blocks. ERC reports 0 violations, and KiCad's netlist matches `design.py` pin for pin (185 pins, 37 nets). |
| v0.2 part changes | 0805/1206 hand-solder footprints; flow-input TVS SMAJ6.0A (SMA, was SOD-323); D1/D4 SS34 (SMC); L1 CD54 22 uH (**footprint is a 5040 stand-in; make a CD54 footprint before the PCB**); a flow LED per input (LED + 1.5k from V5_SENS to SIG: blinks with the pulses, no GPIO). |
| PCB | Not started. Target **100 x 50 mm** (two per 100 x 100 panel); measure the box floor and bosses first. |

## Pin map (ESP32-C3)

| Function | GPIO |
|---|---|
| VBAT_ADC (2.2M/2.2M divider) | IO0 |
| VSOL_ADC (1M/470k divider, powered by the panel) | IO1 |
| REED setup magnet (deep-sleep wake, opens the SoftAP) | IO3 |
| FLOW1 / FLOW2 / FLOW3 pulses | IO4 / IO5 / IO6 |
| SENS_EN (switches 5 V to the sensors) | IO7 |
| LED | IO10 |
| BOOT | IO9 |
| Spare, pulled up (strapping pins) | IO2, IO8 |
| USB D−/D+ (flash + log), UART0 | IO18/IO19, IO20/IO21, on J4 |

## Design notes

- **Solar panel must be 5 V nominal** (open-circuit voltage ≤ 6.2 V): the CN3058E input is rated to 6 V. A 6 V panel opens at about 7 V with no load. D2 (SMAJ5.0A) clamps surges only; it cannot absorb the panel's continuous current.
- **Sensor power switch:** IO7 → Q3 → Q2 cuts the boost converter's *input*. Disabling the MT3608 alone is not enough: a non-synchronous boost still passes the battery voltage to its output through L1 and D4. R20 keeps the sensors off at boot and in deep sleep.
- **Flow input:** 4.7k pull-up to the switched 5 V, PESD5V0 ESD diode, then a 10k/22k divider, giving about 3.0 V high at the C3. With the sensors off, the input reads low and draws nothing.
- **Charging temperature:** R4 (5.1k) and a 10k B3950 NTC taped to the cell (J3). This assumes the CN3058E stops charging when TEMP is outside 45–80 % of VIN, which gives about 10–46 °C. **Check this against the datasheet before the first build.**
- **Box temperature:** firmware reads the C3's internal temperature sensor; there is no separate box sensor.

## Regenerate

`tools/design.py` defines every part and net.

```bash
cd products/WM2-watermaster/hardware/FlowNode
python3 tools/gen_sch.py      # checks every pin's net, then writes the schematic, FN.kicad_sym, tools/netlist.json
```
