import 'dart:async';
import 'dart:convert';
import 'dart:io';
import 'dart:ui';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../config/app_config.dart';
import '../storage/auth_storage.dart';

class CrashReport {
  final String message;
  final String? stackTrace;
  final String route;
  final DateTime timestamp;
  final Map<String, dynamic>? metadata;

  CrashReport({
    required this.message,
    this.stackTrace,
    required this.route,
    required this.timestamp,
    this.metadata,
  });

  Map<String, dynamic> toJson() => {
    'message': message,
    'stackTrace': stackTrace,
    'route': route,
    'timestamp': timestamp.toIso8601String(),
    'metadata': metadata,
  };
}

class CrashReportingService {
  static final CrashReportingService instance = CrashReportingService._();
  CrashReportingService._();

  final List<CrashReport> _reports = [];
  bool _initialized = false;

  Future<Directory> _getReportsDir() async {
    try {
      final dir = Directory.systemTemp.createTemp('crash_reports_');
      return dir;
    } catch (_) {
      return Directory.systemTemp;
    }
  }

  Future<void> initialize() async {
    if (_initialized) return;
    _initialized = true;
    FlutterError.onError = (details) {
      FlutterError.presentError(details);
      _captureError(details.exceptionAsString(), details.stack?.toString());
    };
    PlatformDispatcher.instance.onError = (error, stack) {
      _captureError(error.toString(), stack.toString());
      return true;
    };
  }

  void _captureError(String message, String? stackTrace) {
    final report = CrashReport(
      message: message,
      stackTrace: stackTrace,
      route: _currentRoute ?? 'unknown',
      timestamp: DateTime.now(),
    );
    _reports.add(report);
    _logToServer(report);
    _saveToFile(report);
  }

  void captureException(dynamic error, StackTrace? stack, {Map<String, dynamic>? meta}) {
    _captureError(error.toString(), stack?.toString());
  }

  void logMessage(String message, {String? stackTrace, Map<String, dynamic>? metadata}) {
    final report = CrashReport(
      message: message,
      stackTrace: stackTrace,
      route: _currentRoute ?? 'unknown',
      timestamp: DateTime.now(),
      metadata: metadata,
    );
    _reports.add(report);
  }

  Future<void> _logToServer(CrashReport report) async {
    try {
      final token = await AuthStorage.getAccessToken();
      final client = HttpClient();
      try {
        final uri = Uri.parse(AppConfig.apiBaseUrl + '/api/logs/error');
        final request = await client.postUrl(uri);
        request.headers.set('Content-Type', 'application/json');
        if (token != null) {
          request.headers.set('Authorization', 'Bearer ' + token);
        }
        request.write(jsonEncode(report.toJson()));
        final response = await request.close();
        debugPrint('CrashReportingService: Report sent, status ' + response.statusCode.toString());
      } finally {
        client.close();
      }
    } catch (e) {
      debugPrint('CrashReportingService: Failed to send report: ' + e.toString());
    }
  }

  Future<void> _saveToFile(CrashReport report) async {
    try {
      final dir = await _getReportsDir();
      final file = File(dir.path + '/crash_' + DateTime.now().millisecondsSinceEpoch.toString() + '.json');
      await file.writeAsString(jsonEncode(report.toJson()));
      debugPrint('CrashReportingService: Report saved to ' + file.path);
    } catch (e) {
      debugPrint('CrashReportingService: Failed to save report: ' + e.toString());
    }
  }

  List<CrashReport> get recentReports => List.unmodifiable(_reports);
  bool get hasReports => _reports.isNotEmpty;

  String? _currentRoute;
  set currentRoute(String? route) => _currentRoute = route;
}

class ErrorBoundary extends ConsumerStatefulWidget {
  final Widget child;

  const ErrorBoundary({super.key, required this.child});

  @override
  ConsumerState<ErrorBoundary> createState() => _ErrorBoundaryState();
}

class _ErrorBoundaryState extends ConsumerState<ErrorBoundary> {
  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      ref.read(crashReportingProvider.notifier).initialize();
    });
  }

  @override
  Widget build(BuildContext context) {
    return _ErrorCatcher(
      onError: (error, stack) {
        CrashReportingService.instance.captureException(error, stack);
      },
      child: widget.child,
    );
  }
}

class _ErrorCatcher extends StatefulWidget {
  final Widget child;
  final void Function(dynamic error, StackTrace? stack) onError;

