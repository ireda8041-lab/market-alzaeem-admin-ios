import 'dart:async';
import 'dart:convert';
import 'dart:io';
import 'package:flutter/foundation.dart';
import 'package:web_socket_channel/web_socket_channel.dart';
import 'package:web_socket_channel/status.dart' as status;
import '../config/app_config.dart';
import '../storage/auth_storage.dart';

enum RealtimeConnectionState { connecting, connected, disconnected, reconnecting, failed }

typedef RealtimeMessageHandler = void Function(RealtimeMessage message);

class RealtimeMessage {
  final String event;
  final Map<String, dynamic> data;
  final DateTime timestamp;

  RealtimeMessage({
    required this.event,
    required this.data,
    DateTime? timestamp,
  }) : timestamp = timestamp ?? DateTime.now();

  factory RealtimeMessage.fromJson(Map<String, dynamic> json) {
    return RealtimeMessage(
      event: json['event'] as String,
      data: json['data'] as Map<String, dynamic>? ?? {},
      timestamp: json['timestamp'] != null ? DateTime.tryParse(json['timestamp'] as String) : null,
    );
  }

  Map<String, dynamic> toJson() => {
    'event': event,
    'data': data,
    'timestamp': timestamp.toIso8601String(),
  };
}

class RealtimeClient {
  final String _baseUrl;
  WebSocketChannel? _channel;
  RealtimeConnectionState _state = RealtimeConnectionState.disconnected;
  final StreamController<RealtimeMessage> _messageController = StreamController.broadcast();
  final StreamController<RealtimeConnectionState> _stateController = StreamController.broadcast();
  Timer? _heartbeatTimer;
  Timer? _reconnectTimer;
  int _reconnectAttempts = 0;
  static const int _maxReconnectAttempts = 10;
  static const Duration _reconnectDelay = Duration(seconds: 5);
  static const Duration _heartbeatInterval = Duration(seconds: 30);
  String? _pendingToken;

  RealtimeClient({String? baseUrl}) : _baseUrl = baseUrl ?? AppConfig.apiBaseUrl;

  Stream<RealtimeMessage> get messages => _messageController.stream;
  Stream<RealtimeConnectionState> get connectionState => _stateController.stream;
  RealtimeConnectionState get currentState => _state;

  Future<void> connect() async {
    if (_state == RealtimeConnectionState.connected || _state == RealtimeConnectionState.connecting) {
      return;
    }

    _setState(RealtimeConnectionState.connecting);

    try {
      _pendingToken = await AuthStorage.getAccessToken();
      if (_pendingToken == null) {
        _setState(RealtimeConnectionState.failed);
        return;
      }

      final uri = Uri.parse(_baseUrl);
      final wsScheme = uri.scheme == 'https' ? 'wss' : 'ws';
      final wsUrl = '${wsScheme}://${uri.host}${uri.hasPort ? ':${uri.port}' : ''}/ws';
      _channel = WebSocketChannel.connect(
        Uri.parse(wsUrl),
        protocols: ['v1.market-alzaeem.realtime'],
      );

      _channel!.stream.listen(
        _onMessage,
        onError: _onError,
        onDone: _onDone,
        cancelOnError: false,
      );

      _reconnectAttempts = 0;
      debugPrint('RealtimeClient: Connected to $wsUrl');

      _send({'type': 'auth', 'token': _pendingToken});
      debugPrint('RealtimeClient: Auth sent');
    } catch (e) {
      debugPrint('RealtimeClient: Connection error: $e');
      _scheduleReconnect();
    }
  }

  void _onMessage(dynamic message) {
    try {
      final data = jsonDecode(message as String) as Map<String, dynamic>;
      final event = data['event'] as String?;

      if (event == 'auth_success') {
        debugPrint('RealtimeClient: Authenticated successfully');
        _setState(RealtimeConnectionState.connected);
        _startHeartbeat();
        return;
      }

      if (event == 'auth_error') {
        debugPrint('RealtimeClient: Auth error: ${data['data']}');
        _setState(RealtimeConnectionState.failed);
        return;
      }

      if (event == 'pong') {
        return;
      }

      if (event == 'subscribed') {
        debugPrint('RealtimeClient: Subscribed to ${data['data']?['channel']}');
        return;
      }

      if (event == 'unsubscribed') {
        debugPrint('RealtimeClient: Unsubscribed from ${data['data']?['channel']}');
        return;
      }

      if (event == 'auth_required') {
        if (_pendingToken != null) {
          _send({'type': 'auth', 'token': _pendingToken});
        }
        return;
      }

      final msg = RealtimeMessage.fromJson(data);
      _messageController.add(msg);
    } catch (e) {
      debugPrint('RealtimeClient: Failed to parse message: $e');
    }
  }

  void _onError(dynamic error) {
    debugPrint('RealtimeClient: WebSocket error: $error');
  }

  void _onDone() {
    debugPrint('RealtimeClient: Connection closed');
    _stopHeartbeat();
    if (_state != RealtimeConnectionState.disconnected) {
      _scheduleReconnect();
    }
  }

