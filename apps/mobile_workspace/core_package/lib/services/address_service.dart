import '../models/address.dart';
import '../network/api_client.dart';

class AddressService {
  final ApiClient _client;

  AddressService(this._client);

  Future<List<Address>> getAddresses() async {
    final response = await _client.get('/api/addresses');
    if (response.data['success'] != true) {
      throw Exception('Failed to load addresses');
    }
    final data = response.data['data'] as Map<String, dynamic>?;
    final addressesData = data?['addresses'];
    return (addressesData as List?)?.map((e) => Address.fromJson(e as Map<String, dynamic>)).toList() ?? [];
  }

  Future<Address> createAddress({
    required String fullAddress,
    String? title,
    String? city,
    String? area,
    bool isDefault = false,
  }) async {
    final response = await _client.post('/api/addresses', data: {
      'fullAddress': fullAddress,
      if (title != null) 'title': title,
      if (city != null) 'city': city,
      if (area != null) 'area': area,
      'isDefault': isDefault,
    });
    if (response.data['success'] != true) {
      throw Exception(response.data['message'] ?? 'Failed to create address');
    }
    final createData = response.data['data'] as Map<String, dynamic>?;
    final addrData = createData?['address'];
    if (addrData == null) throw Exception('Address data missing');
    return Address.fromJson(addrData as Map<String, dynamic>);
  }

  Future<Address> updateAddress(int id, {
    String? fullAddress,
    String? title,
    String? city,
    String? area,
    bool? isDefault,
  }) async {
    final data = <String, dynamic>{};
    if (fullAddress != null) data['fullAddress'] = fullAddress;
    if (title != null) data['title'] = title;
    if (city != null) data['city'] = city;
    if (area != null) data['area'] = area;
    if (isDefault != null) data['isDefault'] = isDefault;

    final response = await _client.patch('/api/addresses/$id', data: data);
    if (response.data['success'] != true) {
      throw Exception(response.data['message'] ?? 'Failed to update address');
    }
    final addrResponse = response.data['data'] as Map<String, dynamic>?;
    final addrData = addrResponse?['address'];
    if (addrData == null) throw Exception('Address data missing');
    return Address.fromJson(addrData as Map<String, dynamic>);
  }

  Future<void> deleteAddress(int id) async {
    final response = await _client.delete('/api/addresses/$id');
    if (response.data['success'] != true) {
      throw Exception(response.data['message'] ?? 'Failed to delete address');
    }
  }
}