  const _ErrorCatcher({required this.child, required this.onError});

  @override
  State<_ErrorCatcher> createState() => _ErrorCatcherState();
}

class _ErrorCatcherState extends State<_ErrorCatcher> {
  int _errorCount = 0;

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: () => _errorCount = 0,
      child: FlutterErrorWidget(
        widget.child,
        onError: (details) {
          _errorCount++;
          widget.onError(details.exception, details.stack);
          if (_errorCount > 3) {
            _showCrashDialog();
          }
        },
      ),
    );
  }

  void _showCrashDialog() {
    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        title: Row(children: [
          const Icon(Icons.error_outline, color: Colors.red),
          const SizedBox(width: 8),
          const Text('\u062d\u062f\u062b \u062e\u0637\u0623'),
        ]),
        content: const Text('\u0639\u0630\u0631\u0627\u064b\u060c \u062d\u062f\u062b \u062e\u0637\u0623 \u063a\u064a\u0631 \u0645\u062a\u0648\u0642\u0639. \u0647\u0644 \u062a\u0631\u064a\u062f \u0625\u0639\u0627\u062f\u0629 \u062a\u0634\u063a\u064a\u0644 \u0627\u0644\u062a\u0637\u0628\u064a\u0642\u061f'),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('\u0645\u062a\u0627\u0628\u0639\u0629')),
          ElevatedButton(
            onPressed: () {
              Navigator.pop(ctx);
              _restartApp();
            },
            style: ElevatedButton.styleFrom(backgroundColor: Colors.red, foregroundColor: Colors.white),
            child: const Text('\u0625\u0639\u0627\u062f\u0629 \u062a\u0634\u063a\u064a\u0644'),
          ),
        ],
      ),
    );
  }

  void _restartApp() {
    Navigator.of(context).pushAndRemoveUntil(
      MaterialPageRoute(builder: (_) => const _RestartApp()),
      (route) => false,
    );
  }
}

class _RestartApp extends StatefulWidget {
  const _RestartApp();

  @override
  State<_RestartApp> createState() => _RestartAppState();
}

class _RestartAppState extends State<_RestartApp> {
  @override
  void initState() {
    super.initState();
    Future.delayed(const Duration(milliseconds: 100), () {
      if (mounted) Navigator.of(context).pushReplacementNamed('/splash');
    });
  }

  @override
  Widget build(BuildContext context) => const Scaffold(body: Center(child: CircularProgressIndicator()));
}

class FlutterErrorWidget extends StatefulWidget {
  final Widget child;
  final void Function(FlutterErrorDetails details) onError;

  const FlutterErrorWidget(this.child, {super.key, required this.onError});

  @override
  State<FlutterErrorWidget> createState() => _FlutterErrorWidgetState();
}

class _FlutterErrorWidgetState extends State<FlutterErrorWidget> {
  @override
  Widget build(BuildContext context) {
    return widget.child;
  }
}

final crashReportingProvider = StateNotifierProvider<CrashReportingNotifier, bool>((ref) {
  return CrashReportingNotifier();
});

class CrashReportingNotifier extends StateNotifier<bool> {
  CrashReportingNotifier() : super(false);

  Future<void> initialize() async {
    await CrashReportingService.instance.initialize();
    state = true;
  }
}

class AppErrorWidget extends StatelessWidget {
  final String message;
  final String? details;
  final VoidCallback? onRetry;

  const AppErrorWidget({
    super.key,
    required this.message,
    this.details,
    this.onRetry,
  });

  @override
  Widget build(BuildContext context) {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(32),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(Icons.error_outline, size: 64, color: Colors.red.shade300),
            const SizedBox(height: 16),
            Text(message, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w600), textAlign: TextAlign.center),
            if (details != null) ...[
              const SizedBox(height: 8),
              Text(details!, style: TextStyle(fontSize: 12, color: Colors.grey.shade500), textAlign: TextAlign.center),
            ],
            if (onRetry != null) ...[
              const SizedBox(height: 16),
              ElevatedButton.icon(
                onPressed: onRetry,
                icon: const Icon(Icons.refresh),
                label: const Text('\u0625\u0639\u0627\u062f\u0629 \u0627\u0644\u0645\u062d\u0627\u0648\u0644\u0629'),
              ),
            ],
          ],
        ),
      ),
    );
  }
}
