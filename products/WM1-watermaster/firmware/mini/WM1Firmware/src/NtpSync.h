#pragma once
#include <Arduino.h>
#include <time.h>
#include <Preferences.h>
#include "Config.h"
#include "Ds1307Clock.h"

// Sets the DS1307 from internet time when on WiFi. Policy (0.4.11, per
// product owner): the RTC has a backup battery, so NTP is only a weekly
// correction, never something the board waits for.
//   - due when: the chip has no valid time / is halted, OR the last
//     successful sync (saved in NVS, survives reboots) is a week old
//   - each attempt waits at most 4 s, never blocks loop()
//   - no answer: keep the RTC time, try again 30 min later (while on WiFi)
//   - "Sync time from phone" in the app still sets it by hand any time
//
// Wall-clock convention: the RTC holds IST and this firmware treats it as
// if it were UTC (see Ds1307Clock::syncFromUnix). So configTime() gets
// offset 0 (TZ stays UTC; Scheduler's localtime/mktime unchanged) and the
// IST offset is added here, as the app's rtc_sync does on the phone.
class NtpSync {
public:
  void loop(bool staConnected, Ds1307Clock& clk) {
    uint32_t ms = millis();
    if (!_loaded) {
      _loaded = true;
      Preferences p; p.begin(NVS_NAMESPACE, true);
      _lastSyncWall = p.getUInt("ntp_last", 0);
      p.end();
    }
    if (!staConnected) { _waiting = false; return; }

    if (_waiting) {
      time_t utc = time(nullptr);
      if (utc > 1700000000) { _finish(clk, utc + IST_OFFSET_SEC); return; }
      if (ms - _start > ATTEMPT_MS) {
        _waiting = false;
        _nextTryMs = ms + RETRY_MS;
        _retryPending = true;
        Serial.println("[NTP] No answer in 4 s — keeping RTC time, will try again in 30 min");
      }
      return;
    }

    if (_retryPending && (int32_t)(ms - _nextTryMs) < 0) return;
    if (ms - _lastDueCheckMs < 60000UL && _lastDueCheckMs != 0 && !_retryPending) return;
    _lastDueCheckMs = ms;

    bool rtcBad = !clk.isRunning();
    bool stale  = _lastSyncWall == 0 ||
                  (clk.hasTime() && (uint32_t)clk.now() - _lastSyncWall > WEEK_SEC);
    if (!rtcBad && !stale) { _retryPending = false; return; }

    configTime(0, 0, "in.pool.ntp.org", "asia.pool.ntp.org", "pool.ntp.org");
    Serial.printf("[NTP] Syncing time (%s)...\n", rtcBad ? "RTC not set" : "weekly check");
    _waiting = true;
    _start = ms;
  }

private:
  void _finish(Ds1307Clock& clk, time_t wall) {
    _waiting = false;
    _retryPending = false;
    bool rtcWasOk = clk.isRunning();
    long drift = (long)(wall - clk.now());
    if (!rtcWasOk || drift > 2 || drift < -2) {
      clk.syncFromUnix((uint32_t)wall, "internet (NTP)");
      Serial.printf("[NTP] RTC corrected (was %s, off by %lds)\n", rtcWasOk ? "running" : "not set", drift);
    } else {
      Serial.printf("[NTP] RTC already correct (off by %lds)\n", drift);
    }
    _lastSyncWall = (uint32_t)wall;
    Preferences p; p.begin(NVS_NAMESPACE, false);
    p.putUInt("ntp_last", _lastSyncWall);
    p.end();
  }

  static constexpr long     IST_OFFSET_SEC = 19800;                 // UTC+5:30
  static constexpr uint32_t ATTEMPT_MS     = 4000;                  // never wait longer
  static constexpr uint32_t RETRY_MS       = 30UL * 60UL * 1000UL;  // after a failed attempt
  static constexpr uint32_t WEEK_SEC       = 7UL * 24UL * 3600UL;
  bool     _loaded = false, _waiting = false, _retryPending = false;
  uint32_t _start = 0, _nextTryMs = 0, _lastDueCheckMs = 0, _lastSyncWall = 0;
};
