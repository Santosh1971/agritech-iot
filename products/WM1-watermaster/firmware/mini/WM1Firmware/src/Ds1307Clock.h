#pragma once
#include <Arduino.h>
#include <Wire.h>
#include <time.h>

// Same manual-I2C DS1307 access the bench sketches already proved out,
// wrapped as a class so main.cpp and CommandHandler can share one
// instance instead of duplicating free functions.
class Ds1307Clock {
public:
  static constexpr uint8_t ADDR = 0x68;

  bool begin() { return _resync(); }

  // millis()-derived, re-based from the chip once at begin()/every
  // syncFromUnix() — matches the bench sketches' approach so behavior
  // (including the clock-jump guard in Scheduler) doesn't change.
  time_t now() { return _baseEpoch + (millis() - _baseMillis) / 1000; }

  // CH (Clock Halt) bit, register 0 bit 7 — 0 means the oscillator is
  // running. A DS1307 that has never been set (or lost its backup
  // battery) reads this as halted, which is the "RTC not set, schedules
  // won't trigger" signal shown on the Dashboard.
  bool isRunning() {
    // 0.4.11: cached. Re-read from the chip at most once a minute, with
    // retries, and a failed read keeps the last good answer -- one I2C
    // glitch used to show "RTC not set" in the app (tester, office WiFi).
    uint32_t ms = millis();
    if (!_runningKnown || ms - _lastCheckMs > 60000UL) {
      _lastCheckMs = ms;
      uint8_t raw;
      for (uint8_t i = 0; i < 3; i++) {
        if (_readReg(0, raw)) { _running = (raw & 0x80) == 0; _runningKnown = true; break; }
        delay(2);
      }
      // Hourly, re-base now() on the chip (keeps millis() drift out).
      if (_running && ms - _lastResyncMs > 3600000UL) _resync();
    }
    return _runningKnown && _running && _haveTime;
  }

  bool hasTime() const { return _haveTime; }

  // From the clock kept by now() (based on the last good chip read), not a
  // fresh I2C read on every status message (0.4.11).
  String dateString() {
    if (!_haveTime) return "--/--/----";
    time_t t = now(); struct tm tm; gmtime_r(&t, &tm);
    char buf[11];
    snprintf(buf, sizeof(buf), "%02d/%02d/%04d", tm.tm_mday, tm.tm_mon + 1, tm.tm_year + 1900);
    return String(buf);
  }

  String timeString() {
    if (!_haveTime) return "--:--";
    time_t t = now(); struct tm tm; gmtime_r(&t, &tm);
    char buf[6];
    snprintf(buf, sizeof(buf), "%02d:%02d", tm.tm_hour, tm.tm_min);
    return String(buf);
  }

  // unixTime follows FG1's established convention (RTCManager::syncFromUnix
  // paired with the app's rtc_sync call): the app reinterprets the
  // phone's LOCAL wall-clock fields as if they were UTC before sending,
  // because this RTC stores raw wall-clock, not a true UTC epoch.
  // gmtime() here undoes that same reinterpretation, so the two sides
  // cancel out. Do not "fix" this to a real timezone conversion on only
  // one side — that would shift every scheduled time by the local
  // UTC offset.
  void syncFromUnix(uint32_t unixTime, const char* source = "phone") {
    time_t t = (time_t)unixTime;
    struct tm utc;
    gmtime_r(&t, &utc);
    _writeFull(utc);   // writing the seconds register also clears CH (starts the chip)
    if (!_resync()) {  // chip unreadable right now: still use the time we were given
      _baseEpoch = t; _baseMillis = millis(); _haveTime = true;
    }
    _running = true; _runningKnown = true; _lastCheckMs = millis();
    Serial.printf("[RTC] Synced from %s — %s %s\n", source, dateString().c_str(), timeString().c_str());
  }

private:
  static uint8_t _bcd2dec(uint8_t v) { return ((v / 16) * 10) + (v % 16); }
  static uint8_t _dec2bcd(uint8_t v) { return ((v / 10) * 16) + (v % 10); }

  bool _readReg(uint8_t reg, uint8_t& out) {
    Wire.beginTransmission(ADDR);
    Wire.write(reg);
    if (Wire.endTransmission() != 0) return false;
    Wire.requestFrom(ADDR, 1);
    if (Wire.available() < 1) return false;
    out = Wire.read();
    return true;
  }

  bool _readFull(struct tm& out) {
    Wire.beginTransmission(ADDR);
    Wire.write(0x00);
    if (Wire.endTransmission() != 0) return false;
    Wire.requestFrom(ADDR, 7);
    if (Wire.available() < 7) return false;
    out.tm_sec  = _bcd2dec(Wire.read() & 0x7F);
    out.tm_min  = _bcd2dec(Wire.read());
    out.tm_hour = _bcd2dec(Wire.read() & 0x3F);
    Wire.read();  // day-of-week, unused — we compute our own
    out.tm_mday = _bcd2dec(Wire.read());
    out.tm_mon  = _bcd2dec(Wire.read()) - 1;
    out.tm_year = _bcd2dec(Wire.read()) + 100;
    out.tm_isdst = 0;
    return true;
  }

  void _writeFull(struct tm& t) {
    Wire.beginTransmission(ADDR);
    Wire.write(0x00);
    Wire.write(_dec2bcd(t.tm_sec));
    Wire.write(_dec2bcd(t.tm_min));
    Wire.write(_dec2bcd(t.tm_hour));
    Wire.write(1);  // day-of-week, unused by our code
    Wire.write(_dec2bcd(t.tm_mday));
    Wire.write(_dec2bcd(t.tm_mon + 1));
    Wire.write(_dec2bcd(t.tm_year - 100));
    Wire.endTransmission();
  }

  bool _resync() {
    struct tm t;
    for (uint8_t i = 0; i < 3; i++) {
      if (_readFull(t) && t.tm_mon >= 0 && t.tm_mon < 12 && t.tm_mday >= 1 && t.tm_mday <= 31 &&
          t.tm_hour < 24 && t.tm_min < 60) {
        _baseEpoch = mktime(&t);
        _baseMillis = millis();
        _lastResyncMs = _baseMillis;
        _haveTime = true;
        return true;
      }
      delay(2);
    }
    return false;
  }

  time_t _baseEpoch = 0;
  uint32_t _baseMillis = 0;
  bool _haveTime = false, _running = false, _runningKnown = false;
  uint32_t _lastCheckMs = 0, _lastResyncMs = 0;
};
