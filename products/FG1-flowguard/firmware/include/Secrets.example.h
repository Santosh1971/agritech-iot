#pragma once
// Copy to Secrets.h (gitignored) and fill in. CI writes Secrets.h from the
// FG1_FW_* repo secrets. Values must match units in the field and the tools:
// the flasher app's secrets.properties (OTA) and the production tester (SoftAP).
#define MQTT_USER        "CHANGE_ME"
#define MQTT_PASS        "CHANGE_ME"
#define SOFTAP_PASSWORD  "CHANGE_ME_8+"   // WPA2 needs 8+ chars
#define OTA_USERNAME     "CHANGE_ME"
#define OTA_PASSWORD     "CHANGE_ME"
