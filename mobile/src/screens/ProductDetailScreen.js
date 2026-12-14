import React, { useState } from 'react';
import {
  Alert,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { COLORS, formatBRL, formatUSD } from '../theme';
import { resolveImageUrl } from '../services/api';

export default function ProductDetailScreen({
  product,
  apiUrl,
  usdRateInfo,
  isFavorite,
  onToggleFavorite,
  onAddToCart,
  onEdit,
  onDelete,
  onBack,
}) {
  const [imgError, setImgError] = useState(false);

  if (!product) {
    return (
      <View style={styles.empty}>
        <Text style={styles.emptyText}>Produto não selecionado.</Text>
        <TouchableOpacity style={styles.backBtn} onPress={onBack}>
          <Text style={styles.backBtnText}>Voltar</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const outOfStock = product.stock <= 0;
  const imgUri = resolveImageUrl(product.image_url, apiUrl);

  const confirmDelete = () => {
    Alert.alert(
      'Remover Equipamento',
      `Deseja remover "${product.name}" do catálogo da UltronPC?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Remover',
          style: 'destructive',
          onPress: () => onDelete(product.id),
        },
      ]
    );
  };

  return (
    <View style={styles.container}>
      {/* Top Navigation Header */}
      <View style={styles.navBar}>
        <TouchableOpacity style={styles.navIconBtn} onPress={onBack}>
          <Ionicons name="arrow-back" size={22} color={COLORS.text} />
        </TouchableOpacity>
        <Text style={styles.navTitle} numberOfLines={1}>
          Detalhes do Equipamento
        </Text>
        <TouchableOpacity
          style={styles.navIconBtn}
          onPress={() => onToggleFavorite(product.id)}
        >
          <Ionicons
            name={isFavorite ? 'heart' : 'heart-outline'}
            size={22}
            color={isFavorite ? COLORS.danger : COLORS.text}
          />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.heroBox}>
          {imgUri && !imgError ? (
            <Image
              source={{ uri: imgUri }}
              style={styles.heroImage}
              resizeMode="contain"
              onError={() => setImgError(true)}
            />
          ) : (
            <View style={styles.heroFallback}>
              <MaterialCommunityIcons name="memory" size={64} color={COLORS.primary} />
              <Text style={styles.heroFallbackText}>{product.brand}</Text>
            </View>
          )}
        </View>

        <View style={styles.badgesRow}>
          <View style={styles.pillPrimary}>
            <Text style={styles.pillPrimaryText}>{product.category}</Text>
          </View>
          <View style={styles.pillSecondary}>
            <Text style={styles.pillSecondaryText}>{product.brand}</Text>
          </View>
          {product.featured ? (
            <View style={styles.pillFeatured}>
              <Ionicons name="flash" size={12} color={COLORS.onPrimary} />
              <Text style={styles.pillFeaturedText}>DESTAQUE</Text>
            </View>
          ) : null}
        </View>

        <Text style={styles.title}>{product.name}</Text>

        <View style={styles.priceCard}>
          <View>
            <Text style={styles.priceLabel}>À vista no PIX ou Cartão</Text>
            <Text style={styles.priceBrl}>{formatBRL(product.price_brl)}</Text>
            <Text style={styles.priceUsd}>
              Em dólar ({usdRateInfo.source}): {formatUSD(product.price_brl, usdRateInfo.usd_brl)}
            </Text>
          </View>
          <View style={[styles.stockBadge, outOfStock && styles.stockBadgeEmpty]}>
            <Text style={[styles.stockBadgeText, outOfStock && { color: COLORS.danger }]}>
              {outOfStock ? 'SEM ESTOQUE' : `${product.stock} UN.`}
            </Text>
          </View>
        </View>

        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>Especificações Técnicas</Text>
          <Text style={styles.sectionBody}>{product.specs}</Text>
        </View>

        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>Descrição</Text>
          <Text style={styles.sectionBody}>
            {product.description || 'Equipamento selecionado e testado pela equipe técnica UltronPC.'}
          </Text>
        </View>

        <View style={styles.actionsStack}>
          <TouchableOpacity
            style={[styles.primaryCta, outOfStock && styles.primaryCtaDisabled]}
            disabled={outOfStock}
            onPress={() => onAddToCart(product)}
          >
            <Ionicons
              name="cart"
              size={20}
              color={outOfStock ? COLORS.textDim : COLORS.onPrimary}
            />
            <Text style={[styles.primaryCtaText, outOfStock && { color: COLORS.textDim }]}>
              {outOfStock ? 'Produto Esgotado' : 'Adicionar ao Carrinho'}
            </Text>
          </TouchableOpacity>

          <View style={styles.adminRow}>
            <TouchableOpacity style={styles.editBtn} onPress={() => onEdit(product)}>
              <Ionicons name="create-outline" size={18} color={COLORS.primary} />
              <Text style={styles.editBtnText}>Editar Produto</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.deleteBtn} onPress={confirmDelete}>
              <Ionicons name="trash-outline" size={18} color={COLORS.danger} />
              <Text style={styles.deleteBtnText}>Excluir</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  navBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  navIconBtn: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: COLORS.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navTitle: { color: COLORS.text, fontSize: 16, fontWeight: '800', flex: 1, textAlign: 'center' },
  scrollContent: { padding: 16, paddingBottom: 40 },
  heroBox: {
    width: '100%',
    aspectRatio: 16 / 9,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 14,
  },
  heroImage: { width: '100%', height: '100%' },
  heroFallback: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8 },
  heroFallbackText: { color: COLORS.textMuted, fontWeight: '800', letterSpacing: 1.2 },
  badgesRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 10 },
  pillPrimary: {
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.primary,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  pillPrimaryText: { color: COLORS.primary, fontSize: 12, fontWeight: '700' },
  pillSecondary: {
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.secondary,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  pillSecondaryText: { color: COLORS.secondary, fontSize: 12, fontWeight: '700' },
  pillFeatured: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.warning,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  pillFeaturedText: { color: COLORS.onPrimary, fontSize: 11, fontWeight: '900' },
  title: { color: COLORS.text, fontSize: 22, fontWeight: '900', marginBottom: 14 },
  priceCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    marginBottom: 14,
  },
  priceLabel: { color: COLORS.textMuted, fontSize: 12 },
  priceBrl: { color: COLORS.primary, fontSize: 26, fontWeight: '900', marginTop: 2 },
  priceUsd: { color: COLORS.textMuted, fontSize: 12, marginTop: 4 },
  stockBadge: {
    backgroundColor: COLORS.primarySoft,
    borderWidth: 1,
    borderColor: COLORS.success,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
  },
  stockBadgeEmpty: { backgroundColor: COLORS.dangerSoft, borderColor: COLORS.danger },
  stockBadgeText: { color: COLORS.success, fontSize: 12, fontWeight: '800' },
  sectionCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    marginBottom: 12,
  },
  sectionTitle: { color: COLORS.primary, fontSize: 13, fontWeight: '800', marginBottom: 6 },
  sectionBody: { color: COLORS.text, fontSize: 14, lineHeight: 20 },
  actionsStack: { marginTop: 8, gap: 10 },
  primaryCta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.primary,
    paddingVertical: 14,
    borderRadius: 12,
  },
  primaryCtaDisabled: { backgroundColor: COLORS.surfaceAlt, borderWidth: 1, borderColor: COLORS.border },
  primaryCtaText: { color: COLORS.onPrimary, fontSize: 16, fontWeight: '900' },
  adminRow: { flexDirection: 'row', gap: 10 },
  editBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.primary,
    paddingVertical: 12,
    borderRadius: 12,
  },
  editBtnText: { color: COLORS.primary, fontWeight: '700', fontSize: 14 },
  deleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.danger,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
  },
  deleteBtnText: { color: COLORS.danger, fontWeight: '700', fontSize: 14 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.bg },
  emptyText: { color: COLORS.textMuted, marginBottom: 12 },
  backBtn: { backgroundColor: COLORS.primary, paddingHorizontal: 16, paddingVertical: 10, borderRadius: 8 },
  backBtnText: { color: COLORS.onPrimary, fontWeight: '800' },
});
