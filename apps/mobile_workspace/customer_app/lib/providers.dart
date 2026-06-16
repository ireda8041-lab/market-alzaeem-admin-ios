import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:core_package/core_package.dart';

// Re-export providers from core_package with customer-specific overrides
export 'package:core_package/providers.dart'
    show
        apiClientProvider,
        authServiceProvider,
        productServiceProvider,
        cartServiceProvider,
        orderServiceProvider,
        addressServiceProvider,
        b2bServiceProvider,
        profileServiceProvider,
        notificationServiceProvider,
        walletServiceProvider,
        categoryServiceProvider,
        bannerServiceProvider,
        wishlistServiceProvider,
        categoriesProvider,
        bannersProvider,
        userProfileProvider,
        myOrdersProvider,
        selectedTabProvider,
        cartRefreshProvider,
        isLoggedInProvider,
        localeProvider,
        realtimeClientProvider,
        realtimeConnectionStateProvider,
        realtimeMessagesProvider,
        offlineSyncEngineProvider,
        syncStatusProvider,
        orderPollingProvider,
        walletProvider,
        walletTransactionsProvider,
        addressesProvider,
        wishlistProvider,
        notificationsProvider,
        unreadNotificationsCountProvider,
        deepLinkProvider,
        analyticsEventsProvider;