import 'dart:async';
import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:core_package/core_package.dart';
import 'package:url_launcher/url_launcher.dart';
import 'package:intl/intl.dart';
import '../products/product_screens.dart';
import '../products/recommended_products_screen.dart';
import '../search/search_screen.dart';
import 'package:core_package/models/banner.dart' as banner_model;
import 'package:core_package/models/user.dart' as user_model;
import '../../services/branch_providers.dart';
import '../../services/branch_service.dart';
import '../../services/recently_viewed_provider.dart';

final _cartProvider = FutureProvider.autoDispose<({Cart cart, double subtotal, int itemCount})>((ref) async {
  ref.watch(cartRefreshProvider);
  return ref.watch(cartServiceProvider).getCart();
});

final _homeProductsProvider = FutureProvider.autoDispose<({
  List<Product> latest,
  List<Product> featured,
  List<Product> bestSellers,
  List<Product> flashDeals,
  List<Product> seasonalOffers,
  List<Product> personalized,
})>((ref) async {
  final svc = ref.watch(productServiceProvider);
  final results = await Future.wait([
    svc.getProducts(page: 1, limit: 8, sort: 'createdAt', order: 'desc').timeout(const Duration(seconds: 15)),
    svc.getProducts(page: 1, limit: 8, featured: true).timeout(const Duration(seconds: 15)),
    svc.getProducts(page: 1, limit: 10, sort: 'orderCount', order: 'desc').timeout(const Duration(seconds: 15)),
    svc.getProducts(page: 1, limit: 6, hasSpecialPrice: true).timeout(const Duration(seconds: 15)),
    svc.getProducts(page: 1, limit: 8, sort: 'seasonal').timeout(const Duration(seconds: 15)),
    svc.getProducts(page: 1, limit: 6, sort: 'relevance', order: 'desc').timeout(const Duration(seconds: 15)),
  ]);
  final now = DateTime.now();
  return (
    latest: results[0].products,
    featured: results[1].products,
    bestSellers: results[2].products,
    flashDeals: results[3].products.where((p) => p.specialPrice != null && p.specialPriceEnd != null && p.specialPriceEnd!.isAfter(now)).toList(),
    seasonalOffers: results[4].products.where((p) => p.seasonalTag != null && p.seasonalTag!.isNotEmpty).toList(),
    personalized: results[5].products,
  );
});

final _walletProvider = FutureProvider.autoDispose<Wallet?>((ref) async {
  try {
    return await ref.watch(walletServiceProvider).getWallet();
  } catch (_) {
    return null;
  }
});

final _topCategoriesProvider = FutureProvider.autoDispose<List<Category>>((ref) async {
  final svc = ref.watch(categoryServiceProvider);
  try {
    return await svc.getTopCategories(limit: 6);
  } catch (_) {
    return [];
  }
});

final _hasActiveOrdersProvider = FutureProvider.autoDispose<bool>((ref) async {
  try {
    final svc = ref.watch(orderServiceProvider);
    final result = await svc.getMyOrders(statuses: ['ACTIVE']);
    return result.orders.isNotEmpty;
  } catch (_) {
    return false;
  }
});

class HomeScreen extends ConsumerStatefulWidget {
  const HomeScreen({super.key});

