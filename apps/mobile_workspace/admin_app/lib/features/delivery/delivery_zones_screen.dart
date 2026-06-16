import 'dart:io';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:core_package/core_package.dart';
import 'package:intl/intl.dart';
import '../../providers.dart';
import '../../services/admin_delivery_zones_service.dart';

class DeliveryZonesScreen extends ConsumerStatefulWidget {
  const DeliveryZonesScreen({super.key});

  @override
  ConsumerState<DeliveryZonesScreen> createState() => _DeliveryZonesScreenState();
}

class _DeliveryZonesScreenState extends ConsumerState<DeliveryZonesScreen> {
  List<DeliveryZone> _zones = [];
  bool _loading = true;
  String? _error;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() { _loading = true; _error = null; });
    try {
      final zones = await ref.read(adminDeliveryZonesServiceProvider).getZones();
      if (!mounted) return;
      setState(() { _zones = zones; _loading = false; });
    } catch (e) {
      if (!mounted) return;
      String msg = 'تعذر تحميل مناطق التوصيل';
      if (e is SocketException) { msg = 'تحقق من الاتصال بالإنترنت'; } else if (e.toString().contains('TimeoutException') || e.toString().contains('timeout')) { msg = 'انتهاء وقت الطلب'; }
      setState(() { _error = msg; _loading = false; });
    }
  }

  Future<void> _showZoneDialog({DeliveryZone? zone}) async {
    final nameCtrl = TextEditingController(text: zone?.name ?? '');
    final descCtrl = TextEditingController(text: zone?.description ?? '');
    final feeCtrl = TextEditingController(text: zone != null ? zone.deliveryFee.toString() : '');
    final freeThresholdCtrl = TextEditingController(
      text: zone?.freeDeliveryThreshold != null ? zone!.freeDeliveryThreshold.toString() : '',
    );
    final estCtrl = TextEditingController(text: zone != null ? zone.estimatedMinutes.toString() : '30');
    final areasCtrl = TextEditingController(text: zone != null ? zone.areas.join(', ') : '');
    bool isActive = zone?.isActive ?? true;
    final formKey = GlobalKey<FormState>();

    final result = await showDialog<Map<String, dynamic>>(
      context: context,
      barrierDismissible: false,
      builder: (ctx) => AlertDialog(
        title: Text(zone == null ? 'إضافة منطقة توصيل' : 'تعديل منطقة التوصيل'),
        content: Form(
          key: formKey,
          child: SingleChildScrollView(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                TextFormField(
                  controller: nameCtrl,
                  decoration: const InputDecoration(labelText: 'اسم المنطقة', border: OutlineInputBorder()),
                  validator: (v) => (v == null || v.trim().isEmpty) ? 'الحقل مطلوب' : null,
                ),
                const SizedBox(height: 12),
                TextFormField(
                  controller: descCtrl,
                  decoration: const InputDecoration(labelText: 'الوصف', border: OutlineInputBorder()),
                  maxLines: 2,
                ),
                const SizedBox(height: 12),
                TextFormField(
                  controller: feeCtrl,
                  decoration: const InputDecoration(labelText: 'رسوم التوصيل', border: OutlineInputBorder(), suffixText: 'ج.م'),
                  keyboardType: TextInputType.number,
                  validator: (v) {
                    if (v == null || v.trim().isEmpty) return 'الحقل مطلوب';
                    if (double.tryParse(v) == null) return 'أدخل رقماً صحيحاً';
                    return null;
                  },
                ),
                const SizedBox(height: 12),
                TextFormField(
                  controller: freeThresholdCtrl,
                  decoration: const InputDecoration(
                    labelText: 'حد الطلب المجاني (اختياري)', border: OutlineInputBorder(), suffixText: 'ج.م',
                  ),
                  keyboardType: TextInputType.number,
                ),
                const SizedBox(height: 12),
                TextFormField(
                  controller: estCtrl,
                  decoration: const InputDecoration(labelText: 'الوقت المقدر (دقيقة)', border: OutlineInputBorder()),
                  keyboardType: TextInputType.number,
                  validator: (v) {
                    if (v == null || v.trim().isEmpty) return 'الحقل مطلوب';
                    if (int.tryParse(v) == null) return 'أدخل رقماً صحيحاً';
                    return null;
                  },
                ),
                const SizedBox(height: 12),
                TextFormField(
                  controller: areasCtrl,
                  decoration: const InputDecoration(
                    labelText: 'المناطق (مفصولة بفواصل)', border: OutlineInputBorder(),
                    hintText: 'مثال: حي النزهة, شارع الملك, المنطقة الصناعية',
                  ),
                  maxLines: 2,
                ),
                const SizedBox(height: 12),
                SwitchListTile(
                  title: const Text('نشط'),
                  value: isActive,
                  onChanged: (v) => isActive = v,
                  contentPadding: EdgeInsets.zero,
                ),
              ],
            ),
          ),
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('إلغاء')),
          ElevatedButton(
            onPressed: () {
              if (!formKey.currentState!.validate()) return;
              Navigator.pop(ctx, {
                'name': nameCtrl.text.trim(),
                'description': descCtrl.text.trim().isEmpty ? null : descCtrl.text.trim(),
                'deliveryFee': double.parse(feeCtrl.text.trim()),
                'freeDeliveryThreshold': freeThresholdCtrl.text.trim().isEmpty ? null : double.tryParse(freeThresholdCtrl.text.trim()),
                'estimatedMinutes': int.parse(estCtrl.text.trim()),
                'areas': areasCtrl.text.trim().isEmpty ? <String>[] : areasCtrl.text.trim().split(',').map((e) => e.trim()).where((e) => e.isNotEmpty).toList(),
                'isActive': isActive,
              });
            },
            child: Text(zone == null ? 'إضافة' : 'حفظ'),
          ),
        ],
      ),
    );

    if (result == null) return;

    try {
      final svc = ref.read(adminDeliveryZonesServiceProvider);
      final now = DateTime.now();
      if (zone == null) {
        await svc.createZone(DeliveryZone(
          id: 0,
          name: result['name'] as String,
          description: result['description'] as String?,
          deliveryFee: result['deliveryFee'] as double,
          freeDeliveryThreshold: result['freeDeliveryThreshold'] as double?,
          estimatedMinutes: result['estimatedMinutes'] as int,
          areas: (result['areas'] as List).cast<String>(),
          isActive: result['isActive'] as bool,
          createdAt: now,
        ));
      } else {
        await svc.updateZone(zone.id, DeliveryZone(
          id: zone.id,
          name: result['name'] as String,
          description: result['description'] as String?,
          deliveryFee: result['deliveryFee'] as double,
          freeDeliveryThreshold: result['freeDeliveryThreshold'] as double?,
          estimatedMinutes: result['estimatedMinutes'] as int,
          areas: (result['areas'] as List).cast<String>(),
          isActive: result['isActive'] as bool,
          createdAt: zone.createdAt,
        ));
      }
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(
        content: Text(zone == null ? 'تمت إضافة المنطقة' : 'تم تحديث المنطقة'),
        backgroundColor: AppTheme.successColor,
      ));
      _load();
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(
        content: Text(e.toString().replaceFirst('Exception: ', '')),
        backgroundColor: AppTheme.errorColor,
      ));
    }
  }

  Future<void> _deleteZone(DeliveryZone zone) async {
    final confirm = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('حذف منطقة التوصيل'),
        content: Text('هل أنت متأكد من حذف "${zone.name}"؟'),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('تراجع')),
          ElevatedButton(
            onPressed: () => Navigator.pop(ctx, true),
            style: ElevatedButton.styleFrom(backgroundColor: AppTheme.errorColor, foregroundColor: Colors.white),
            child: const Text('حذف'),
          ),
        ],
      ),
    );
    if (confirm != true) return;
    try {
      await ref.read(adminDeliveryZonesServiceProvider).deleteZone(zone.id);
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(
        content: Text('تم حذف المنطقة'),
        backgroundColor: AppTheme.errorColor,
      ));
      _load();
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(
        content: Text(e.toString().replaceFirst('Exception: ', '')),
        backgroundColor: AppTheme.errorColor,
      ));
    }
  }

  Future<void> _toggleZone(DeliveryZone zone) async {
    try {
      await ref.read(adminDeliveryZonesServiceProvider).toggleZone(zone.id, !zone.isActive);
      if (!mounted) return;
      _load();
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(
        content: Text(e.toString().replaceFirst('Exception: ', '')),
        backgroundColor: AppTheme.errorColor,
      ));
    }
  }

  @override
  Widget build(BuildContext context) {
    final fmt = NumberFormat('#,##0', 'en_US');

    return Scaffold(
      appBar: AppBar(
        title: const Text('مناطق التوصيل'),
        centerTitle: true,
        actions: [
          IconButton(icon: const Icon(Icons.refresh), onPressed: _load),
        ],
      ),
      floatingActionButton: FloatingActionButton(
        onPressed: () => _showZoneDialog(),
        child: const Icon(Icons.add),
      ),
      body: _buildBody(fmt),
    );
  }

  Widget _buildBody(NumberFormat fmt) {
    if (_loading) {
      return ListView.builder(
        itemCount: 6,
        padding: const EdgeInsets.all(12),
        itemBuilder: (_, __) => const Padding(
          padding: EdgeInsets.only(bottom: 12),
          child: Card(child: ShimmerListTile()),
        ),
      );
    }

    if (_error != null) {
      return ErrorState(message: _error!, onRetry: _load);
    }

    if (_zones.isEmpty) {
      return const EmptyState(
        icon: Icons.map_outlined,
        title: 'لا توجد مناطق توصيل',
        subtitle: 'اضغط على زر + لإضافة منطقة جديدة',
      );
    }

    return RefreshIndicator(
      onRefresh: _load,
      child: ListView.builder(
        padding: const EdgeInsets.all(12),
        itemCount: _zones.length,
        itemBuilder: (_, index) {
          final zone = _zones[index];
          return Card(
            margin: const EdgeInsets.only(bottom: 12),
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Container(
                        padding: const EdgeInsets.all(10),
                        decoration: BoxDecoration(
                          color: AppTheme.primaryColor.withValues(alpha: 0.1),
                          borderRadius: BorderRadius.circular(12),
                        ),
                        child: const Icon(Icons.map, color: AppTheme.primaryColor, size: 24),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(zone.name, style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 15)),
                            if (zone.description != null && zone.description!.isNotEmpty) ...[
                              const SizedBox(height: 2),
                              Text(zone.description!, style: TextStyle(fontSize: 12, color: Colors.grey.shade600)),
                            ],
                          ],
                        ),
                      ),
                      Column(
                        crossAxisAlignment: CrossAxisAlignment.end,
                        children: [
                          Container(
                            padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                            decoration: BoxDecoration(
                              color: zone.isActive ? AppTheme.successColor.withValues(alpha: 0.1) : Colors.grey.withValues(alpha: 0.1),
                              borderRadius: BorderRadius.circular(6),
                            ),
                            child: Text(
                              zone.isActive ? 'نشط' : 'غير نشط',
                              style: TextStyle(
                                fontSize: 11,
                                fontWeight: FontWeight.w600,
                                color: zone.isActive ? AppTheme.successColor : Colors.grey,
                              ),
                            ),
                          ),
                          const SizedBox(height: 4),
                          Text('${zone.areas.length} مناطق', style: TextStyle(fontSize: 11, color: Colors.grey.shade500)),
                        ],
                      ),
                    ],
                  ),
                  const SizedBox(height: 12),
                  Row(
                    children: [
                      _InfoChip(
                        icon: Icons.monetization_on,
                        label: '${fmt.format(zone.deliveryFee)} ج.م',
                        color: AppTheme.primaryColor,
                      ),
                      const SizedBox(width: 8),
                      _InfoChip(
                        icon: Icons.timer,
                        label: '${zone.estimatedMinutes} دقيقة',
                        color: AppTheme.warningColor,
                      ),
                      if (zone.freeDeliveryThreshold != null) ...[
                        const SizedBox(width: 8),
                        _InfoChip(
                          icon: Icons.card_giftcard,
                          label: 'مجاني فوق ${fmt.format(zone.freeDeliveryThreshold!)} ج.م',
                          color: AppTheme.successColor,
                        ),
                      ],
                    ],
                  ),
                  if (zone.areas.isNotEmpty) ...[
                    const SizedBox(height: 10),
                    Wrap(
                      spacing: 4,
                      runSpacing: 4,
                      children: zone.areas.map((area) => Container(
                        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                        decoration: BoxDecoration(
                          color: Colors.grey.shade100,
                          borderRadius: BorderRadius.circular(12),
                        ),
                        child: Text(area, style: TextStyle(fontSize: 11, color: Colors.grey.shade700)),
                      )).toList(),
                    ),
                  ],
                  const SizedBox(height: 10),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.end,
                    children: [
                      _ActionBtn(
                        icon: Icons.edit_outlined,
                        label: 'تعديل',
                        color: AppTheme.infoColor,
                        onTap: () => _showZoneDialog(zone: zone),
                      ),
                      const SizedBox(width: 8),
                      _ActionBtn(
                        icon: zone.isActive ? Icons.pause_circle_outline : Icons.check_circle_outline,
                        label: zone.isActive ? 'تعطيل' : 'تفعيل',
                        color: zone.isActive ? AppTheme.warningColor : AppTheme.successColor,
                        onTap: () => _toggleZone(zone),
                      ),
                      const SizedBox(width: 8),
                      _ActionBtn(
                        icon: Icons.delete_outline,
                        label: 'حذف',
                        color: AppTheme.errorColor,
                        onTap: () => _deleteZone(zone),
                      ),
                    ],
                  ),
                ],
              ),
            ),
          );
        },
      ),
    );
  }
}

class _InfoChip extends StatelessWidget {
  final IconData icon;
  final String label;
  final Color color;

  const _InfoChip({required this.icon, required this.label, required this.color});

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
      decoration: BoxDecoration(
        color: color.withValues(alpha: 0.08),
        borderRadius: BorderRadius.circular(8),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, size: 14, color: color),
          const SizedBox(width: 4),
          Text(label, style: TextStyle(fontSize: 11, color: color, fontWeight: FontWeight.w600)),
        ],
      ),
    );
  }
}

class _ActionBtn extends StatelessWidget {
  final IconData icon;
  final String label;
  final Color color;
  final VoidCallback onTap;

  const _ActionBtn({required this.icon, required this.label, required this.color, required this.onTap});

  @override
  Widget build(BuildContext context) {
    return Material(
      color: color.withValues(alpha: 0.08),
      borderRadius: BorderRadius.circular(8),
      child: InkWell(
        borderRadius: BorderRadius.circular(8),
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              Icon(icon, size: 16, color: color),
              const SizedBox(width: 4),
              Text(label, style: TextStyle(fontSize: 12, color: color, fontWeight: FontWeight.w600)),
            ],
          ),
        ),
      ),
    );
  }
}
