import 'package:connectivity_plus/connectivity_plus.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

final isOnlineProvider = StreamProvider<bool>((ref) {
  return Connectivity().onConnectivityChanged.map((result) {
    return result.isNotEmpty && !result.contains(ConnectivityResult.none);
  });
});

final isOfflineProvider = Provider<bool>((ref) {
  final isOnline = ref.watch(isOnlineProvider).valueOrNull ?? true;
  return !isOnline;
});