  @override
  ConsumerState<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends ConsumerState<HomeScreen> {
  int _bannerIndex = 0;
  Timer? _flashTimer;

  @override
  void initState() {
    super.initState();
    _flashTimer = Timer.periodic(const Duration(seconds: 1), (_) {
      if (mounted) setState(() {});
    });
  }

  @override
  void dispose() {
    _flashTimer?.cancel();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final productsAsync = ref.watch(_homeProductsProvider);
    final bannersAsync = ref.watch(bannersProvider);
    final walletAsync = ref.watch(_walletProvider);
    final userProfileAsync = ref.watch(userProfileProvider);
    final ordersAsync = ref.watch(myOrdersProvider);
    final topCatsAsync = ref.watch(_topCategoriesProvider);
    final hasActiveOrdersAsync = ref.watch(_hasActiveOrdersProvider);

    return Scaffold(
      extendBodyBehindAppBar: true,
      appBar: AppBar(
        title: const Text('ماركت الزعيم'),
        centerTitle: true,
        backgroundColor: Colors.white.withValues(alpha: 0.85),
        elevation: 0,
        scrolledUnderElevation: 2,
        actions: [
          IconButton(
            icon: Image.asset('assets/icons/whatsapp.png', width: 22, height: 22, errorBuilder: (_, __, ___) => const Icon(Icons.chat, color: Color(0xFF25D366))),
            onPressed: () => _openWhatsApp(context),
          ),
          IconButton(icon: const Icon(Icons.search), onPressed: () => Navigator.of(context).push(MaterialPageRoute(builder: (_) => const SearchScreen()))),
          IconButton(icon: const Icon(Icons.favorite_border), onPressed: () => Navigator.pushNamed(context, '/wishlist')),
          Stack(
            children: [
              IconButton(icon: const Icon(Icons.shopping_cart_outlined), onPressed: () => Navigator.pushNamed(context, '/cart')),
              ref.watch(_cartProvider).when(
                data: (cartData) => cartData.itemCount > 0
                    ? Positioned(top: 6, right: 6, child: Container(
                        padding: const EdgeInsets.all(4),
                        decoration: const BoxDecoration(color: Colors.red, shape: BoxShape.circle),
                        child: Text('${cartData.itemCount}', style: const TextStyle(color: Colors.white, fontSize: 8, fontWeight: FontWeight.bold)),
                      ))
                    : const SizedBox.shrink(),
                loading: () => const SizedBox.shrink(),
                error: (_, __) => const SizedBox.shrink(),
              ),
            ],
          ),
        ],
      ),
      body: RefreshIndicator(
        onRefresh: () async {
          ref.invalidate(_homeProductsProvider);
          ref.invalidate(bannersProvider);
          ref.invalidate(_walletProvider);
          ref.invalidate(_topCategoriesProvider);
          ref.invalidate(_hasActiveOrdersProvider);
        },
        child: SingleChildScrollView(
          physics: const AlwaysScrollableScrollPhysics(),
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            const SizedBox(height: kToolbarHeight + 16),
            _buildBanners(bannersAsync),
            _buildBranchSelector(),
            _buildCategories(topCatsAsync),
            const Divider(height: 1),
            productsAsync.when(
              loading: () => _buildShimmerGrid(),
              error: (e, _) => _buildError(),
              data: (data) => Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                _buildWalletBanner(walletAsync),
                _buildActiveOrderCTA(hasActiveOrdersAsync),
                if (data.flashDeals.isNotEmpty) _buildFlashDeals(data.flashDeals),
                if (data.seasonalOffers.isNotEmpty) _buildSeasonalSection(data.seasonalOffers),
                if (data.featured.isNotEmpty) _buildHorizontalSection('الأكثر طلباً', data.featured, () => Navigator.of(context).push(MaterialPageRoute(builder: (_) => const ProductListScreen(featured: true, categoryName: 'الأكثر طلباً')))),
                if (data.bestSellers.isNotEmpty) _buildHorizontalSection('الأشهر مبيعاً', data.bestSellers, () => Navigator.of(context).push(MaterialPageRoute(builder: (_) => const ProductListScreen(categoryName: 'الأشهر مبيعاً')))),
                _buildQuickReorder(ordersAsync),
                if (data.personalized.isNotEmpty) _buildHorizontalSection('مقترح لك', data.personalized, () => Navigator.of(context).push(MaterialPageRoute(builder: (_) => const ProductListScreen(categoryName: 'مقترح لك')))),
                _buildB2BCTA(userProfileAsync),
                const RecommendedProductsSection(),
                _buildHorizontalSection('أحدث المنتجات', data.latest, () => Navigator.of(context).push(MaterialPageRoute(builder: (_) => const ProductListScreen(categoryName: 'أحدث المنتجات')))),
                _buildRecentlyViewedSection(ref),
                const SizedBox(height: 24),
              ]),
            ),
          ]),
        ),
      ),
    );
  }

  Widget _sectionHeader(String title, VoidCallback onViewAll) {
    return Padding(
      padding: const EdgeInsets.fromLTRB(16, 16, 16, 8),
      child: Row(children: [
        Text(title, style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
        const Spacer(),
        TextButton(onPressed: onViewAll, child: const Text('عرض الكل')),
      ]),
    );
  }

  Widget _buildBanners(AsyncValue<List<banner_model.Banner>> asyncValue) {
    return asyncValue.when(
      loading: () => SizedBox(
        height: 180,
        child: ListView.builder(
          scrollDirection: Axis.horizontal,
          itemCount: 3,
          itemBuilder: (_, __) => const SizedBox(width: double.infinity, child: ShimmerItem(width: double.infinity, height: 180)),
        ),
      ),
      error: (_, __) => const SizedBox.shrink(),
      data: (banners) {
        if (banners.isEmpty) return const SizedBox.shrink();
        return SizedBox(
          height: 180,
          child: Stack(
            children: [
              PageView.builder(
                itemCount: banners.length,
                onPageChanged: (i) => setState(() => _bannerIndex = i),
                itemBuilder: (_, i) => Container(
                  margin: const EdgeInsets.all(8),
                  decoration: BoxDecoration(
                    borderRadius: BorderRadius.circular(12),
                    image: DecorationImage(image: CachedNetworkImageProvider(banners[i].imageUrl), fit: BoxFit.cover),
                  ),
                  child: banners[i].linkUrl != null
                      ? InkWell(onTap: () => _openBannerLink(banners[i]), child: const SizedBox.expand())
                      : null,
                ),
              ),
              Positioned(
                bottom: 8,
                left: 0,
                right: 0,
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: List.generate(banners.length, (i) => Container(
                    margin: const EdgeInsets.symmetric(horizontal: 4),
                    width: 8,
                    height: 8,
                    decoration: BoxDecoration(
                      color: _bannerIndex == i ? Colors.white : Colors.white.withValues(alpha: 0.5),
                      shape: BoxShape.circle,
                    ),
                  )),
                ),
              ),
            ],
          ),
        );
      },
    );
  }

  void _openBannerLink(banner_model.Banner banner) {
    if (banner.productId != null) {
      Navigator.push(context, MaterialPageRoute(builder: (_) => ProductDetailScreen(productId: banner.productId!)));
    } else if (banner.categoryId != null) {
      Navigator.push(context, MaterialPageRoute(builder: (_) => ProductListScreen(categoryId: banner.categoryId!, categoryName: 'المنتجات')));
    }
  }

  Widget _buildBranchSelector() {
    final selectedBranch = ref.watch(selectedBranchProvider);
    return Padding(
      padding: const EdgeInsets.fromLTRB(16, 0, 16, 0),
      child: Card(
        margin: EdgeInsets.zero,
        child: InkWell(
          onTap: _showBranchSelector,
          borderRadius: BorderRadius.circular(16),
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
            child: Row(
              children: [
                Container(
                  padding: const EdgeInsets.all(10),
                  decoration: BoxDecoration(
                    color: selectedBranch?.isOpen == true
                        ? AppTheme.primaryLight
                        : Colors.grey.shade100,
                    borderRadius: BorderRadius.circular(12),
                  ),
                  child: Icon(
                    Icons.store,
                    color: selectedBranch?.isOpen == true
                        ? AppTheme.primaryColor
                        : AppTheme.secondaryColor,
                    size: 22,
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        'الفرع',
                        style: TextStyle(
                          fontSize: 11,
                          color: Colors.grey.shade500,
                        ),
                      ),
                      const SizedBox(height: 2),
                      Text(
                        selectedBranch?.name ?? 'اختر فرعك',
                        style: const TextStyle(
                          fontSize: 14,
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                      if (selectedBranch == null)
                        Text(
                          'لاختيار فرع قريب منك',
                          style: TextStyle(
                            fontSize: 11,
                            color: Colors.grey.shade400,
                          ),
                        ),
                    ],
                  ),
                ),
                if (selectedBranch != null)
                  Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 8,
                      vertical: 4,
                    ),
                    margin: const EdgeInsets.only(left: 8),
                    decoration: BoxDecoration(
                      color: selectedBranch.isOpen
                          ? AppTheme.primaryLight
                          : Colors.red.shade50,
                      borderRadius: BorderRadius.circular(8),
                    ),
                    child: Text(
                      selectedBranch.statusText,
                      style: TextStyle(
                        fontSize: 11,
                        fontWeight: FontWeight.w600,
                        color: selectedBranch.isOpen
                            ? AppTheme.primaryColor
                            : Colors.red,
                      ),
                    ),
                  ),
                const SizedBox(width: 4),
                const Icon(Icons.arrow_forward_ios, size: 16, color: Colors.grey),
              ],
            ),
          ),
        ),
      ),
    );
  }

  Future<void> _showBranchSelector() async {
    await showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(20)),
      ),
      builder: (_) => Consumer(builder: (context, ref, child) {
        final branchesAsync = ref.watch(branchesProvider);
        final selectedBranch = ref.watch(selectedBranchProvider);
        return _BranchSelectorSheetContent(
          branchesAsync: branchesAsync,
          selectedBranch: selectedBranch,
          onSelect: (branch) {
            ref.read(selectedBranchProvider.notifier).state = branch;
            Navigator.pop(context);
          },
        );
      }),
    );
  }

  Widget _buildCategories(AsyncValue<List<Category>> catsAsync) {
    return catsAsync.when(
      loading: () => SizedBox(
        height: 100,
        child: ListView.builder(
          scrollDirection: Axis.horizontal,
          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 12),
          itemCount: 6,
          itemBuilder: (_, __) => Padding(
            padding: const EdgeInsets.only(left: 8),
            child: Column(children: [
              ShimmerItem(width: 64, height: 64, borderRadius: 16),
              const SizedBox(height: 8),
              ShimmerItem(width: 50, height: 10),
            ]),
          ),
        ),
      ),
      error: (_, __) => _buildError(),
      data: (categories) {
        if (categories.isEmpty) return const SizedBox.shrink();
        return SizedBox(
          height: 120,
          child: Column(
            children: [
              _sectionHeader('التصنيفات', () => {}),
              Expanded(
                child: ListView.builder(
                  scrollDirection: Axis.horizontal,
                  padding: const EdgeInsets.symmetric(horizontal: 12),
                  itemCount: categories.length,
                  itemBuilder: (_, i) => CategoryItem(
                    name: categories[i].name,
                    imageUrl: categories[i].imageUrl,
                    productCount: categories[i].productCount,
                    onTap: () => Navigator.push(context, MaterialPageRoute(
                      builder: (_) => ProductListScreen(categoryId: categories[i].id, categoryName: categories[i].name),
                    )),
                  ),
                ),
              ),
            ],
          ),
        );
      },
    );
  }

  Widget _buildHorizontalSection(String title, List<Product> products, VoidCallback onViewAll) {
    if (products.isEmpty) return const SizedBox.shrink();
    return Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
      _sectionHeader(title, onViewAll),
      SizedBox(
        height: 260,
        child: ListView.separated(
          padding: const EdgeInsets.symmetric(horizontal: 12),
          scrollDirection: Axis.horizontal,
          itemCount: products.length,
          separatorBuilder: (_, __) => const SizedBox(width: 8),
          itemBuilder: (_, i) => SizedBox(
            width: 160,
            child: ProductCard(
              product: products[i],
              onTap: () => Navigator.of(context).push(MaterialPageRoute(builder: (_) => ProductDetailScreen(product: products[i]))),
              onAddToCart: () => _addToCart(products[i]),
            ),
          ),
        ),
      ),
    ]);
  }

  Widget _buildFlashDeals(List<Product> products) {
    return Container(
      margin: const EdgeInsets.symmetric(vertical: 8),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(16, 8, 16, 8),
          child: Row(children: [
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
              decoration: BoxDecoration(
                color: Colors.red.shade50,
                borderRadius: BorderRadius.circular(8),
                border: Border.all(color: Colors.red.shade200),
              ),
              child: Row(mainAxisSize: MainAxisSize.min, children: [
                const Icon(Icons.flash_on, color: Colors.red, size: 16),
                const SizedBox(width: 4),
                const Text('عروض خاطفة', style: TextStyle(color: Colors.red, fontSize: 14, fontWeight: FontWeight.bold)),
              ]),
            ),
            const SizedBox(width: 12),
            if (products.isNotEmpty && products.first.specialPriceEnd != null)
              Text(_formatFlashCountdown(products.first.specialPriceEnd!), style: TextStyle(color: Colors.red.shade700, fontSize: 13, fontWeight: FontWeight.w600)),
          ]),
        ),
        SizedBox(
          height: 260,
          child: ListView.separated(
            padding: const EdgeInsets.symmetric(horizontal: 12),
            scrollDirection: Axis.horizontal,
            itemCount: products.length,
            separatorBuilder: (_, __) => const SizedBox(width: 8),
            itemBuilder: (_, i) => Container(
              width: 160,
              child: Stack(
                children: [
                  ProductCard(
                    product: products[i],
                    onTap: () => Navigator.of(context).push(MaterialPageRoute(builder: (_) => ProductDetailScreen(product: products[i]))),
                    onAddToCart: () => _addToCart(products[i]),
                  ),
                  Positioned(
                    top: 8,
                    left: 8,
                    child: Container(
                      padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 3),
                      decoration: BoxDecoration(
                        color: Colors.red,
                        borderRadius: BorderRadius.circular(6),
                      ),
                      child: Text(
                        products[i].discountPercent != null ? '-${products[i].discountPercent}%' : 'عرض',
                        style: const TextStyle(color: Colors.white, fontSize: 11, fontWeight: FontWeight.bold),
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ),
        ),
      ]),
    );
  }

  String _formatFlashCountdown(DateTime end) {
    final diff = end.difference(DateTime.now());
    if (diff.isNegative) return 'انتهى';
    final h = diff.inHours.toString().padLeft(2, '0');
    final m = (diff.inMinutes % 60).toString().padLeft(2, '0');
    final s = (diff.inSeconds % 60).toString().padLeft(2, '0');
    return 'ينتهي خلال $h:$m:$s';
  }

  Widget _buildSeasonalSection(List<Product> products) {
    if (products.isEmpty) return const SizedBox.shrink();
    final seasonName = products.first.seasonalTag ?? 'موسمي';
    return Container(
      width: double.infinity,
      margin: const EdgeInsets.fromLTRB(16, 8, 16, 8),
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        gradient: LinearGradient(
          colors: [const Color(0xFF7C3AED), const Color(0xFFA855F7)],
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
        ),
        borderRadius: BorderRadius.circular(16),
      ),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Row(children: [
          const Icon(Icons.auto_awesome, color: Colors.white, size: 18),
          const SizedBox(width: 8),
          Text(seasonName, style: const TextStyle(color: Colors.white, fontSize: 16, fontWeight: FontWeight.bold)),
        ]),
        const SizedBox(height: 8),
        SizedBox(
          height: 200,
          child: ListView.separated(
            scrollDirection: Axis.horizontal,
            itemCount: products.length,
            separatorBuilder: (_, __) => const SizedBox(width: 8),
            itemBuilder: (_, i) => SizedBox(
              width: 140,
              child: ProductCard(
                product: products[i],
                onTap: () => Navigator.of(context).push(MaterialPageRoute(builder: (_) => ProductDetailScreen(product: products[i]))),
                onAddToCart: () => _addToCart(products[i]),
              ),
            ),
          ),
        ),
      ]),
    );
  }

  Widget _buildWalletBanner(AsyncValue<Wallet?> walletAsync) {
    return walletAsync.when(
      data: (wallet) {
        if (wallet == null) return const SizedBox.shrink();
        return Container(
          margin: const EdgeInsets.fromLTRB(16, 8, 16, 4),
          padding: const EdgeInsets.all(14),
          decoration: BoxDecoration(
            gradient: LinearGradient(
              colors: [const Color(0xFF1E40AF), const Color(0xFF3B82F6)],
            ),
            borderRadius: BorderRadius.circular(14),
          ),
          child: Row(children: [
            Container(
              padding: const EdgeInsets.all(8),
              decoration: BoxDecoration(color: Colors.white.withValues(alpha: 0.2), borderRadius: BorderRadius.circular(10)),
              child: const Icon(Icons.account_balance_wallet, color: Colors.white, size: 24),
            ),
            const SizedBox(width: 12),
            Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              const Text('محفظتي', style: TextStyle(color: Colors.white70, fontSize: 11)),
              Text('${NumberFormat('#,##0', 'en_US').format(wallet.balance)} ج.م', style: const TextStyle(color: Colors.white, fontSize: 20, fontWeight: FontWeight.bold)),
              if (wallet.points > 0) Text('${wallet.points} نقطة', style: TextStyle(color: Colors.white.withValues(alpha: 0.8), fontSize: 11)),
            ])),
            TextButton(
              onPressed: () => Navigator.pushNamed(context, '/wallet'),
              child: const Text('المحفظة', style: TextStyle(color: Colors.white, fontWeight: FontWeight.w600)),
            ),
          ]),
        );
      },
      loading: () => const SizedBox.shrink(),
      error: (_, __) => const SizedBox.shrink(),
    );
  }

  Widget _buildActiveOrderCTA(AsyncValue<bool> hasActiveAsync) {
    return hasActiveAsync.when(
      data: (hasActive) => hasActive
          ? Container(
              margin: const EdgeInsets.fromLTRB(16, 8, 16, 4),
              padding: const EdgeInsets.all(14),
              decoration: BoxDecoration(
                color: const Color(0xFFFEF3C7),
                borderRadius: BorderRadius.circular(14),
                border: Border.all(color: const Color(0xFFF59E0B).withValues(alpha: 0.3)),
              ),
              child: Row(children: [
                Container(
                  padding: const EdgeInsets.all(8),
                  decoration: BoxDecoration(color: const Color(0xFFF59E0B).withValues(alpha: 0.15), borderRadius: BorderRadius.circular(10)),
                  child: const Icon(Icons.local_shipping, color: Color(0xFFF59E0B), size: 24),
                ),
                const SizedBox(width: 12),
                const Expanded(child: Text('لديك طلبات نشطة، تتبع حالتها الآن', style: TextStyle(fontSize: 13, fontWeight: FontWeight.w600))),
                TextButton(
                  onPressed: () => Navigator.pushNamed(context, '/orders'),
                  child: const Text('الطلبات', style: TextStyle(fontWeight: FontWeight.bold)),
                ),
              ]),
            )
          : const SizedBox.shrink(),
      loading: () => const SizedBox.shrink(),
      error: (_, __) => const SizedBox.shrink(),
    );
  }

  Widget _buildQuickReorder(AsyncValue<({List<Order> orders, int total, int totalPages})> asyncValue) {
    return asyncValue.when(
      loading: () => const SizedBox.shrink(),
      error: (_, __) => const SizedBox.shrink(),
      data: (orderData) {
        final orders = orderData.orders.where((o) => o.status == 'DELIVERED').toList();
        if (orders.isEmpty) return const SizedBox.shrink();

        final recentProducts = orders.expand((o) => o.items.map((i) => i.product)).toList();
        final uniqueProducts = <int, Product>{};
        for (final p in recentProducts) {
          if (!uniqueProducts.containsKey(p.id)) uniqueProducts[p.id] = p;
        }
        final products = uniqueProducts.values.take(5).toList();
        if (products.isEmpty) return const SizedBox.shrink();

        return Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          _sectionHeader('إعادة الطلب السريع', () {}),
          SizedBox(
            height: 260,
            child: ListView.separated(
              padding: const EdgeInsets.symmetric(horizontal: 12),
              scrollDirection: Axis.horizontal,
              itemCount: products.length,
              separatorBuilder: (_, __) => const SizedBox(width: 8),
              itemBuilder: (_, i) => SizedBox(
                width: 160,
                child: ProductCard(
                  product: products[i],
                  onTap: () => Navigator.of(context).push(MaterialPageRoute(builder: (_) => ProductDetailScreen(product: products[i]))),
                  onAddToCart: () => _addToCart(products[i]),
                ),
              ),
            ),
          ),
        ]);
      },
    );
  }

  Widget _buildB2BCTA(AsyncValue<user_model.User?> asyncValue) {
    return asyncValue.when(
      loading: () => const SizedBox.shrink(),
      error: (_, __) => const SizedBox.shrink(),
      data: (user) {
        if (user == null) return const SizedBox.shrink();
        if (user.isB2B) {
          return Container(
            margin: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
            padding: const EdgeInsets.all(14),
            decoration: BoxDecoration(
              gradient: LinearGradient(colors: [const Color(0xFF059669), const Color(0xFF10B981)]),
              borderRadius: BorderRadius.circular(14),
            ),
            child: Row(children: [
              Container(
                padding: const EdgeInsets.all(8),
                decoration: BoxDecoration(color: Colors.white.withValues(alpha: 0.2), borderRadius: BorderRadius.circular(10)),
                child: const Icon(Icons.business, color: Colors.white, size: 24),
              ),
              const SizedBox(width: 12),
              const Expanded(child: Text('حسابك التجاري B2B نشط', style: TextStyle(color: Colors.white, fontSize: 13, fontWeight: FontWeight.w600))),
              TextButton(
                onPressed: () => Navigator.pushNamed(context, '/b2b-dashboard'),
                child: const Text('الدخول', style: TextStyle(color: Colors.white, fontWeight: FontWeight.bold)),
              ),
            ]),
          );
        }
        return Container(
          margin: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
          padding: const EdgeInsets.all(20),
          decoration: BoxDecoration(
            gradient: LinearGradient(colors: [AppTheme.primaryColor, AppTheme.primaryColor.withValues(alpha: 0.8)]),
            borderRadius: BorderRadius.circular(16),
            boxShadow: [BoxShadow(color: AppTheme.primaryColor.withValues(alpha: 0.3), blurRadius: 12, offset: const Offset(0, 4))],
          ),
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Row(children: [
              Container(padding: const EdgeInsets.all(10), decoration: BoxDecoration(color: Colors.white.withValues(alpha: 0.2), borderRadius: BorderRadius.circular(12)),
                child: const Icon(Icons.business, color: Colors.white, size: 28)),
              const SizedBox(width: 12),
              Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Text('حساب تجاري B2B', style: Theme.of(context).textTheme.titleMedium?.copyWith(color: Colors.white, fontWeight: FontWeight.bold)),
                const SizedBox(height: 4),
                Text('أسعار جملة - ائتمان - طلبات مخصصة', style: TextStyle(color: Colors.white.withValues(alpha: 0.85), fontSize: 13)),
              ])),
            ]),
            const SizedBox(height: 16),
            SizedBox(
              width: double.infinity,
              child: ElevatedButton.icon(
                onPressed: () => Navigator.pushNamed(context, '/b2b-apply'),
                icon: const Icon(Icons.arrow_back),
                label: const Text('قدّم طلبك الآن', style: TextStyle(fontWeight: FontWeight.bold)),
                style: ElevatedButton.styleFrom(
                  backgroundColor: Colors.white, foregroundColor: AppTheme.primaryColor,
                  padding: const EdgeInsets.symmetric(vertical: 14),
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                ),
              ),
            ),
          ]),
        );
      },
    );
  }

  Widget _buildShimmerGrid() {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 12),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        const SizedBox(height: 16),
        Row(children: [ShimmerItem(width: 140, height: 18), const Spacer(), ShimmerItem(width: 60, height: 14)]),
        const SizedBox(height: 12),
        SizedBox(
          height: 260,
          child: ListView.separated(
            scrollDirection: Axis.horizontal,
            itemCount: 4,
            separatorBuilder: (_, __) => const SizedBox(width: 8),
            itemBuilder: (_, __) => const SizedBox(width: 160, child: ShimmerProductCard()),
          ),
        ),
        const SizedBox(height: 16),
        Row(children: [ShimmerItem(width: 140, height: 18), const Spacer(), ShimmerItem(width: 60, height: 14)]),
        const SizedBox(height: 12),
        GridView.builder(
          shrinkWrap: true,
          physics: const NeverScrollableScrollPhysics(),
          gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(crossAxisCount: 2, mainAxisSpacing: 8, crossAxisSpacing: 8, childAspectRatio: 0.7),
          itemCount: 4,
          itemBuilder: (_, __) => const ShimmerProductCard(),
        ),
      ]),
    );
  }

  Widget _buildRecentlyViewedSection(WidgetRef ref) {
    final productsAsync = ref.watch(recentlyViewedProductsProvider);
    return productsAsync.when(
      loading: () => const SizedBox.shrink(),
      error: (_, __) => const SizedBox.shrink(),
      data: (products) {
        if (products.isEmpty) return const SizedBox.shrink();
        final displayProducts = products.take(5).toList();
        return Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          _sectionHeader('تم عرضها مؤخراً', () => Navigator.of(context).pushNamed('/recently-viewed')),
          SizedBox(
            height: 260,
            child: ListView.separated(
              padding: const EdgeInsets.symmetric(horizontal: 12),
              scrollDirection: Axis.horizontal,
              itemCount: displayProducts.length,
              separatorBuilder: (_, __) => const SizedBox(width: 8),
              itemBuilder: (_, i) => SizedBox(
                width: 160,
                child: ProductCard(
                  product: displayProducts[i],
                  onTap: () => Navigator.of(context).push(MaterialPageRoute(builder: (_) => ProductDetailScreen(product: displayProducts[i]))),
                  onAddToCart: () => _addToCart(displayProducts[i]),
                ),
              ),
            ),
          ),
        ]);
      },
    );
  }

  Widget _buildError() {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(32),
        child: Column(children: [
          const Icon(Icons.error_outline, size: 48, color: Colors.grey),
          const SizedBox(height: 12),
          const Text('حدث خطأ في التحميل'),
          const SizedBox(height: 8),
          ElevatedButton(
            onPressed: () => ref.invalidate(_homeProductsProvider),
            child: const Text('إعادة المحاولة'),
          ),
        ]),
      ),
    );
  }

  Future<void> _openWhatsApp(BuildContext context) async {
    try {
      final settings = await ref.read(apiClientProvider).get('/api/settings');
      if (settings.data['success'] == true) {
        final whatsapp = settings.data['data']['settings']['supportWhatsapp']?.toString();
        if (whatsapp != null) {
          final clean = whatsapp.replaceAll(RegExp(r'[\s+]'), '');
          final uri = Uri.parse('https://wa.me/$clean');
          if (await canLaunchUrl(uri)) await launchUrl(uri);
          return;
        }
      }
    } catch (_) {}
    await launchUrl(Uri.parse(AppDefaults.whatsappUrl));
  }

  void _addToCart(Product product) async {
    try {
      await ref.read(cartServiceProvider).addToCart(product.id, 1);
      if (!mounted) return;
      ref.read(cartRefreshProvider.notifier).state++;
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('تمت إضافة ${product.name}'), behavior: SnackBarBehavior.floating, duration: const Duration(seconds: 2)),
        );
      }
    } catch (_) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('فشل الإضافة للسلة'), behavior: SnackBarBehavior.floating),
        );
      }
    }
  }
}