  void _scheduleReconnect() {
    _reconnectTimer?.cancel();
    if (_reconnectAttempts >= _maxReconnectAttempts) {
      _setState(RealtimeConnectionState.failed);
      return;
    }

    _reconnectAttempts++;
    _setState(RealtimeConnectionState.reconnecting);
    final delay = _reconnectDelay * _reconnectAttempts;

    debugPrint('RealtimeClient: Reconnecting in ${delay.inSeconds}s (attempt $_reconnectAttempts)');
    _reconnectTimer = Timer(delay, connect);
  }

  void _startHeartbeat() {
    _heartbeatTimer?.cancel();
    _heartbeatTimer = Timer.periodic(_heartbeatInterval, (_) {
      if (_state == RealtimeConnectionState.connected) {
        _send({'type': 'ping'});
      }
    });
  }

  void _stopHeartbeat() {
    _heartbeatTimer?.cancel();
    _heartbeatTimer = null;
  }

  void _send(Map<String, dynamic> data) {
    if (_channel == null) return;
    try {
      _channel!.sink.add(jsonEncode(data));
    } catch (e) {
      debugPrint('RealtimeClient: Send error: $e');
    }
  }

  void subscribe(String channel, {Map<String, dynamic>? params}) {
    _send({
      'type': 'subscribe',
      'channel': channel,
      'params': params ?? {},
    });
  }

  void unsubscribe(String channel) {
    _send({
      'type': 'unsubscribe',
      'channel': channel,
    });
  }

  void _setState(RealtimeConnectionState newState) {
    if (_state != newState) {
      _state = newState;
      _stateController.add(newState);
    }
  }

  Future<void> disconnect() async {
    _reconnectTimer?.cancel();
    _stopHeartbeat();
    await _channel?.sink.close(status.normalClosure);
    _channel = null;
    _setState(RealtimeConnectionState.disconnected);
    debugPrint('RealtimeClient: Disconnected');
  }

  void dispose() {
    disconnect();
    _messageController.close();
    _stateController.close();
  }
}

class SSEClient {
  final String _baseUrl;
  final StreamController<RealtimeMessage> _messageController = StreamController.broadcast();
  final StreamController<RealtimeConnectionState> _stateController = StreamController.broadcast();
  RealtimeConnectionState _state = RealtimeConnectionState.disconnected;
  StreamSubscription? _subscription;
  Timer? _reconnectTimer;
  int _reconnectAttempts = 0;

  SSEClient({String? baseUrl}) : _baseUrl = baseUrl ?? AppConfig.apiBaseUrl;

  Stream<RealtimeMessage> get messages => _messageController.stream;
  Stream<RealtimeConnectionState> get connectionState => _stateController.stream;
  RealtimeConnectionState get currentState => _state;

  Future<void> connect() async {
    if (_state == RealtimeConnectionState.connected || _state == RealtimeConnectionState.connecting) {
      return;
    }

    _setState(RealtimeConnectionState.connecting);

    try {
      final token = await AuthStorage.getAccessToken();
      if (token == null) {
        _setState(RealtimeConnectionState.failed);
        return;
      }

      final base = _baseUrl.endsWith('/') ? _baseUrl.substring(0, _baseUrl.length - 1) : _baseUrl;
      final sseUrl = '$base/api/realtime/stream?token=$token';
      final client = HttpClient();
      final request = await client.getUrl(Uri.parse(sseUrl));
      request.headers.set('Accept', 'text/event-stream');
      request.headers.set('Cache-Control', 'no-cache');

      final response = await request.close();
      _state = RealtimeConnectionState.connected;
      _stateController.add(_state);
      _reconnectAttempts = 0;

      final decoder = Utf8Decoder();
      String buffer = '';

      await for (final chunk in response) {
        buffer += decoder.convert(chunk);
        final lines = buffer.split('\n');
        buffer = lines.removeLast();

        for (final line in lines) {
          if (line.startsWith('data: ')) {
            try {
              final data = line.substring(6);
              if (data.isNotEmpty && data != '[DONE]') {
                final json = jsonDecode(data) as Map<String, dynamic>;
                final msg = RealtimeMessage.fromJson(json);
                _messageController.add(msg);
              }
            } catch (e) {
              debugPrint('SSEClient: Parse error: $e');
            }
          }
        }
      }
    } catch (e) {
      debugPrint('SSEClient: Connection error: $e');
      _scheduleReconnect();
    }
  }

  void _scheduleReconnect() {
    _reconnectTimer?.cancel();
    if (_reconnectAttempts >= 10) {
      _setState(RealtimeConnectionState.failed);
      return;
    }

    _reconnectAttempts++;
    _setState(RealtimeConnectionState.reconnecting);
    final delay = Duration(seconds: 5 * _reconnectAttempts);

    _reconnectTimer = Timer(delay, connect);
  }

  void _setState(RealtimeConnectionState newState) {
    if (_state != newState) {
      _state = newState;
      _stateController.add(newState);
    }
  }

  Future<void> disconnect() async {
    _reconnectTimer?.cancel();
    await _subscription?.cancel();
    _setState(RealtimeConnectionState.disconnected);
  }

  void dispose() {
    disconnect();
    _messageController.close();
    _stateController.close();
  }
}