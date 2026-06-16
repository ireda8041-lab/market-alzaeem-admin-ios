import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:core_package/core_package.dart';
import 'branch_service.dart';

final branchServiceProvider = Provider<BranchService>((ref) {
  return BranchService(ref.watch(apiClientProvider));
});

final branchesProvider = FutureProvider.autoDispose<List<CustomerBranch>>((ref) {
  return ref.watch(branchServiceProvider).getBranches();
});

final selectedBranchProvider = StateProvider<CustomerBranch?>((ref) => null);