class _BranchSelectorSheetContent extends StatelessWidget {
  final AsyncValue<List<CustomerBranch>> branchesAsync;
  final CustomerBranch? selectedBranch;
  final void Function(CustomerBranch) onSelect;

  const _BranchSelectorSheetContent({
    required this.branchesAsync,
    required this.selectedBranch,
    required this.onSelect,
  });

  @override
  Widget build(BuildContext context) {
    return branchesAsync.when(
      loading: () => const SizedBox(
        height: 200,
        child: Center(child: CircularProgressIndicator()),
      ),
      error: (_, __) => SizedBox(
        height: 200,
        child: ErrorState(
          message: 'فشل تحميل الفروع',
          onRetry: () {},
        ),
      ),
      data: (branches) {
        if (branches.isEmpty) {
          return const SizedBox(
            height: 200,
            child: EmptyState(icon: Icons.store, title: 'لا توجد فروع'),
          );
        }
        return SizedBox(
          height: MediaQuery.of(context).size.height * 0.65,
          child: Column(
            children: [
              const SizedBox(height: 12),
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
              const SizedBox(height: 16),
              const Text(
                'اختر فرعك',
                style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
              ),
              const SizedBox(height: 4),
              Text(
                'اختر الفرع الأقرب إليك',
                style: TextStyle(fontSize: 13, color: Colors.grey.shade500),
              ),
              const SizedBox(height: 16),
              Expanded(
                child: ListView.builder(
                  padding: const EdgeInsets.symmetric(horizontal: 16),
                  itemCount: branches.length,
                  itemBuilder: (_, i) {
                    final branch = branches[i];
                    final isSelected = selectedBranch?.id == branch.id;
                    return Card(
                      margin: const EdgeInsets.only(bottom: 10),
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(14),
                        side: isSelected
                            ? const BorderSide(color: AppTheme.primaryColor, width: 2)
                            : BorderSide.none,
                      ),
                      child: InkWell(
                        onTap: () => onSelect(branch),
                        borderRadius: BorderRadius.circular(14),
                        child: Padding(
                          padding: const EdgeInsets.all(14),
                          child: Row(
                            children: [
                              Radio<int?>(
                                value: branch.id,
                                groupValue: selectedBranch?.id,
                                onChanged: (_) => onSelect(branch),
                                activeColor: AppTheme.primaryColor,
                              ),
                              const SizedBox(width: 8),
                              Expanded(
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Row(
                                      children: [
                                        Expanded(
                                          child: Text(
                                            branch.name,
                                            style: const TextStyle(
                                              fontWeight: FontWeight.w600,
                                              fontSize: 15,
                                            ),
                                          ),
                                        ),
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
                                              fontSize: 11,
                                              fontWeight: FontWeight.w600,
                                              color: branch.isOpen
                                                  ? AppTheme.primaryColor
                                                  : Colors.red,
                                            ),
                                          ),
                                        ),
                                      ],
                                    ),
                                    const SizedBox(height: 4),
                                    Text(
                                      branch.address,
                                      style: TextStyle(
                                        color: Colors.grey.shade600,
                                        fontSize: 12,
                                      ),
                                      maxLines: 1,
                                      overflow: TextOverflow.ellipsis,
                                    ),
                                    if (branch.distance != null)
                                      Text(
                                        '${branch.distance!.toStringAsFixed(1)} كم',
                                        style: TextStyle(
                                          color: AppTheme.primaryColor,
                                          fontSize: 12,
                                          fontWeight: FontWeight.w500,
                                        ),
                                      ),
                                  ],
                                ),
                              ),
                            ],
                          ),
                        ),
                      ),
                    );
                  },
                ),
              ),
              Padding(
                padding: const EdgeInsets.fromLTRB(16, 8, 16, 24),
                child: SizedBox(
                  width: double.infinity,
                  height: 50,
                  child: ElevatedButton(
                    onPressed: selectedBranch != null
                        ? () => onSelect(selectedBranch!)
                        : null,
                    child: const Text(
                      'تأكيد الفرع',
                      style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold),
                    ),
                  ),
                ),
              ),
            ],
          ),
        );
      },
    );
  }
}