import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_map/flutter_map.dart';
import 'package:latlong2/latlong.dart';
import 'package:core_package/core_package.dart';
import 'package:url_launcher/url_launcher.dart';
import '../../services/branch_providers.dart';
import '../../services/branch_service.dart';

class BranchesScreen extends ConsumerStatefulWidget {
  const BranchesScreen({super.key});

  @override
  ConsumerState<BranchesScreen> createState() => _BranchesScreenState();
}

class _BranchesScreenState extends ConsumerState<BranchesScreen> {
  final MapController _mapController = MapController();

  void _callBranch(String phone) async {
    final uri = Uri.parse('tel:$phone');
    if (await canLaunchUrl(uri)) await launchUrl(uri);
  }

  void _navigateToBranch(double lat, double lng) async {
    final uri = Uri.parse('https://www.google.com/maps/dir/?api=1&destination=$lat,$lng');
    if (await canLaunchUrl(uri)) await launchUrl(uri);
  }

  void _showBranchDetails(CustomerBranch branch) {
    showModalBottomSheet(
      context: context,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(20)),
      ),
      builder: (_) => _BranchDetailsSheet(branch: branch),
    );
  }

  @override
  Widget build(BuildContext context) {
    final branchesAsync = ref.watch(branchesProvider);

    return Scaffold(
      appBar: AppBar(title: const Text('فروعنا')),
      body: branchesAsync.when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (_, __) => ErrorState(
          message: 'فشل تحميل الفروع',
          onRetry: () => ref.invalidate(branchesProvider),
        ),
        data: (branches) {
          if (branches.isEmpty) {
            return RefreshIndicator(
              onRefresh: () async => ref.invalidate(branchesProvider),
              child: ListView(
                physics: const AlwaysScrollableScrollPhysics(),
                children: [
                  SizedBox(height: MediaQuery.of(context).size.height * 0.3),
                  const EmptyState(icon: Icons.store, title: 'لا توجد فروع متاحة'),
                ],
              ),
            );
          }
          return Column(
            children: [
              _buildMap(branches),
              Expanded(
                child: RefreshIndicator(
                  onRefresh: () async => ref.invalidate(branchesProvider),
                  child: ListView.builder(
                    padding: const EdgeInsets.all(12),
                    physics: const AlwaysScrollableScrollPhysics(),
                    itemCount: branches.length,
                    itemBuilder: (_, i) => _BranchCard(
                      branch: branches[i],
                      onTap: () => _showBranchDetails(branches[i]),
                      onCall: branches[i].phone != null
                          ? () => _callBranch(branches[i].phone!)
                          : null,
                      onNavigate: branches[i].latitude != null &&
                              branches[i].longitude != null
                          ? () => _navigateToBranch(
                                branches[i].latitude!,
                                branches[i].longitude!,
                              )
                          : null,
                    ),
                  ),
                ),
              ),
            ],
          );
        },
      ),
    );
  }

  Widget _buildMap(List<CustomerBranch> branches) {
    final withCoords = branches
        .where((b) => b.latitude != null && b.longitude != null)
        .toList();

    if (withCoords.isEmpty) {
      return const SizedBox(height: 200, child: Center(child: Text('لا تتوفر إحداثيات للفروع')));
    }

    double minLat = withCoords.first.latitude!;
    double maxLat = withCoords.first.latitude!;
    double minLng = withCoords.first.longitude!;
    double maxLng = withCoords.first.longitude!;

    for (final b in withCoords) {
      if (b.latitude! < minLat) minLat = b.latitude!;
      if (b.latitude! > maxLat) maxLat = b.latitude!;
      if (b.longitude! < minLng) minLng = b.longitude!;
      if (b.longitude! > maxLng) maxLng = b.longitude!;
    }

    final center = LatLng((minLat + maxLat) / 2, (minLng + maxLng) / 2);
    final zoom = withCoords.length > 1 ? 10.0 : 12.0;

    return SizedBox(
      height: 250,
      child: FlutterMap(
        mapController: _mapController,
        options: MapOptions(
          initialCenter: center,
          initialZoom: zoom,
        ),
        children: [
          TileLayer(
            urlTemplate: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
            userAgentPackageName: 'customer_app',
          ),
          MarkerLayer(
            markers: withCoords.map((branch) {
              return Marker(
                point: LatLng(branch.latitude!, branch.longitude!),
                width: 40,
                height: 40,
                child: GestureDetector(
                  onTap: () => _showBranchDetails(branch),
                  child: Icon(
                    Icons.location_on,
                    color: branch.isOpen ? AppTheme.primaryColor : Colors.grey,
                    size: 36,
                  ),
                ),
              );
            }).toList(),
          ),
        ],
      ),
    );
  }
}

