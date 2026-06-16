import 'package:audioplayers/audioplayers.dart';
import 'package:flutter/foundation.dart';

class RingtoneService {
  static final AudioPlayer _player = AudioPlayer();
  static bool _isPlaying = false;
  static bool _muted = false;

  static bool get isPlaying => _isPlaying;
  static bool get isMuted => _muted;

  static void setMuted(bool value) {
    _muted = value;
    if (_muted && _isPlaying) {
      _player.pause();
    } else if (!_muted && _isPlaying) {
      _player.resume();
    }
  }

  static Future<void> playNewOrderRingtone() async {
    if (_isPlaying || _muted) return;
    _isPlaying = true;

    try {
      await _player.setSource(AssetSource('sounds/cash_register.wav'));
      await _player.setReleaseMode(ReleaseMode.loop);
      await _player.setVolume(1.0);
      await _player.resume();
    } catch (e) {
      debugPrint('RingtoneService: Failed to play WAV asset: $e');
      try {
        await _player.setSource(AssetSource('sounds/cash_register.mp3'));
        await _player.setReleaseMode(ReleaseMode.loop);
        await _player.setVolume(1.0);
        await _player.resume();
      } catch (e2) {
        debugPrint('RingtoneService: Failed to play MP3 asset: $e2');
        try {
          await _player.setSource(UrlSource('https://www.soundjay.com/misc/sounds/bell-ringing-05.mp3'));
          await _player.setReleaseMode(ReleaseMode.loop);
          await _player.setVolume(1.0);
          await _player.resume();
        } catch (e3) {
          debugPrint('RingtoneService: Failed to play fallback sound: $e3');
          _isPlaying = false;
        }
      }
    }
  }

  static Future<void> stopRingtone() async {
    if (!_isPlaying) return;
    _isPlaying = false;
    try {
      await _player.stop();
    } catch (e) {
      debugPrint('RingtoneService: stop error: $e');
    }
  }

  static Future<void> dispose() async {
    await stopRingtone();
    _player.dispose();
  }
}
