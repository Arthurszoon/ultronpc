import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { COLORS, formatBRL } from '../theme';
import { fetchAddressByCep } from '../services/api';
import {
  getLocationAndCalculateFreight,
  subscribeShakeDetector,
  triggerHaptic,
} from '../services/device';

export default function CartCheckoutScreen({
  cart,
  apiUrl,
  couponCode,
  onUnlockCoupon,
  onUpdateQty,
  onRemoveItem,
  onSubmitOrder,
}) {
  const [customerName, setCustomerName] = useState('');
  const [cep, setCep] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [stateUf, setStateUf] = useState('');
  const [gpsInfo, setGpsInfo] = useState(null);
  const [shippingBrl, setShippingBrl] = useState(29.9);
  const [loadingCep, setLoadingCep] = useState(false);
  const [loadingGps, setLoadingGps] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Native Motion Sensor (Accelerometer) for Shake-to-Win Coupon
  useEffect(() => {
    const unsubscribe = subscribeShakeDetector(async () => {
      if (couponCode !== 'ULTRON10') {
        await triggerHaptic('success');
        onUnlockCoupon('ULTRON10');
        Alert.alert(
          'Cupom Gamer Desbloqueado!',
          'Você agitou o dispositivo e ganhou 10% OFF com o cupom ULTRON10!'
        );
      }
    });
    return unsubscribe;
  }, [couponCode, onUnlockCoupon]);

  const subtotal = cart.reduce((acc, item) => acc + item.price_brl * item.quantity, 0);
  const discount = couponCode === 'ULTRON10' ? Number((subtotal * 0.1).toFixed(2)) : 0;
  const effectiveShipping = cart.length > 0 ? shippingBrl : 0;
  const total = Math.max(0, subtotal - discount + effectiveShipping);

  const handleLookupCep = async () => {
    setLoadingCep(true);
    try {
      const data = await fetchAddressByCep(cep, apiUrl);
      setCep(data.cep || cep);
      const street = [data.logradouro, data.bairro].filter(Boolean).join(' - ');
      setAddress(street || address);
      setCity(data.localidade || city);
      setStateUf(data.uf || stateUf);
      await triggerHaptic('light');
    } catch (err) {
      Alert.alert('Consulta ViaCEP', err.message || 'Não foi possível consultar o CEP.');
    } finally {
      setLoadingCep(false);
    }
  };

  const handleCalculateGpsFreight = async () => {
    setLoadingGps(true);
    try {
      const loc = await getLocationAndCalculateFreight();
      setGpsInfo(loc);
      setShippingBrl(loc.freightBrl);
      if (loc.city && !city) setCity(loc.city);
      if (loc.state && !stateUf) setStateUf(loc.state);
      await triggerHaptic('success');
    } catch (err) {
      Alert.alert('Geolocalização (GPS)', err.message || 'Erro ao obter localização.');
    } finally {
      setLoadingGps(false);
    }
  };

  const handleManualShakeTest = async () => {
    await triggerHaptic('success');
    onUnlockCoupon('ULTRON10');
  };

  const handleCheckout = async () => {
    if (cart.length === 0) {
      Alert.alert('Carrinho vazio', 'Adicione pelo menos um equipamento gamer.');
      return;
    }
    if (!customerName.trim()) {
      Alert.alert('Dados do cliente', 'Informe o nome completo para o pedido.');
      return;
    }

    setSubmitting(true);
    try {
      await onSubmitOrder({
        customer_name: customerName.trim(),
        cep: cep.trim(),
        address: address.trim(),
        city: city.trim(),
        state: stateUf.trim(),
        latitude: gpsInfo?.latitude ?? null,
        longitude: gpsInfo?.longitude ?? null,
        shipping_brl: effectiveShipping,
        coupon_code: couponCode || '',
        items: cart.map((item) => ({
          product_id: item.id,
          quantity: item.quantity,
        })),
      });
      setCustomerName('');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Carrinho &amp; Checkout</Text>
      <Text style={styles.subtitle}>
        Salvo localmente • API ViaCEP • GPS Frete • Sensor Shake
      </Text>

      {/* Cart Items */}
      {cart.length === 0 ? (
        <View style={styles.emptyCard}>
          <Ionicons name="cart-outline" size={44} color={COLORS.textDim} />
          <Text style={styles.emptyText}>Seu carrinho gamer está vazio.</Text>
          <Text style={styles.emptySub}>
            Explore a aba Loja para adicionar GPUs, CPUs e periféricos.
          </Text>
        </View>
      ) : (
        <View style={styles.sectionCard}>
          {cart.map((item) => (
            <View key={item.id} style={styles.cartRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.itemName} numberOfLines={1}>
                  {item.name}
                </Text>
                <Text style={styles.itemPrice}>{formatBRL(item.price_brl)} un.</Text>
              </View>

              <View style={styles.qtyBox}>
                <TouchableOpacity
                  style={styles.qtyBtn}
                  onPress={() => onUpdateQty(item.id, item.quantity - 1)}
                >
                  <Ionicons name="remove" size={16} color={COLORS.text} />
                </TouchableOpacity>
                <Text style={styles.qtyText}>{item.quantity}</Text>
                <TouchableOpacity
                  style={styles.qtyBtn}
                  onPress={() => onUpdateQty(item.id, item.quantity + 1)}
                >
                  <Ionicons name="add" size={16} color={COLORS.text} />
                </TouchableOpacity>
              </View>

              <TouchableOpacity
                style={styles.removeBtn}
                onPress={() => onRemoveItem(item.id)}
              >
                <Ionicons name="trash-outline" size={18} color={COLORS.danger} />
              </TouchableOpacity>
            </View>
          ))}
        </View>
      )}

      {/* Shake Sensor Coupon Card */}
      <View style={styles.sensorCard}>
        <View style={styles.sensorHeader}>
          <MaterialCommunityIcons name="vibrate" size={22} color={COLORS.secondary} />
          <View style={{ flex: 1 }}>
            <Text style={styles.sensorTitle}>
              {couponCode === 'ULTRON10'
                ? 'Cupom ULTRON10 Ativo (10% OFF)!'
                : 'Agite o Celular para Ganhar 10% OFF'}
            </Text>
            <Text style={styles.sensorSub}>
              Recurso nativo: Acelerômetro detecta movimento físico do aparelho.
            </Text>
          </View>
        </View>
        {couponCode !== 'ULTRON10' ? (
          <TouchableOpacity style={styles.shakeTestBtn} onPress={handleManualShakeTest}>
            <Text style={styles.shakeTestText}>Ativar Cupom (ou Agite o Aparelho)</Text>
          </TouchableOpacity>
        ) : null}
      </View>

      {/* Customer & External ViaCEP + Native GPS */}
      <View style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>Entrega &amp; Endereço</Text>

        <Text style={styles.label}>Nome do Cliente *</Text>
        <TextInput
          style={styles.input}
          placeholder="Ex: Arthur Rocha"
          placeholderTextColor={COLORS.textDim}
          value={customerName}
          onChangeText={setCustomerName}
        />

        <Text style={styles.label}>CEP (API Externa ViaCEP)</Text>
        <View style={styles.cepRow}>
          <TextInput
            style={[styles.input, { flex: 1, marginBottom: 0 }]}
            placeholder="01310-100"
            placeholderTextColor={COLORS.textDim}
            keyboardType="number-pad"
            value={cep}
            onChangeText={setCep}
          />
          <TouchableOpacity
            style={styles.cepBtn}
            disabled={loadingCep}
            onPress={handleLookupCep}
          >
            {loadingCep ? (
              <ActivityIndicator size="small" color={COLORS.bg} />
            ) : (
              <Text style={styles.cepBtnText}>Buscar CEP</Text>
            )}
          </TouchableOpacity>
        </View>

        <Text style={[styles.label, { marginTop: 12 }]}>Endereço</Text>
        <TextInput
          style={styles.input}
          placeholder="Rua, número e bairro"
          placeholderTextColor={COLORS.textDim}
          value={address}
          onChangeText={setAddress}
        />

        <View style={styles.twoCols}>
          <View style={{ flex: 2 }}>
            <Text style={styles.label}>Cidade</Text>
            <TextInput
              style={styles.input}
              placeholder="São Paulo"
              placeholderTextColor={COLORS.textDim}
              value={city}
              onChangeText={setCity}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.label}>UF</Text>
            <TextInput
              style={styles.input}
              placeholder="SP"
              placeholderTextColor={COLORS.textDim}
              maxLength={2}
              autoCapitalize="characters"
              value={stateUf}
              onChangeText={setStateUf}
            />
          </View>
        </View>

        <TouchableOpacity
          style={styles.gpsBtn}
          disabled={loadingGps}
          onPress={handleCalculateGpsFreight}
        >
          {loadingGps ? (
            <ActivityIndicator size="small" color={COLORS.primary} />
          ) : (
            <>
              <Ionicons name="location" size={18} color={COLORS.primary} />
              <Text style={styles.gpsBtnText}>Calcular Frete via GPS do Aparelho</Text>
            </>
          )}
        </TouchableOpacity>

        {gpsInfo ? (
          <Text style={styles.gpsResult}>
            GPS: {gpsInfo.latitude}, {gpsInfo.longitude} ({gpsInfo.distanceKm} km do CD UltronPC)
          </Text>
        ) : null}
      </View>

      {/* Order Summary */}
      <View style={styles.summaryCard}>
        <View style={styles.sumRow}>
          <Text style={styles.sumLabel}>Subtotal</Text>
          <Text style={styles.sumValue}>{formatBRL(subtotal)}</Text>
        </View>
        <View style={styles.sumRow}>
          <Text style={styles.sumLabel}>Desconto ({couponCode || 'Sem cupom'})</Text>
          <Text style={[styles.sumValue, { color: COLORS.success }]}>
            - {formatBRL(discount)}
          </Text>
        </View>
        <View style={styles.sumRow}>
          <Text style={styles.sumLabel}>Frete Expresso</Text>
          <Text style={styles.sumValue}>{formatBRL(effectiveShipping)}</Text>
        </View>
        <View style={styles.divider} />
        <View style={styles.sumRow}>
          <Text style={styles.totalLabel}>Total</Text>
          <Text style={styles.totalValue}>{formatBRL(total)}</Text>
        </View>

        <TouchableOpacity
          style={[styles.checkoutBtn, (submitting || cart.length === 0) && { opacity: 0.6 }]}
          disabled={submitting || cart.length === 0}
          onPress={handleCheckout}
        >
          {submitting ? (
            <ActivityIndicator color={COLORS.bg} />
          ) : (
            <>
              <Ionicons name="checkmark-circle" size={20} color={COLORS.bg} />
              <Text style={styles.checkoutBtnText}>Finalizar Pedido</Text>
            </>
          )}
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  content: { padding: 16, paddingBottom: 40 },
  title: { color: COLORS.text, fontSize: 22, fontWeight: '900' },
  subtitle: { color: COLORS.textMuted, fontSize: 12, marginTop: 2, marginBottom: 14 },
  emptyCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 24,
    alignItems: 'center',
    gap: 6,
    marginBottom: 14,
  },
  emptyText: { color: COLORS.text, fontSize: 15, fontWeight: '700' },
  emptySub: { color: COLORS.textMuted, fontSize: 12, textAlign: 'center' },
  sectionCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    marginBottom: 14,
  },
  sectionTitle: { color: COLORS.primary, fontSize: 14, fontWeight: '800', marginBottom: 10 },
  cartRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.surfaceAlt,
  },
  itemName: { color: COLORS.text, fontSize: 14, fontWeight: '700' },
  itemPrice: { color: COLORS.primary, fontSize: 12, fontWeight: '600', marginTop: 2 },
  qtyBox: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  qtyBtn: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyText: { color: COLORS.text, fontWeight: '800', minWidth: 18, textAlign: 'center' },
  removeBtn: { padding: 4 },
  sensorCard: {
    backgroundColor: '#1B1130',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.secondary,
    padding: 14,
    marginBottom: 14,
    gap: 10,
  },
  sensorHeader: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  sensorTitle: { color: COLORS.text, fontSize: 14, fontWeight: '800' },
  sensorSub: { color: COLORS.textMuted, fontSize: 11, marginTop: 2 },
  shakeTestBtn: {
    backgroundColor: COLORS.secondary,
    borderRadius: 8,
    paddingVertical: 8,
    alignItems: 'center',
  },
  shakeTestText: { color: COLORS.text, fontSize: 12, fontWeight: '800' },
  label: { color: COLORS.textMuted, fontSize: 12, fontWeight: '700', marginBottom: 6 },
  input: {
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    color: COLORS.text,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    marginBottom: 12,
  },
  cepRow: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  cepBtn: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 14,
    height: 44,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cepBtnText: { color: COLORS.bg, fontWeight: '800', fontSize: 13 },
  twoCols: { flexDirection: 'row', gap: 10 },
  gpsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.primary,
    borderRadius: 10,
    paddingVertical: 11,
  },
  gpsBtnText: { color: COLORS.primary, fontWeight: '800', fontSize: 13 },
  gpsResult: { color: COLORS.success, fontSize: 12, fontWeight: '600', marginTop: 8, textAlign: 'center' },
  summaryCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
  },
  sumRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  sumLabel: { color: COLORS.textMuted, fontSize: 13 },
  sumValue: { color: COLORS.text, fontSize: 14, fontWeight: '700' },
  divider: { height: 1, backgroundColor: COLORS.border, marginVertical: 8 },
  totalLabel: { color: COLORS.text, fontSize: 16, fontWeight: '900' },
  totalValue: { color: COLORS.primary, fontSize: 20, fontWeight: '900' },
  checkoutBtn: {
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.success,
    paddingVertical: 14,
    borderRadius: 12,
  },
  checkoutBtnText: { color: COLORS.bg, fontSize: 16, fontWeight: '900' },
});
