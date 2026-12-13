import 'dart:async';
import 'dart:convert';
import 'dart:io';
import 'package:mqtt_client/mqtt_client.dart';
import 'package:mqtt_client/mqtt_server_client.dart';
import 'device_service.dart';
import '../models/device_status.dart';
import '../models/history_entry.dart';
import '../models/cycle.dart';

class MqttService implements DeviceService {
  // Was hardcoded to the AlgoMomentum VPS IP (87.76.191.157) — a
  // genuinely different, auth-required broker from what firmware
  // actually defaults to. That mismatch meant the app and device could
  // never rendezvous over Cloud mode even when both had real internet.
  static const String _broker = 'mqtt.agrisenseandcontrol.in';
  // Broker login is compiled in at build time, never kept in this (public) repo:
  //   flutter build appbundle --dart-define-from-file=secrets.json
  // (secrets.json is gitignored; copy secrets.example.json). Without it Cloud mode can't log in.
  static const String _mqttUser = String.fromEnvironment('FG1_MQTT_USER');
  static const String _mqttPass = String.fromEnvironment('FG1_MQTT_PASS');
  static const int    _port   = 1883;

  // Topics are now scoped to a specific physical device via its 4-char
  // MAC suffix (entered by the user in Settings — see
  // deviceSuffixProvider) — previously a fixed 'SWC_001' shared by every
  // device, so with more than one device in Cloud mode, a command meant
  // for one would reach all of them, and their retained status topics
  // would overwrite each other.
  final String deviceSuffix;
  late final String _topicStatus, _topicCmd, _topicHistory, _topicCycles, _topicLwt, _topicCyclesConfig;

  MqttService({required this.deviceSuffix}) {
    final base = 'agrisense/FG1/SWC_001_$deviceSuffix';
    _topicStatus  = '$base/status';
    _topicCmd     = '$base/command';
    _topicHistory = '$base/history';
    _topicCycles  = '$base/cycles';
    _topicLwt     = '$base/lwt';
    // Separate, retained-message topic for pushing cycle-schedule
    // updates — distinct from the ephemeral _topicCmd (correct for
    // one-shot actions, wrong for a schedule update: if the device is
    // offline when a new schedule is saved, a non-retained message on
    // _topicCmd is simply lost forever). Retaining this message means
    // the broker holds it and delivers it the instant the device
    // reconnects and subscribes — no separate firmware-side "pending
    // command queue" needed, MQTT's own retain mechanism does the job.
    _topicCyclesConfig = '$base/cycles_config';
  }

  MqttServerClient? _client;
  bool _isConnecting = false;

  final _statusController    = StreamController<DeviceStatus>.broadcast();
  final _historyController   = StreamController<List<HistoryEntry>>.broadcast();
  final _cyclesController    = StreamController<List<Cycle>>.broadcast();
  final _connectedController = StreamController<bool>.broadcast();
  // Separate from _connectedController — see device_service.dart's
  // deviceOnlineStream doc comment. Starts unknown (no value emitted)
  // until either a real LWT message arrives or the broker connection
  // itself drops (which we can confidently call "not online" — we can't
  // BE sure the device is up if we can't even ask the broker).
  final _deviceOnlineController = StreamController<bool>.broadcast();

  Stream<DeviceStatus>       get statusStream    => _statusController.stream;
  Stream<List<HistoryEntry>> get historyStream   => _historyController.stream;
  Stream<List<Cycle>>        get cyclesStream    => _cyclesController.stream;
  Stream<bool>               get connectedStream => _connectedController.stream;
  Stream<bool>               get deviceOnlineStream => _deviceOnlineController.stream;

  bool get isConnected =>
      _client?.connectionStatus?.state == MqttConnectionState.connected;

  Future<bool> connect() async {
    if (_isConnecting) return false;
    _isConnecting = true;

    try { _client?.disconnect(); } catch (_) {}
    _client = null;

    final clientId = 'swc_app_${DateTime.now().millisecondsSinceEpoch}';
    _client = MqttServerClient.withPort(_broker, clientId, _port);
    _client!.logging(on: false);
    _client!.keepAlivePeriod = 30;
    _client!.connectTimeoutPeriod = 10000;
    _client!.onDisconnected = _onDisconnected;
    _client!.onConnected    = _onConnected;

    if (_mqttUser.isEmpty) {
      print('[MQTT] Built without FG1_MQTT_USER/FG1_MQTT_PASS (--dart-define-from-file=secrets.json): broker will refuse the login');
    }
    final connMsg = MqttConnectMessage()
        .withClientIdentifier(clientId)
        .authenticateAs(_mqttUser, _mqttPass)
        .startClean();
    _client!.connectionMessage = connMsg;

    try {
      await _client!.connect();
    } on SocketException catch (e) {
      print('[MQTT] Socket error: $e');
      _isConnecting = false;
      _connectedController.add(false);
      return false;
    } on NoConnectionException catch (e) {
      print('[MQTT] No connection: $e');
      _isConnecting = false;
      _connectedController.add(false);
      return false;
    } catch (e) {
      print('[MQTT] Connect error: $e');
      _isConnecting = false;
      _connectedController.add(false);
      return false;
    }

    if (_client!.connectionStatus!.state != MqttConnectionState.connected) {
      print('[MQTT] Not connected: ${_client!.connectionStatus!.returnCode}');
      _isConnecting = false;
      _connectedController.add(false);
      return false;
    }

    print('[MQTT] Connected — subscribing');
    _client!.subscribe(_topicStatus,  MqttQos.atMostOnce);
    _client!.subscribe(_topicHistory, MqttQos.atMostOnce);
    _client!.subscribe(_topicCycles,  MqttQos.atMostOnce);
    _client!.subscribe(_topicLwt,     MqttQos.atMostOnce);

    _client!.updates?.listen(
      (List<MqttReceivedMessage<MqttMessage>> msgs) {
        for (final msg in msgs) {
          try {
            final pub     = msg.payload as MqttPublishMessage;
            final payload = MqttPublishPayload.bytesToStringAsString(
                                pub.payload.message);
            print('[MQTT] Received on ${msg.topic}: $payload');
            _handleMessage(msg.topic, payload);
          } catch (e) {
            print('[MQTT] Message error: $e');
          }
        }
      },
      onError: (e) => print('[MQTT] Stream error: $e'),
      cancelOnError: false,
    );

    _isConnecting = false;
    _connectedController.add(true);
    return true;
  }

