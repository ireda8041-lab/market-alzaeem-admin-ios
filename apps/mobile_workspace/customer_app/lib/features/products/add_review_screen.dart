import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:core_package/core_package.dart';

class AddReviewScreen extends ConsumerStatefulWidget {
  final int productId;

  const AddReviewScreen({super.key, required this.productId});

  @override
  ConsumerState<AddReviewScreen> createState() => _AddReviewScreenState();
}

class _AddReviewScreenState extends ConsumerState<AddReviewScreen> {
  int _rating = 0;
  int _hoverRating = 0;
  final _commentController = TextEditingController();
  bool _saving = false;

  @override
  void dispose() {
    _commentController.dispose();
    super.dispose();
  }

  bool get _isValid => _rating > 0;

  Future<void> _submit() async {
    if (!_isValid) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('يرجى اختيار تقييم'), backgroundColor: Colors.red, behavior: SnackBarBehavior.floating),
      );
      return;
    }
    setState(() => _saving = true);
    try {
      final client = ref.read(apiClientProvider);
      final res = await client.post('/api/products/${widget.productId}/reviews', data: {
        'rating': _rating,
        'comment': _commentController.text.trim(),
      });
      if (!mounted) return;
      if (res.data['success'] == true) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('تم إرسال تقييمك بنجاح'), backgroundColor: AppTheme.successColor, behavior: SnackBarBehavior.floating),
        );
        Navigator.pop(context, true);
      } else {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text(res.data['message'] ?? 'فشل إرسال التقييم'), backgroundColor: Colors.red, behavior: SnackBarBehavior.floating),
        );
      }
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('فشل إرسال التقييم، حاول مرة أخرى'), backgroundColor: Colors.red, behavior: SnackBarBehavior.floating),
      );
    }
    if (mounted) setState(() => _saving = false);
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('أضف تقييم'), centerTitle: true),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(24),
        child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          const Text('قيم هذا المنتج', style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold), textAlign: TextAlign.center),
          const SizedBox(height: 24),
          Center(
            child: Row(
              mainAxisSize: MainAxisSize.min,
              children: List.generate(5, (i) {
                final starIndex = i + 1;
                final filled = starIndex <= (_hoverRating > 0 ? _hoverRating : _rating);
                return GestureDetector(
                  onTap: () => setState(() => _rating = starIndex),
                  onPanStart: (_) {}, onPanUpdate: (d) {}, onPanEnd: (_) {},
                  child: MouseRegion(
                    onEnter: (_) => setState(() => _hoverRating = starIndex),
                    onExit: (_) => setState(() => _hoverRating = 0),
                    child: Padding(
                      padding: const EdgeInsets.symmetric(horizontal: 4),
                      child: Icon(
                        filled ? Icons.star : Icons.star_border,
                        size: 44,
                        color: filled ? Colors.amber : Colors.grey.shade300,
                      ),
                    ),
                  ),
                );
              }),
            ),
          ),
          if (_rating > 0) ...[
            const SizedBox(height: 8),
            Text(
              _ratingLabel(_rating),
              style: TextStyle(fontSize: 14, color: Colors.grey.shade600),
              textAlign: TextAlign.center,
            ),
          ],
          const SizedBox(height: 32),
          TextField(
            controller: _commentController,
            decoration: const InputDecoration(
              labelText: 'التعليق (اختياري)',
              hintText: 'شارك تجربتك مع هذا المنتج...',
              prefixIcon: Icon(Icons.chat_bubble_outline),
            ),
            maxLines: 4,
            textDirection: TextDirection.rtl,
          ),
          const SizedBox(height: 32),
          SizedBox(
            height: 52,
            child: ElevatedButton(
              onPressed: _saving || !_isValid ? null : _submit,
              child: _saving
                  ? const SizedBox(width: 22, height: 22, child: CircularProgressIndicator(strokeWidth: 2.5, color: Colors.white))
                  : const Text('إرسال التقييم', style: TextStyle(fontSize: 16)),
            ),
          ),
        ]),
      ),
    );
  }

  String _ratingLabel(int r) {
    const labels = {
      1: 'سيء',
      2: 'ضعيف',
      3: 'جيد',
      4: 'جيد جداً',
      5: 'ممتاز',
    };
    return labels[r] ?? '';
  }
}
