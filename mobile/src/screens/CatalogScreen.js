import React, { useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { CATEGORIES, COLORS, formatBRL, formatUSD } from '../theme';
import { resolveImageUrl } from '../services/api';

const SORT_OPTIONS = [
  { key: 'newest', label: 'Destaques' },
  { key: 'price_asc', label: 'Menor Preço' },
  { key: 'price_desc', label: 'Maior Preço' },
  { key: 'name', label: 'A-Z' },
];

const MAX_PRICE_OPTIONS = [
  { label: 'Qualquer preço', value: '' },
  { label: 'Até R$ 1.500', value: '1500' },
  { label: 'Até R$ 5.000', value: '5000' },
  { label: 'Até R$ 9.000', value: '9000' },
];

function ProductThumb({ uri, category }) {
  const [failed, setFailed] = useState(false);

  if (!uri || failed) {
    return (
      <View style={styles.thumbFallback}>
        <MaterialCommunityIcons
          name={
            category === 'GPUs'
              ? 'expansion-card'
              : category === 'CPUs'
              ? 'cpu-64-bit'
              : category === 'Monitores'
              ? 'monitor'
              : category === 'PCs Gamer'
              ? 'desktop-tower'
              : 'keyboard-variant'
          }
          size={42}
          color={COLORS.primary}
        />
        <Text style={styles.thumbFallbackText}>{category || 'HARDWARE'}</Text>
      </View>
    );
  }

  return (
    <Image
      source={{ uri }}
      style={styles.cardImage}
      resizeMode="contain"
      onError={() => setFailed(true)}
    />
  );
}

export default function CatalogScreen({
  products,
  loading,
  errorMsg,
  backendOnline,
  apiUrl,
  usdRateInfo,
  filters,
  onChangeFilters,
  onRefresh,
  onRefreshRate,
  favorites,
  onToggleFavorite,
  onAddToCart,
  onSelectProduct,
  onOpenConfig,
}) {
  const [showAdvanced, setShowAdvanced] = useState(false);

  const renderHeader = () => (
    <View style={styles.headerBlock}>
      {/* Top Bar */}
      <View style={styles.topRow}>
        <View style={styles.brandRow}>
          <View style={styles.logoBadge}>
            <MaterialCommunityIcons name="robot-angry-outline" size={24} color={COLORS.onPrimary} />
          </View>
          <View>
            <Text style={styles.brandTitle}>
              ULTRON<Text style={{ color: COLORS.primary }}>PC</Text>
            </Text>
            <Text style={styles.brandSubtitle}>HARDWARE &amp; SETUP GAMER</Text>
          </View>
        </View>

        <TouchableOpacity style={styles.connPill} onPress={onOpenConfig}>
          <View
            style={[
              styles.connDot,
              { backgroundColor: backendOnline ? COLORS.success : COLORS.danger },
            ]}
          />
          <Text style={styles.connText}>{backendOnline ? 'API Online' : 'Config API'}</Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity style={styles.quoteBanner} onPress={onRefreshRate} activeOpacity={0.8}>
        <View style={styles.quoteLeft}>
          <Ionicons name="globe-outline" size={16} color={COLORS.primary} />
          <Text style={styles.quoteText}>
            Dólar hoje (USD/BRL):{' '}
            <Text style={styles.quoteHighlight}>R$ {usdRateInfo.usd_brl.toFixed(2)}</Text>
          </Text>
        </View>
        <Text style={styles.quoteSource}>{usdRateInfo.source}</Text>
      </TouchableOpacity>

      {/* Search Bar */}
      <View style={styles.searchRow}>
        <View style={styles.searchBox}>
          <Ionicons name="search" size={18} color={COLORS.textMuted} />
          <TextInput
            style={styles.searchInput}
            placeholder="Buscar RTX, Ryzen, monitor, mouse..."
            placeholderTextColor={COLORS.textDim}
            value={filters.search}
            onChangeText={(text) => onChangeFilters({ ...filters, search: text })}
            returnKeyType="search"
          />
          {filters.search ? (
            <TouchableOpacity onPress={() => onChangeFilters({ ...filters, search: '' })}>
              <Ionicons name="close-circle" size={18} color={COLORS.textMuted} />
            </TouchableOpacity>
          ) : null}
        </View>

        <TouchableOpacity
          style={[styles.filterToggleBtn, showAdvanced && styles.filterToggleBtnActive]}
          onPress={() => setShowAdvanced((prev) => !prev)}
        >
          <Ionicons
            name="options-outline"
            size={20}
            color={showAdvanced ? COLORS.onPrimary : COLORS.primary}
          />
        </TouchableOpacity>
      </View>

      {/* Category Chips */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chipsScroll}
      >
        {CATEGORIES.map((cat) => {
          const active = filters.category === cat;
          return (
            <TouchableOpacity
              key={cat}
              style={[styles.chip, active && styles.chipActive]}
              onPress={() => onChangeFilters({ ...filters, category: cat })}
            >
              <Text style={[styles.chipText, active && styles.chipTextActive]}>{cat}</Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Advanced Filters Drawer */}
      {showAdvanced ? (
        <View style={styles.advancedBox}>
          <View style={styles.advRow}>
            <TouchableOpacity
              style={[styles.advToggle, filters.inStockOnly && styles.advToggleActive]}
              onPress={() => onChangeFilters({ ...filters, inStockOnly: !filters.inStockOnly })}
            >
              <Ionicons
                name={filters.inStockOnly ? 'checkbox' : 'square-outline'}
                size={18}
                color={filters.inStockOnly ? COLORS.primary : COLORS.textMuted}
              />
              <Text style={styles.advText}>Somente em estoque</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.advToggle, filters.featuredOnly && styles.advToggleActive]}
              onPress={() => onChangeFilters({ ...filters, featuredOnly: !filters.featuredOnly })}
            >
              <Ionicons
                name={filters.featuredOnly ? 'star' : 'star-outline'}
                size={18}
                color={filters.featuredOnly ? COLORS.warning : COLORS.textMuted}
              />
              <Text style={styles.advText}>Destaques</Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.advLabel}>Ordenação</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.advScroll}>
            {SORT_OPTIONS.map((opt) => {
              const active = filters.sort === opt.key;
              return (
                <TouchableOpacity
                  key={opt.key}
                  style={[styles.miniChip, active && styles.miniChipActive]}
                  onPress={() => onChangeFilters({ ...filters, sort: opt.key })}
                >
                  <Text style={[styles.miniChipText, active && styles.miniChipTextActive]}>
                    {opt.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          <Text style={styles.advLabel}>Faixa de Preço</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.advScroll}>
            {MAX_PRICE_OPTIONS.map((opt) => {
              const active = String(filters.maxPrice || '') === opt.value;
              return (
                <TouchableOpacity
                  key={opt.label}
                  style={[styles.miniChip, active && styles.miniChipActive]}
                  onPress={() => onChangeFilters({ ...filters, maxPrice: opt.value })}
                >
                  <Text style={[styles.miniChipText, active && styles.miniChipTextActive]}>
                    {opt.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      ) : null}

      {errorMsg ? (
        <TouchableOpacity style={styles.errorBanner} onPress={onOpenConfig}>
          <Ionicons name="warning-outline" size={18} color={COLORS.warning} />
          <View style={{ flex: 1 }}>
            <Text style={styles.errorTitle}>Sem conexão com o backend ({apiUrl})</Text>
            <Text style={styles.errorSub}>{errorMsg} Toque para configurar o IP/túnel.</Text>
          </View>
        </TouchableOpacity>
      ) : null}

      <View style={styles.resultsBar}>
        <Text style={styles.resultsText}>
          {products.length} {products.length === 1 ? 'equipamento encontrado' : 'equipamentos encontrados'}
        </Text>
      </View>
    </View>
  );

  const renderProduct = ({ item }) => {
    const isFav = favorites.includes(item.id);
    const outOfStock = item.stock <= 0;
    const imgUri = resolveImageUrl(item.image_url, apiUrl);

    return (
      <TouchableOpacity
        style={styles.card}
        activeOpacity={0.85}
        onPress={() => onSelectProduct(item)}
      >
        <View style={styles.imageWrapper}>
          <ProductThumb uri={imgUri} category={item.category} />
          <View style={styles.cardTopBadges}>
            <View style={styles.catBadge}>
              <Text style={styles.catBadgeText}>{item.category}</Text>
            </View>
            <TouchableOpacity
              style={styles.favBtn}
              onPress={() => onToggleFavorite(item.id)}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Ionicons
                name={isFav ? 'heart' : 'heart-outline'}
                size={20}
                color={isFav ? COLORS.danger : COLORS.textMuted}
              />
            </TouchableOpacity>
          </View>
          {item.featured ? (
            <View style={styles.featuredBadge}>
              <Ionicons name="flash" size={12} color={COLORS.onPrimary} />
              <Text style={styles.featuredText}>DESTAQUE</Text>
            </View>
          ) : null}
        </View>

        <View style={styles.cardBody}>
          <Text style={styles.brandTag}>{item.brand.toUpperCase()}</Text>
          <Text style={styles.productName} numberOfLines={2}>
            {item.name}
          </Text>
          <Text style={styles.productSpecs} numberOfLines={2}>
            {item.specs}
          </Text>

          <View style={styles.cardFooter}>
            <View>
              <Text style={styles.priceBrl}>{formatBRL(item.price_brl)}</Text>
              <Text style={styles.priceUsd}>
                ≈ {formatUSD(item.price_brl, usdRateInfo.usd_brl)}
              </Text>
              <Text style={[styles.stockText, outOfStock && { color: COLORS.danger }]}>
                {outOfStock ? 'Esgotado' : `${item.stock} em estoque`}
              </Text>
            </View>

            <TouchableOpacity
              style={[styles.addBtn, outOfStock && styles.addBtnDisabled]}
              disabled={outOfStock}
              onPress={() => onAddToCart(item)}
            >
              <Ionicons
                name={outOfStock ? 'close-circle-outline' : 'cart-outline'}
                size={18}
                color={outOfStock ? COLORS.textDim : COLORS.onPrimary}
              />
              <Text style={[styles.addBtnText, outOfStock && { color: COLORS.textDim }]}>
                {outOfStock ? 'Indisponível' : 'Adicionar'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <FlatList
        data={products}
        keyExtractor={(item) => String(item.id)}
        ListHeaderComponent={renderHeader()}
        keyboardShouldPersistTaps="handled"
        renderItem={renderProduct}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl
            refreshing={loading}
            onRefresh={onRefresh}
            tintColor={COLORS.primary}
            colors={[COLORS.primary]}
          />
        }
        ListEmptyComponent={
          loading ? (
            <View style={styles.emptyBox}>
              <ActivityIndicator size="large" color={COLORS.primary} />
              <Text style={styles.emptyText}>Carregando equipamentos UltronPC...</Text>
            </View>
          ) : (
            <View style={styles.emptyBox}>
              <MaterialCommunityIcons name="cpu-64-bit" size={48} color={COLORS.textDim} />
              <Text style={styles.emptyText}>Nenhum equipamento encontrado com esses filtros.</Text>
            </View>
          )
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  listContent: { padding: 16, paddingBottom: 32 },
  headerBlock: { marginBottom: 8 },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 10, flexShrink: 1, marginRight: 10 },
  logoBadge: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandTitle: {
    fontSize: 20,
    fontWeight: '900',
    color: COLORS.text,
    letterSpacing: 1.2,
  },
  brandSubtitle: {
    fontSize: 10,
    color: COLORS.textMuted,
    letterSpacing: 1.5,
    fontWeight: '700',
  },
  connPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
  },
  connDot: { width: 8, height: 8, borderRadius: 4 },
  connText: { color: COLORS.text, fontSize: 12, fontWeight: '600' },
  quoteBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginBottom: 12,
  },
  quoteLeft: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  quoteText: { color: COLORS.textMuted, fontSize: 12 },
  quoteHighlight: { color: COLORS.primary, fontWeight: '800' },
  quoteSource: { color: COLORS.textDim, fontSize: 11, fontWeight: '600' },
  searchRow: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  searchBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 44,
  },
  searchInput: { flex: 1, color: COLORS.text, fontSize: 14 },
  filterToggleBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterToggleBtnActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  chipsScroll: { gap: 8, paddingBottom: 8 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  chipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  chipText: { color: COLORS.textMuted, fontSize: 13, fontWeight: '600' },
  chipTextActive: { color: COLORS.onPrimary, fontWeight: '800' },
  advancedBox: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 12,
    marginTop: 6,
    marginBottom: 10,
  },
  advRow: { flexDirection: 'row', gap: 12, marginBottom: 10 },
  advToggle: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.surfaceAlt,
    padding: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  advToggleActive: { borderColor: COLORS.primary },
  advText: { color: COLORS.text, fontSize: 12, fontWeight: '600' },
  advLabel: { color: COLORS.textMuted, fontSize: 11, fontWeight: '700', marginBottom: 6, marginTop: 4 },
  advScroll: { marginBottom: 6 },
  miniChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginRight: 8,
  },
  miniChipActive: { backgroundColor: COLORS.secondary, borderColor: COLORS.secondary },
  miniChipText: { color: COLORS.textMuted, fontSize: 12 },
  miniChipTextActive: { color: COLORS.onPrimary, fontWeight: '700' },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.warningSoft,
    borderWidth: 1,
    borderColor: COLORS.warning,
    borderRadius: 12,
    padding: 12,
    marginVertical: 8,
  },
  errorTitle: { color: COLORS.warning, fontWeight: '700', fontSize: 13 },
  errorSub: { color: COLORS.textMuted, fontSize: 12, marginTop: 2 },
  resultsBar: { marginTop: 6, marginBottom: 6 },
  resultsText: { color: COLORS.textDim, fontSize: 12, fontWeight: '600' },
  card: {
    backgroundColor: COLORS.surface,
    shadowColor: '#0F172A',
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 14,
    overflow: 'hidden',
  },
  imageWrapper: { position: 'relative', width: '100%', aspectRatio: 16 / 9, backgroundColor: COLORS.surfaceAlt },
  cardImage: { width: '100%', height: '100%' },
  thumbFallback: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: COLORS.surfaceAlt,
  },
  thumbFallbackText: { color: COLORS.textMuted, fontSize: 12, fontWeight: '700', letterSpacing: 1 },
  cardTopBadges: {
    position: 'absolute',
    top: 10,
    left: 10,
    right: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  catBadge: {
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderWidth: 1,
    borderColor: COLORS.primary,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  catBadgeText: { color: COLORS.primaryDark, fontSize: 11, fontWeight: '700' },
  favBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  featuredBadge: {
    position: 'absolute',
    bottom: 10,
    left: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.warning,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  featuredText: { color: COLORS.onPrimary, fontSize: 10, fontWeight: '900' },
  cardBody: { padding: 14 },
  brandTag: { color: COLORS.secondary, fontSize: 11, fontWeight: '800', letterSpacing: 1 },
  productName: { color: COLORS.text, fontSize: 17, fontWeight: '800', marginTop: 3 },
  productSpecs: { color: COLORS.textMuted, fontSize: 12, marginTop: 4, lineHeight: 17 },
  cardFooter: {
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
  },
  priceBrl: { color: COLORS.primaryDark, fontSize: 20, fontWeight: '900' },
  priceUsd: { color: COLORS.textMuted, fontSize: 12, marginTop: 1 },
  stockText: { color: COLORS.success, fontSize: 11, fontWeight: '700', marginTop: 3 },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
  },
  addBtnDisabled: { backgroundColor: COLORS.surfaceAlt, borderWidth: 1, borderColor: COLORS.border },
  addBtnText: { color: COLORS.onPrimary, fontWeight: '800', fontSize: 13 },
  emptyBox: { paddingVertical: 50, alignItems: 'center', gap: 12 },
  emptyText: { color: COLORS.textMuted, fontSize: 14, textAlign: 'center' },
});
