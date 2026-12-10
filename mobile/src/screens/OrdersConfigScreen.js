import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, ORDER_STATUSES, formatBRL } from '../theme';
import { checkBackendHealth } from '../services/api';
import { sendLocalNotification, triggerHaptic } from '../services/device';

const STATUS_FLOW = ['Processando', 'Em Separação', 'Enviado', 'Entregue'];

function statusColor(status) {
  switch (status) {
    case 'Entregue':
      return COLORS.success;
    case 'Enviado':
      return COLORS.primary;
    case 'Em Separação':
      return COLORS.secondary;
    case 'Cancelado':
      return COLORS.danger;
    default:
      return COLORS.warning;
  }
}

export default function OrdersConfigScreen({
  orders,
  loading,
  orderFilters,
  onChangeOrderFilters,
  onRefreshOrders,
  onUpdateOrderStatus,
  apiUrl,
  backendOnline,
  onSaveApiUrl,
  favoritesCount,
  cartCount,
}) {
  const [urlInput, setUrlInput] = useState(apiUrl);
  const [testingHealth, setTestingHealth] = useState(false);
  const [showServerConfig, setShowServerConfig] = useState(!backendOnline);

  useEffect(() => {
    setUrlInput(apiUrl);
  }, [apiUrl]);

  const handleSaveAndTest = async () => {
    setTestingHealth(true);
    try {
      const saved = await onSaveApiUrl(urlInput);
      const health = await checkBackendHealth(saved);
      await triggerHaptic('success');
      Alert.alert(
        'Backend Conectado!',
        `Servidor ${health.service} online.\nProdutos no banco: ${health.products_count}\nPedidos: ${health.orders_count}`
      );
      setShowServerConfig(false);
    } catch (err) {
      Alert.alert(
        'Falha de Conexão',
        `${err.message}\n\nDica: use http://SEU_IP_WI_FI:5000 (mesma rede) ou a URL HTTPS do ngrok.`
      );
    } finally {
      setTestingHealth(false);
    }
  };

  const handleTestNotification = async () => {
    const sent = await sendLocalNotification(
      'UltronPC • Alerta Gamer',
      'Notificação local nativa funcionando no seu dispositivo!'
    );
    await triggerHaptic('success');
    if (!sent) {
      Alert.alert(
        'Notificação',
        'No preview Web as notificações nativas são simuladas. No Expo Go no celular a notificação aparece na barra do sistema!'
      );
    }
  };

  const renderHeader = () => (
    <View style={styles.header}>
      <View style={styles.titleRow}>
        <View>
          <Text style={styles.title}>Pedidos &amp; Sistema</Text>
          <Text style={styles.subtitle}>
            Histórico persistido no SQLite • Atualização de status
          </Text>
        </View>
        <TouchableOpacity
          style={styles.configToggle}
          onPress={() => setShowServerConfig((prev) => !prev)}
        >
          <Ionicons name="settings-outline" size={18} color={COLORS.primary} />
          <Text style={styles.configToggleText}>API</Text>
        </TouchableOpacity>
      </View>

      {/* Server Config & Native Resources Diagnostic Panel */}
      {showServerConfig ? (
        <View style={styles.configCard}>
          <Text style={styles.configTitle}>Conexão com Backend Flask</Text>
          <Text style={styles.configHint}>
            Mesmo Wi-Fi: http://SEU_IP:5000  |  Online: https://xxxx.ngrok-free.app
          </Text>
          <TextInput
            style={styles.urlInput}
            value={urlInput}
            onChangeText={setUrlInput}
            placeholder="http://192.168.0.100:5000"
            placeholderTextColor={COLORS.textDim}
            autoCapitalize="none"
            autoCorrect={false}
          />
          <View style={styles.configBtns}>
            <TouchableOpacity
              style={styles.saveUrlBtn}
              disabled={testingHealth}
              onPress={handleSaveAndTest}
            >
              {testingHealth ? (
                <ActivityIndicator size="small" color={COLORS.bg} />
              ) : (
                <Text style={styles.saveUrlBtnText}>Salvar e Testar API</Text>
              )}
            </TouchableOpacity>

            <TouchableOpacity style={styles.notifBtn} onPress={handleTestNotification}>
              <Ionicons name="notifications-outline" size={16} color={COLORS.primary} />
              <Text style={styles.notifBtnText}>Testar Notificação</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.nativeSummary}>
            <Text style={styles.nativeSummaryText}>
              Armazenamento Local: {cartCount} itens no carrinho • {favoritesCount} favoritos
            </Text>
          </View>
        </View>
      ) : null}

      {/* Search & Status Filter */}
      <View style={styles.searchBox}>
        <Ionicons name="search" size={18} color={COLORS.textMuted} />
        <TextInput
          style={styles.searchInput}
          placeholder="Filtrar por cliente, cidade ou nº pedido..."
          placeholderTextColor={COLORS.textDim}
          value={orderFilters.search}
          onChangeText={(text) => onChangeOrderFilters({ ...orderFilters, search: text })}
        />
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chipsScroll}
      >
        {ORDER_STATUSES.map((st) => {
          const active = orderFilters.status === st;
          return (
            <TouchableOpacity
              key={st}
              style={[styles.chip, active && styles.chipActive]}
              onPress={() => onChangeOrderFilters({ ...orderFilters, status: st })}
            >
              <Text style={[styles.chipText, active && styles.chipTextActive]}>{st}</Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );

  const renderOrder = ({ item }) => {
    const color = statusColor(item.status);
    const currentIdx = STATUS_FLOW.indexOf(item.status);
    const nextStatus =
      currentIdx >= 0 && currentIdx < STATUS_FLOW.length - 1
        ? STATUS_FLOW[currentIdx + 1]
        : null;

    return (
      <View style={styles.orderCard}>
        <View style={styles.orderTop}>
          <Text style={styles.orderId}>Pedido #{item.id}</Text>
          <View style={[styles.statusBadge, { borderColor: color }]}>
            <Text style={[styles.statusText, { color }]}>{item.status}</Text>
          </View>
        </View>

        <Text style={styles.customerName}>{item.customer_name}</Text>
        {item.address || item.city ? (
          <Text style={styles.addressText}>
            {[item.address, item.city, item.state].filter(Boolean).join(', ')}
            {item.cep ? ` • CEP ${item.cep}` : ''}
          </Text>
        ) : null}
        {item.latitude != null && item.longitude != null ? (
          <Text style={styles.gpsText}>
            GPS entrega: {item.latitude}, {item.longitude}
          </Text>
        ) : null}

        <View style={styles.itemsBox}>
          {(item.items || []).map((oi) => (
            <Text key={oi.id} style={styles.itemLine}>
              • {oi.quantity}x {oi.product_name} ({formatBRL(oi.unit_price_brl)})
            </Text>
          ))}
        </View>

        <View style={styles.orderFooter}>
          <View>
            <Text style={styles.totalLabel}>Total do pedido</Text>
            <Text style={styles.totalVal}>{formatBRL(item.total_brl)}</Text>
          </View>

          <View style={styles.orderActions}>
            {nextStatus ? (
              <TouchableOpacity
                style={styles.advanceBtn}
                onPress={() => onUpdateOrderStatus(item.id, nextStatus)}
              >
                <Text style={styles.advanceBtnText}>Avançar: {nextStatus}</Text>
              </TouchableOpacity>
            ) : null}

            {item.status !== 'Cancelado' && item.status !== 'Entregue' ? (
              <TouchableOpacity
                style={styles.cancelOrderBtn}
                onPress={() => onUpdateOrderStatus(item.id, 'Cancelado')}
              >
                <Ionicons name="close" size={16} color={COLORS.danger} />
              </TouchableOpacity>
            ) : null}
          </View>
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <FlatList
        data={orders}
        keyExtractor={(item) => String(item.id)}
        ListHeaderComponent={renderHeader}
        renderItem={renderOrder}
        refreshing={loading}
        onRefresh={onRefreshOrders}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.emptyBox}>
            <Ionicons name="receipt-outline" size={44} color={COLORS.textDim} />
            <Text style={styles.emptyText}>Nenhum pedido encontrado para este filtro.</Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  listContent: { padding: 16, paddingBottom: 36 },
  header: { marginBottom: 12 },
  titleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  title: { color: COLORS.text, fontSize: 22, fontWeight: '900' },
  subtitle: { color: COLORS.textMuted, fontSize: 12, marginTop: 2 },
  configToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.primary,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 10,
  },
  configToggleText: { color: COLORS.primary, fontWeight: '800', fontSize: 12 },
  configCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.primary,
    padding: 12,
    marginBottom: 12,
  },
  configTitle: { color: COLORS.text, fontWeight: '800', fontSize: 14, marginBottom: 4 },
  configHint: { color: COLORS.textMuted, fontSize: 11, marginBottom: 8 },
  urlInput: {
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    color: COLORS.text,
    paddingHorizontal: 10,
    paddingVertical: 9,
    fontSize: 13,
    marginBottom: 10,
  },
  configBtns: { flexDirection: 'row', gap: 8 },
  saveUrlBtn: {
    flex: 1,
    backgroundColor: COLORS.primary,
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveUrlBtnText: { color: COLORS.bg, fontWeight: '900', fontSize: 13 },
  notifBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.primary,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 10,
  },
  notifBtnText: { color: COLORS.primary, fontWeight: '700', fontSize: 12 },
  nativeSummary: {
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  nativeSummaryText: { color: COLORS.textMuted, fontSize: 11 },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 42,
    marginBottom: 10,
  },
  searchInput: { flex: 1, color: COLORS.text, fontSize: 13 },
  chipsScroll: { gap: 8 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 18,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  chipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  chipText: { color: COLORS.textMuted, fontSize: 12, fontWeight: '600' },
  chipTextActive: { color: COLORS.bg, fontWeight: '800' },
  orderCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    marginBottom: 12,
  },
  orderTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  orderId: { color: COLORS.primary, fontSize: 15, fontWeight: '900' },
  statusBadge: {
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 10,
  },
  statusText: { fontSize: 11, fontWeight: '800' },
  customerName: { color: COLORS.text, fontSize: 15, fontWeight: '700' },
  addressText: { color: COLORS.textMuted, fontSize: 12, marginTop: 2 },
  gpsText: { color: COLORS.success, fontSize: 11, marginTop: 2 },
  itemsBox: {
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: COLORS.surfaceAlt,
    gap: 3,
  },
  itemLine: { color: COLORS.text, fontSize: 12 },
  orderFooter: {
    marginTop: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  totalLabel: { color: COLORS.textMuted, fontSize: 11 },
  totalVal: { color: COLORS.primary, fontSize: 17, fontWeight: '900' },
  orderActions: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  advanceBtn: {
    backgroundColor: COLORS.secondary,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 8,
  },
  advanceBtnText: { color: COLORS.text, fontSize: 11, fontWeight: '800' },
  cancelOrderBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.danger,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyBox: { paddingVertical: 40, alignItems: 'center', gap: 10 },
  emptyText: { color: COLORS.textMuted, fontSize: 13 },
});
