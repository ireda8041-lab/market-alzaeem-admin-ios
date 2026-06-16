import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:core_package/core_package.dart';
import 'package:customer_app/features/products/product_screens.dart';

class CategoriesScreen extends ConsumerWidget {
  final void Function(Category)? onCategoryTap;

  const CategoriesScreen({super.key, this.onCategoryTap});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final async = ref.watch(categoriesProvider);

    return Scaffold(
      appBar: AppBar(title: const Text('التصنيفات')),
      body: async.when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (_, __) => ErrorState(message: 'خطأ في تحميل التصنيفات', onRetry: () => ref.invalidate(categoriesProvider)),
        data: (categories) => categories.isEmpty
            ? RefreshIndicator(
                onRefresh: () async => ref.invalidate(categoriesProvider),
                child: ListView(physics: const AlwaysScrollableScrollPhysics(), children: [
                  SizedBox(height: MediaQuery.of(context).size.height * 0.3),
                  const EmptyState(icon: Icons.category, title: 'لا توجد تصنيفات'),
                ]),
              )
            : RefreshIndicator(
                onRefresh: () async => ref.invalidate(categoriesProvider),
                child: GridView.builder(
                padding: const EdgeInsets.all(16),
                physics: const AlwaysScrollableScrollPhysics(),
                gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
                  crossAxisCount: 2,
                  mainAxisSpacing: 12,
                  crossAxisSpacing: 12,
                  childAspectRatio: 0.85,
                ),
                itemCount: categories.length,
                itemBuilder: (context, index) {
                  final cat = categories[index];
                  return Card(
                    clipBehavior: Clip.antiAlias,
                    child: InkWell(
                      onTap: () {
                        if (onCategoryTap != null) {
                          onCategoryTap!(cat);
                        } else {
                          Navigator.of(context).push(
                            MaterialPageRoute(
                              builder: (_) => ProductListScreen(categoryId: cat.id, categoryName: cat.name),
                            ),
                          );
                        }
                      },
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Expanded(
                            child: Container(
                              width: double.infinity,
                              decoration: BoxDecoration(
                                color: Colors.grey.shade100,
                                image: cat.imageUrl != null
                                    ? DecorationImage(image: CachedNetworkImageProvider(cat.imageUrl!), fit: BoxFit.cover)
                                    : null,
                              ),
                              child: cat.imageUrl == null
                                  ? Icon(Icons.category, size: 48, color: Colors.grey.shade400)
                                  : null,
                            ),
                          ),
                          Padding(
                            padding: const EdgeInsets.all(10),
                            child: Text(cat.name, style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 14)),
                          ),
                        ],
                      ),
                    ),
                  );
                },
              ),
            ),
      ),
    );
  }
}
