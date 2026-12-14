import React, { useCallback, useEffect, useState } from 'react';
import { Alert, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { COLORS } from './src/theme';
import {
  DEFAULT_API_URL,
  createOrder,
  createProduct,
  deleteProduct,
  fetchOrders,
  fetchProducts,
  fetchUsdBrlRate,
  getSavedApiUrl,
  saveApiUrl,
  updateOrderStatus,
  updateProduct,
} from './src/services/api';
import {
  initNotificationsChannel,
  loadCartStorage,
  loadCouponStorage,
  loadFavoritesStorage,
  saveCartStorage,
  saveCouponStorage,
  saveFavoritesStorage,
  sendLocalNotification,
  triggerHaptic,
} from './src/services/device';

import CatalogScreen from './src/screens/CatalogScreen';
import ProductDetailScreen from './src/screens/ProductDetailScreen';
import ManageProductScreen from './src/screens/ManageProductScreen';
import CartCheckoutScreen from './src/screens/CartCheckoutScreen';
import OrdersConfigScreen from './src/screens/OrdersConfigScreen';

function UltronAppContent() {
  const [activeTab, setActiveTab] = useState('catalog'); // catalog | manage | cart | orders
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [editingProduct, setEditingProduct] = useState(null);

  const [apiUrl, setApiUrl] = useState(DEFAULT_API_URL);
  const [backendOnline, setBackendOnline] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const [products, setProducts] = useState([]);
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [filters, setFilters] = useState({
    category: 'Todos',
    search: '',
    inStockOnly: false,
    featuredOnly: false,
    maxPrice: '',
    sort: 'newest',
  });

  const [orders, setOrders] = useState([]);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [orderFilters, setOrderFilters] = useState({
    status: 'Todos',
    search: '',
  });

  const [usdRateInfo, setUsdRateInfo] = useState({ usd_brl: 5.85, source: 'Carregando...' });
  const [cart, setCart] = useState([]);
  const [favorites, setFavorites] = useState([]);
  const [couponCode, setCouponCode] = useState('');
  const [bootstrapped, setBootstrapped] = useState(false);

  // Load persisted local storage on startup
  useEffect(() => {
    (async () => {
      const [savedUrl, savedCart, savedFavs, savedCoupon] = await Promise.all([
        getSavedApiUrl(),
        loadCartStorage(),
        loadFavoritesStorage(),
        loadCouponStorage(),
      ]);
      setApiUrl(savedUrl);
      setCart(savedCart);
      setFavorites(savedFavs);
      setCouponCode(savedCoupon);
      setBootstrapped(true);
      initNotificationsChannel();
    })();
  }, []);

  const loadRate = useCallback(async (urlToUse) => {
    const info = await fetchUsdBrlRate(urlToUse);
    setUsdRateInfo(info);
  }, []);

  const loadProducts = useCallback(
    async (urlToUse, activeFilters) => {
      setLoadingProducts(true);
      try {
        const res = await fetchProducts(urlToUse, activeFilters);
        setProducts(res.products || []);
        setBackendOnline(true);
        setErrorMsg('');
      } catch (err) {
        setBackendOnline(false);
        setErrorMsg(err.message || 'Erro ao buscar produtos.');
      } finally {
        setLoadingProducts(false);
      }
    },
    []
  );

  const loadOrders = useCallback(async (urlToUse, activeOrderFilters) => {
    setLoadingOrders(true);
    try {
      const res = await fetchOrders(urlToUse, activeOrderFilters);
      setOrders(res.orders || []);
      setBackendOnline(true);
    } catch {
      // Handled by connection pill
    } finally {
      setLoadingOrders(false);
    }
  }, []);

  useEffect(() => {
    if (!bootstrapped) return;
    loadRate(apiUrl);
  }, [bootstrapped, apiUrl, loadRate]);

  useEffect(() => {
    if (!bootstrapped) return;
    loadProducts(apiUrl, filters);
  }, [bootstrapped, apiUrl, filters, loadProducts]);

  useEffect(() => {
    if (!bootstrapped) return;
    loadOrders(apiUrl, orderFilters);
  }, [bootstrapped, apiUrl, orderFilters, loadOrders]);

  const handleSaveApiUrl = async (newUrl) => {
    const clean = await saveApiUrl(newUrl);
    setApiUrl(clean);
    return clean;
  };

  const handleToggleFavorite = async (productId) => {
    await triggerHaptic('light');
    setFavorites((prev) => {
      const next = prev.includes(productId)
        ? prev.filter((id) => id !== productId)
        : [...prev, productId];
      saveFavoritesStorage(next);
      return next;
    });
  };

  const handleAddToCart = async (product) => {
    await triggerHaptic('success');
    setCart((prev) => {
      const existing = prev.find((i) => i.id === product.id);
      let next;
      if (existing) {
        const nextQty = Math.min(product.stock, existing.quantity + 1);
        next = prev.map((i) => (i.id === product.id ? { ...i, quantity: nextQty } : i));
      } else {
        next = [
          ...prev,
          {
            id: product.id,
            name: product.name,
            price_brl: product.price_brl,
            stock: product.stock,
            quantity: 1,
          },
        ];
      }
      saveCartStorage(next);
      return next;
    });
    Alert.alert('Adicionado!', `${product.name} foi adicionado ao carrinho.`);
  };

  const handleUpdateCartQty = (productId, newQty) => {
    if (newQty <= 0) {
      handleRemoveCartItem(productId);
      return;
    }
    setCart((prev) => {
      const next = prev.map((item) =>
        item.id === productId
          ? { ...item, quantity: Math.min(item.stock || 99, newQty) }
          : item
      );
      saveCartStorage(next);
      return next;
    });
  };

  const handleRemoveCartItem = (productId) => {
    setCart((prev) => {
      const next = prev.filter((item) => item.id !== productId);
      saveCartStorage(next);
      return next;
    });
  };

  const handleUnlockCoupon = useCallback((code) => {
    setCouponCode(code);
    saveCouponStorage(code);
  }, []);

  const handleSaveProduct = async (payload, productId) => {
    try {
      let saved;
      if (productId) {
        saved = await updateProduct(apiUrl, productId, payload);
        await sendLocalNotification('UltronPC • Produto Atualizado', saved.name);
        Alert.alert('Atualizado!', `${saved.name} foi atualizado com sucesso.`);
      } else {
        saved = await createProduct(apiUrl, payload);
        await sendLocalNotification('UltronPC • Novo Equipamento', `${saved.name} cadastrado!`);
        Alert.alert('Cadastrado!', `${saved.name} foi salvo no catálogo da UltronPC.`);
      }
      await triggerHaptic('success');
      setEditingProduct(null);
      setSelectedProduct(null);
      setActiveTab('catalog');
      await loadProducts(apiUrl, filters);
    } catch (err) {
      Alert.alert('Erro ao salvar', err.message || 'Verifique a conexão com o backend.');
    }
  };

  const handleDeleteProduct = async (productId) => {
    try {
      await deleteProduct(apiUrl, productId);
      await triggerHaptic('warning');
      setSelectedProduct(null);
      await loadProducts(apiUrl, filters);
      Alert.alert('Removido', 'Equipamento excluído do catálogo.');
    } catch (err) {
      Alert.alert('Erro', err.message || 'Não foi possível remover o produto.');
    }
  };

  const handleSubmitOrder = async (orderPayload) => {
    try {
      const created = await createOrder(apiUrl, orderPayload);
      await triggerHaptic('success');
      setCart([]);
      saveCartStorage([]);
      await sendLocalNotification(
        `UltronPC • Pedido #${created.id} Confirmado!`,
        `Total R$ ${created.total_brl.toFixed(2)} — Status: ${created.status}`
      );
      Alert.alert(
        'Pedido Confirmado!',
        `Pedido #${created.id} registrado com sucesso!`
      );
      await Promise.all([
        loadProducts(apiUrl, filters),
        loadOrders(apiUrl, orderFilters),
      ]);
      setActiveTab('orders');
    } catch (err) {
      Alert.alert('Erro no Pedido', err.message || 'Falha ao finalizar o pedido.');
    }
  };

  const handleUpdateOrderStatus = async (orderId, nextStatus) => {
    try {
      const updated = await updateOrderStatus(apiUrl, orderId, nextStatus);
      await triggerHaptic('success');
      await sendLocalNotification(
        `UltronPC • Pedido #${updated.id}`,
        `Status atualizado para: ${updated.status}`
      );
      await loadOrders(apiUrl, orderFilters);
    } catch (err) {
      Alert.alert('Erro', err.message || 'Não foi possível atualizar o status.');
    }
  };

  const totalCartItems = cart.reduce((acc, i) => acc + i.quantity, 0);

  const renderScreen = () => {
    if (selectedProduct) {
      return (
        <ProductDetailScreen
          product={selectedProduct}
          apiUrl={apiUrl}
          usdRateInfo={usdRateInfo}
          isFavorite={favorites.includes(selectedProduct.id)}
          onToggleFavorite={handleToggleFavorite}
          onAddToCart={handleAddToCart}
          onEdit={(prod) => {
            setEditingProduct(prod);
            setSelectedProduct(null);
            setActiveTab('manage');
          }}
          onDelete={handleDeleteProduct}
          onBack={() => setSelectedProduct(null)}
        />
      );
    }

    switch (activeTab) {
      case 'manage':
        return (
          <ManageProductScreen
            editingProduct={editingProduct}
            apiUrl={apiUrl}
            onSave={handleSaveProduct}
            onCancelEdit={() => {
              setEditingProduct(null);
              setActiveTab('catalog');
            }}
          />
        );
      case 'cart':
        return (
          <CartCheckoutScreen
            cart={cart}
            apiUrl={apiUrl}
            couponCode={couponCode}
            onUnlockCoupon={handleUnlockCoupon}
            onUpdateQty={handleUpdateCartQty}
            onRemoveItem={handleRemoveCartItem}
            onSubmitOrder={handleSubmitOrder}
          />
        );
      case 'orders':
        return (
          <OrdersConfigScreen
            orders={orders}
            loading={loadingOrders}
            orderFilters={orderFilters}
            onChangeOrderFilters={setOrderFilters}
            onRefreshOrders={() => loadOrders(apiUrl, orderFilters)}
            onUpdateOrderStatus={handleUpdateOrderStatus}
            apiUrl={apiUrl}
            backendOnline={backendOnline}
            onSaveApiUrl={handleSaveApiUrl}
            favoritesCount={favorites.length}
            cartCount={totalCartItems}
          />
        );
      case 'catalog':
      default:
        return (
          <CatalogScreen
            products={products}
            loading={loadingProducts}
            errorMsg={errorMsg}
            backendOnline={backendOnline}
            apiUrl={apiUrl}
            usdRateInfo={usdRateInfo}
            filters={filters}
            onChangeFilters={setFilters}
            onRefresh={() => loadProducts(apiUrl, filters)}
            onRefreshRate={() => loadRate(apiUrl)}
            favorites={favorites}
            onToggleFavorite={handleToggleFavorite}
            onAddToCart={handleAddToCart}
            onSelectProduct={(prod) => setSelectedProduct(prod)}
            onOpenConfig={() => setActiveTab('orders')}
          />
        );
    }
  };

  const tabs = [
    { key: 'catalog', label: 'Loja', icon: 'storefront-outline', activeIcon: 'storefront' },
    { key: 'manage', label: editingProduct ? 'Editar' : 'Cadastrar', icon: 'add-circle-outline', activeIcon: 'add-circle' },
    { key: 'cart', label: 'Carrinho', icon: 'cart-outline', activeIcon: 'cart', badge: totalCartItems },
    { key: 'orders', label: 'Pedidos', icon: 'receipt-outline', activeIcon: 'receipt' },
  ];

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right', 'bottom']}>
      <StatusBar style="dark" backgroundColor={COLORS.bg} />
      <View style={styles.screenArea}>{renderScreen()}</View>

      {!selectedProduct ? (
        <View style={styles.tabBarOuter}>
        <View style={styles.tabBar}>
          {tabs.map((tab) => {
            const isActive = activeTab === tab.key;
            return (
              <TouchableOpacity
                key={tab.key}
                style={styles.tabItem}
                onPress={() => {
                  if (tab.key !== 'manage') setEditingProduct(null);
                  setActiveTab(tab.key);
                }}
              >
                <View style={styles.tabIconWrap}>
                  <Ionicons
                    name={isActive ? tab.activeIcon : tab.icon}
                    size={22}
                    color={isActive ? COLORS.primary : COLORS.textMuted}
                  />
                  {tab.badge > 0 ? (
                    <View style={styles.badge}>
                      <Text style={styles.badgeText}>{tab.badge}</Text>
                    </View>
                  ) : null}
                </View>
                <Text style={[styles.tabLabel, isActive && styles.tabLabelActive]}>
                  {tab.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
        </View>
      ) : null}
    </SafeAreaView>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <UltronAppContent />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: COLORS.bg },
  screenArea: { flex: 1, width: '100%', maxWidth: 760, alignSelf: 'center' },
  tabBarOuter: {
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  tabBar: {
    flexDirection: 'row',
    width: '100%',
    maxWidth: 760,
    alignSelf: 'center',
    paddingVertical: 8,
    paddingHorizontal: 6,
  },
  tabItem: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 3 },
  tabIconWrap: { position: 'relative' },
  tabLabel: { color: COLORS.textMuted, fontSize: 11, fontWeight: '600' },
  tabLabelActive: { color: COLORS.primary, fontWeight: '800' },
  badge: {
    position: 'absolute',
    top: -5,
    right: -10,
    backgroundColor: COLORS.danger,
    minWidth: 17,
    height: 17,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  badgeText: { color: COLORS.onPrimary, fontSize: 10, fontWeight: '900' },
});
