import '../network/api_client.dart';
import '../models/wallet.dart';

class WalletService {
  final ApiClient _client;

  WalletService(this._client);

  Future<Wallet> getWallet() async {
    final response = await _client.get('/api/wallet');
    if (response.data['success'] != true) {
      throw Exception('Failed to load wallet');
    }
    final data = response.data['data'] as Map<String, dynamic>?;
    final walletData = data?['wallet'];
    if (walletData == null) throw Exception('Wallet data missing');
    return Wallet.fromJson(walletData as Map<String, dynamic>);
  }

  Future<List<WalletTransaction>> getTransactions({int page = 1, int limit = 20}) async {
    final response = await _client.get('/api/wallet/transactions', queryParameters: {'page': page, 'limit': limit});
    if (response.data['success'] != true) {
      throw Exception('Failed to load transactions');
    }
    final txData = response.data['data'] as Map<String, dynamic>?;
    final list = txData?['transactions'] as List?;
    return list?.map((e) => WalletTransaction.fromJson(e as Map<String, dynamic>)).toList() ?? [];
  }

  Future<double> redeemPoints(int points) async {
    final response = await _client.post('/api/wallet/redeem', data: {'points': points});
    if (response.data['success'] != true) {
      throw Exception('Failed to redeem points');
    }
    final redeemData = response.data['data'] as Map<String, dynamic>?;
    return ((redeemData?['discount'] as num?)?.toDouble() ?? 0);
  }

  Future<String> getReferralCode() async {
    final response = await _client.get('/api/referral');
    if (response.data['success'] != true) {
      throw Exception('Failed to get referral code');
    }
    final referralData = response.data['data'] as Map<String, dynamic>?;
    return (referralData?['code'] as String?) ?? '';
  }

  Future<void> applyReferralCode(String code) async {
    final response = await _client.post('/api/referral/apply', data: {'code': code});
    if (response.data['success'] != true) {
      throw Exception(response.data['message'] ?? 'Failed to apply referral code');
    }
  }
}