  void _handleMessage(String topic, String payload) {
    try {
      if (topic == _topicStatus) {
        final json = jsonDecode(payload) as Map<String, dynamic>;
        _statusController.add(DeviceStatus.fromJson(json));
      } else if (topic == _topicHistory) {
        final list = (jsonDecode(payload) as List)
            .map((e) => HistoryEntry.fromJson(e as Map<String, dynamic>))
            .toList();
        _historyController.add(list);
      } else if (topic == _topicCycles) {
        final list = (jsonDecode(payload) as List)
            .map((e) => Cycle.fromJson(e as Map<String, dynamic>))
            .toList();
        _cyclesController.add(list);
      } else if (topic == _topicLwt) {
        // {"online": true} on device connect, {"online": false} pushed by
        // the broker itself (as the device's Last Will) if it disconnects
        // uncleanly (power loss, WiFi drop) — this is the actual signal
        // for "is the device physically reachable right now", unlike
        // connectedStream which only reflects the phone's own link to
        // the broker.
        final json = jsonDecode(payload) as Map<String, dynamic>;
        _deviceOnlineController.add(json['online'] == true);
      }
    } catch (e) {
      print('[MQTT] Parse error on $topic: $e');
    }
  }

  void _publish(Map<String, dynamic> payload) {
    if (!isConnected) { print('[MQTT] Not connected'); return; }
    try {
      final builder = MqttClientPayloadBuilder();
      builder.addString(jsonEncode(payload));
      _client!.publishMessage(_topicCmd, MqttQos.atMostOnce, builder.payload!);
    } catch (e) {
      print('[MQTT] Publish error: $e');
    }
  }

  // Publishes with the MQTT retain flag set, to _topicCyclesConfig
  // specifically — see that field's doc comment. Only needs a live link
  // to the BROKER (always up on the VPS), not to the device itself: the
  // broker holds the message and delivers it whenever the device next
  // subscribes, whether that's instantly (device currently online) or
  // after a real delay (device was offline when this was sent).
  void _publishRetained(String topic, Map<String, dynamic> payload) {
    if (!isConnected) { print('[MQTT] Not connected'); return; }
    try {
      final builder = MqttClientPayloadBuilder();
      builder.addString(jsonEncode(payload));
      _client!.publishMessage(topic, MqttQos.atLeastOnce, builder.payload!, retain: true);
    } catch (e) {
      print('[MQTT] Publish error: $e');
    }
  }

  void manualOn()                  => _publish({'cmd': 'manual_on'});
  @override
  void sendRaw(Map<String, dynamic> payload) => _publish(payload);
  void manualOff()                 => _publish({'cmd': 'manual_off'});
  void manualLiters(double liters) => _publish({'cmd': 'manual_liters', 'liters': liters});
  void stopCycle()                 => _publish({'cmd': 'stop_cycle'});
  void pauseCycle()                => _publish({'cmd': 'pause_cycle'});
  void resumeCycle()               => _publish({'cmd': 'resume_cycle'});
  void getHistory()                => _publish({'cmd': 'get_history'});

  // Firmware stores RTC timestamps as IST wall-clock fields treated as UTC
  // (see RTCManager::syncFromTm) — so range queries must encode from/to the
  // same way: take the wall-clock date/time fields and reinterpret as UTC,
  // rather than converting through the phone's real timezone offset.
  int _deviceEpoch(DateTime wallClock) => DateTime.utc(
        wallClock.year, wallClock.month, wallClock.day,
        wallClock.hour, wallClock.minute, wallClock.second,
      ).millisecondsSinceEpoch ~/ 1000;

  void getHistoryRange(DateTime from, DateTime to) => _publish({
        'cmd': 'get_history_range',
        'from': _deviceEpoch(from),
        'to': _deviceEpoch(to),
      });
  void getCycles()                 => _publish({'cmd': 'get_cycles'});
  void setCycles(List<Cycle> cycles) => _publishRetained(_topicCyclesConfig, {
        'cmd': 'set_cycles',
        'cycles': cycles.map((c) => c.toJson()).toList(),
      });

  void _onConnected()    => _connectedController.add(true);
  void _onDisconnected() {
    print('[MQTT] Disconnected — retrying in 5s');
    _connectedController.add(false);
    // Can't confirm the device is online if we can't even reach the
    // broker to ask — treat broker disconnect as device-unknown/offline
    // too, rather than leaving the last LWT value (possibly stale
    // "online:true" from before the broker link itself dropped) standing.
    _deviceOnlineController.add(false);
    Future.delayed(const Duration(seconds: 5), () {
      if (!isConnected) connect();
    });
  }

  void dispose() {
    _statusController.close();
    _historyController.close();
    _cyclesController.close();
    _connectedController.close();
    _deviceOnlineController.close();
    try { _client?.disconnect(); } catch (_) {}
  }
}