class _BranchCard extends StatelessWidget {
  final CustomerBranch branch;
  final VoidCallback onTap;
  final VoidCallback? onCall;
  final VoidCallback? onNavigate;

  const _BranchCard({
    required this.branch,
    required this.onTap,
    this.onCall,
    this.onNavigate,
  });

  @override
  Widget build(BuildContext context) {
    return Card(
      margin: const EdgeInsets.only(bottom: 12),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(16),
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Container(
                    padding: const EdgeInsets.all(10),
                    decoration: BoxDecoration(
                      color: branch.isOpen ? AppTheme.primaryLight : Colors.red.shade50,
                      borderRadius: BorderRadius.circular(12),
                    ),
                    child: Icon(
                      Icons.store,
                      color: branch.isOpen ? AppTheme.primaryColor : Colors.red,
                      size: 22,
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          branch.name,
                          style: const TextStyle(
                            fontSize: 16,
                            fontWeight: FontWeight.bold,
                          ),
                        ),
                        const SizedBox(height: 4),
                        Row(
                          children: [
                            Container(
                              padding: const EdgeInsets.symmetric(
                                horizontal: 8,
                                vertical: 3,
                              ),
                              decoration: BoxDecoration(
                                color: branch.isOpen
                                    ? AppTheme.primaryLight
                                    : Colors.red.shade50,
                                borderRadius: BorderRadius.circular(6),
                              ),
                              child: Text(
                                branch.statusText,
                                style: TextStyle(
                                  color: branch.isOpen
                                      ? AppTheme.primaryColor
                                      : Colors.red,
                                  fontSize: 11,
                                  fontWeight: FontWeight.w600,
                                ),
                              ),
                            ),
                            if (branch.distance != null) ...[
                              const SizedBox(width: 8),
                              Text(
                                '${branch.distance!.toStringAsFixed(1)} كم',
                                style: TextStyle(
                                  color: Colors.grey.shade500,
                                  fontSize: 12,
                                ),
                              ),
                            ],
                          ],
                        ),
                      ],
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 12),
              Divider(height: 1, color: Colors.grey.shade200),
              const SizedBox(height: 12),
              _infoRow(
                Icons.location_on_outlined,
                branch.address,
              ),
              if (branch.workingHours != null) ...[
                const SizedBox(height: 6),
                _infoRow(Icons.access_time, branch.workingHours!),
              ],
              if (onCall != null || onNavigate != null) ...[
                const SizedBox(height: 14),
                Row(
                  children: [
                    if (onCall != null)
                      Expanded(
                        child: SizedBox(
                          height: 40,
                          child: OutlinedButton.icon(
                            onPressed: onCall,
                            icon: const Icon(Icons.phone, size: 18),
                            label: const Text('اتصال'),
                            style: OutlinedButton.styleFrom(
                              side: const BorderSide(color: AppTheme.primaryColor),
                              shape: RoundedRectangleBorder(
                                borderRadius: BorderRadius.circular(10),
                              ),
                            ),
                          ),
                        ),
                      ),
                    if (onCall != null && onNavigate != null)
                      const SizedBox(width: 8),
                    if (onNavigate != null)
                      Expanded(
                        child: SizedBox(
                          height: 40,
                          child: ElevatedButton.icon(
                            onPressed: onNavigate,
                            icon: const Icon(Icons.directions, size: 18),
                            label: const Text('الاتجاهات'),
                            style: ElevatedButton.styleFrom(
                              shape: RoundedRectangleBorder(
                                borderRadius: BorderRadius.circular(10),
                              ),
                            ),
                          ),
                        ),
                      ),
                  ],
                ),
              ],
            ],
          ),
        ),
      ),
    );
  }

  Widget _infoRow(IconData icon, String text) {
    return Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Icon(icon, size: 16, color: Colors.grey.shade500),
        const SizedBox(width: 6),
        Expanded(
          child: Text(
            text,
            style: TextStyle(color: Colors.grey.shade600, fontSize: 13),
          ),
        ),
      ],
    );
  }
}

