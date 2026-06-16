import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:core_package/core_package.dart';

class ReviewsScreen extends ConsumerStatefulWidget {
  final int productId;

  const ReviewsScreen({super.key, required this.productId});

  @override
  ConsumerState<ReviewsScreen> createState() => _ReviewsScreenState();
}

class _ReviewsScreenState extends ConsumerState<ReviewsScreen> {
  List<Review> _reviews = [];
  bool _loading = true;
  bool _loadingMore = false;
  String? _error;
  int _page = 1;
  int _totalPages = 1;
  final _scrollController = ScrollController();


  @override
  void initState() {
    super.initState();
    _loadReviews();
    _scrollController.addListener(_onScroll);
  }

  @override
  void dispose() {
    _scrollController.dispose();
    super.dispose();
  }

  bool get _hasMore => _page < _totalPages;

  void _onScroll() {
    if (_scrollController.position.pixels >= _scrollController.position.maxScrollExtent - 200 &&
        _hasMore && !_loadingMore && !_loading) {
      _loadMore();
    }
  }

  Future<void> _loadReviews() async {
    setState(() { _loading = true; _error = null; _page = 1; });
    try {
      final client = ref.read(apiClientProvider);
      final res = await client.get('/api/products/${widget.productId}/reviews', queryParameters: {'page': 1, 'limit': 20});
      if (!mounted) return;
      if (res.data['success'] == true) {
        final data = res.data['data'] as Map<String, dynamic>?;
        final list = (data?['reviews'] as List?)?.map((e) => Review.fromJson(e as Map<String, dynamic>)).toList() ?? [];
        final pagination = data?['pagination'];
        setState(() {
          _reviews = list;
          _totalPages = (pagination is Map) ? (pagination['totalPages'] as int? ?? 0) : 0;
          _loading = false;
        });
      } else {
        setState(() { _error = 'فشل تحميل التقييمات'; _loading = false; });
      }
    } catch (e) {
      if (!mounted) return;
      setState(() { _error = 'فشل تحميل التقييمات'; _loading = false; });
    }
  }

  Future<void> _loadMore() async {
    if (_loadingMore || !_hasMore) return;
    setState(() => _loadingMore = true);
    try {
      final client = ref.read(apiClientProvider);
      final nextPage = _page + 1;
      final res = await client.get('/api/products/${widget.productId}/reviews', queryParameters: {'page': nextPage, 'limit': 20});
      if (!mounted) return;
      if (res.data['success'] == true) {
        final data = res.data['data'] as Map<String, dynamic>?;
        final list = (data?['reviews'] as List?)?.map((e) => Review.fromJson(e as Map<String, dynamic>)).toList() ?? [];
        final pagination = data?['pagination'];
        setState(() {
          _reviews.addAll(list);
          _totalPages = (pagination is Map) ? (pagination['totalPages'] as int? ?? 0) : 0;
          _page = nextPage;
          _loadingMore = false;
        });
      } else {
        setState(() => _loadingMore = false);
      }
    } catch (e) {
      if (mounted) setState(() => _loadingMore = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('التقييمات'), centerTitle: true),
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : _error != null
              ? ErrorState(message: _error!, onRetry: _loadReviews)
              : _reviews.isEmpty
                  ? RefreshIndicator(
                      onRefresh: _loadReviews,
                      child: ListView(children: [
                        SizedBox(height: MediaQuery.of(context).size.height * 0.25),
                        const EmptyState(icon: Icons.star_border, title: 'لا توجد تقييمات بعد'),
                      ]),
                    )
                  : RefreshIndicator(
                      onRefresh: _loadReviews,
                      child: ListView.builder(
                        controller: _scrollController,
                        padding: const EdgeInsets.all(16),
                        itemCount: _reviews.length + (_hasMore ? 1 : 0),
                        itemBuilder: (context, index) {
                          if (index >= _reviews.length) {
                            return const Padding(
                              padding: EdgeInsets.all(16),
                              child: Center(child: CircularProgressIndicator(strokeWidth: 2)),
                            );
                          }
                          final review = _reviews[index];
                          return Card(
                            margin: const EdgeInsets.only(bottom: 12),
                            child: Padding(
                              padding: const EdgeInsets.all(16),
                              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                                Row(children: [
                                  CircleAvatar(
                                    radius: 18,
                                    backgroundColor: AppTheme.primaryColor,
                                    child: Text(
                                      review.userName.isNotEmpty ? review.userName[0].toUpperCase() : '?',
                                      style: const TextStyle(color: Colors.white, fontWeight: FontWeight.bold, fontSize: 14),
                                    ),
                                  ),
                                  const SizedBox(width: 12),
                                  Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                                    Text(review.userName, style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 14)),
                                    const SizedBox(height: 2),
                                    Text(review.formattedDate, style: TextStyle(fontSize: 11, color: Colors.grey.shade500)),
                                  ])),
                                  _StarRating(rating: review.rating, size: 16),
                                ]),
                                if (review.comment.isNotEmpty) ...[
                                  const SizedBox(height: 12),
                                  Text(review.comment, style: TextStyle(fontSize: 14, color: Colors.grey.shade700, height: 1.4)),
                                ],
                              ]),
                            ),
                          );
                        },
                      ),
                    ),
    );
  }
}

class _StarRating extends StatelessWidget {
  final double rating;
  final double size;

  const _StarRating({required this.rating, this.size = 20});

  @override
  Widget build(BuildContext context) {
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: List.generate(5, (i) {
        final filled = i < rating.floor();
        final half = !filled && i == rating.floor() && rating - i >= 0.5;
        return Icon(
          half ? Icons.star_half : (filled ? Icons.star : Icons.star_border),
          size: size,
          color: filled || half ? Colors.amber : Colors.grey.shade300,
        );
      }),
    );
  }
}