class _BranchDetailsSheet extends StatelessWidget {
  final CustomerBranch branch;

  const _BranchDetailsSheet({required this.branch});

  void _callBranch(BuildContext context, String phone) async {
    final uri = Uri.parse('tel:$phone');
    if (await canLaunchUrl(uri)) await launchUrl(uri);
  }

  void _navigateToBranch(BuildContext context, double lat, double lng) async {
    final uri = Uri.parse('https://www.google.com/maps/dir/?api=1&destination=$lat,$lng');
    if (await canLaunchUrl(uri)) await launchUrl(uri);
  }

  @override
  Widget build(BuildContext context) {
    final hasNav = branch.latitude != null && branch.longitude != null;
    return Padding(
      padding: const EdgeInsets.fromLTRB(24, 12, 24, 24),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Center(
            child: Container(
              width: 40,
              height: 4,
              decoration: BoxDecoration(
                color: Colors.grey.shade300,
                borderRadius: BorderRadius.circular(2),
              ),
            ),
          ),
          const SizedBox(height: 20),
          Row(
            children: [
              Container(
                padding: const EdgeInsets.all(12),
                decoration: BoxDecoration(
                  color: AppTheme.primaryLight,
                  borderRadius: BorderRadius.circular(14),
                ),
                child: const Icon(
                  Icons.store,
                  color: AppTheme.primaryColor,
                  size: 28,
                ),
              ),
              const SizedBox(width: 14),
              Expanded(
                child: Text(
                  branch.name,
                  style: const TextStyle(
                    fontSize: 20,
                    fontWeight: FontWeight.bold,
                  ),
                ),
              ),
              Container(
                padding: const EdgeInsets.symmetric(
                  horizontal: 12,
                  vertical: 6,
                ),
                decoration: BoxDecoration(
                  color: branch.isOpen
                      ? AppTheme.primaryLight
                      : Colors.red.shade50,
                  borderRadius: BorderRadius.circular(10),
                ),
                child: Text(
                  branch.statusText,
                  style: TextStyle(
                    color:
                        branch.isOpen ? AppTheme.primaryColor : Colors.red,
                    fontWeight: FontWeight.bold,
                    fontSize: 13,
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 20),
          _detailRow(Icons.location_on_outlined, branch.address),
          if (branch.phone != null) ...[
            const SizedBox(height: 10),
            _detailRow(Icons.phone, branch.phone!),
          ],
          if (branch.workingHours != null) ...[
            const SizedBox(height: 10),
            _detailRow(Icons.access_time, branch.workingHours!),
          ],
          if (branch.distance != null) ...[
            const SizedBox(height: 10),
            _detailRow(Icons.near_me, '${branch.distance!.toStringAsFixed(1)} كم'),
          ],
          const SizedBox(height: 24),
          Row(
            children: [
              if (branch.phone != null)
                Expanded(
                  child: SizedBox(
                    height: 48,
                    child: ElevatedButton.icon(
                      onPressed: () => _callBranch(context, branch.phone!),
                      icon: const Icon(Icons.phone, size: 20),
                      label: const Text('اتصال'),
                      style: ElevatedButton.styleFrom(
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(12),
                        ),
                      ),
                    ),
                  ),
                ),
              if (branch.phone != null && hasNav) const SizedBox(width: 12),
              if (hasNav)
                Expanded(
                  child: SizedBox(
                    height: 48,
                    child: ElevatedButton.icon(
                      onPressed: () => _navigateToBranch(
                        context,
                        branch.latitude!,
                        branch.longitude!,
                      ),
                      icon: const Icon(Icons.directions, size: 20),
                      label: const Text('الاتجاهات'),
                      style: ElevatedButton.styleFrom(
                        backgroundColor: AppTheme.secondaryColor,
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(12),
                        ),
                      ),
                    ),
                  ),
                ),
            ],
          ),
        ],
      ),
    );
  }

  Widget _detailRow(IconData icon, String text) {
    return Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Icon(icon, size: 20, color: Colors.grey.shade500),
        const SizedBox(width: 10),
        Expanded(
          child: Text(
            text,
            style: const TextStyle(fontSize: 14),
          ),
        ),
      ],
    );
  }
}
