import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { CATEGORIES, COLORS } from '../theme';
import { resolveImageUrl } from '../services/api';
import { pickProductImage, triggerHaptic } from '../services/device';

const PRODUCT_CATEGORIES = CATEGORIES.filter((c) => c !== 'Todos');

export default function ManageProductScreen({
  editingProduct,
  apiUrl,
  onSave,
  onCancelEdit,
}) {
  const isEditing = Boolean(editingProduct && editingProduct.id);

  const [name, setName] = useState('');
  const [brand, setBrand] = useState('');
  const [category, setCategory] = useState('GPUs');
  const [priceBrl, setPriceBrl] = useState('');
  const [stock, setStock] = useState('5');
  const [specs, setSpecs] = useState('');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [featured, setFeatured] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (editingProduct) {
      setName(editingProduct.name || '');
      setBrand(editingProduct.brand || '');
      setCategory(editingProduct.category || 'GPUs');
      setPriceBrl(editingProduct.price_brl != null ? String(editingProduct.price_brl) : '');
      setStock(editingProduct.stock != null ? String(editingProduct.stock) : '0');
      setSpecs(editingProduct.specs || '');
      setDescription(editingProduct.description || '');
      setImageUrl(editingProduct.image_url || '');
      setFeatured(Boolean(editingProduct.featured));
    } else {
      resetForm();
    }
  }, [editingProduct]);

  const resetForm = () => {
    setName('');
    setBrand('');
    setCategory('GPUs');
    setPriceBrl('');
    setStock('5');
    setSpecs('');
    setDescription('');
    setImageUrl('');
    setFeatured(false);
  };

  const handleCaptureImage = async (mode) => {
    try {
      const uriOrData = await pickProductImage(mode);
      if (uriOrData) {
        setImageUrl(uriOrData);
        await triggerHaptic('success');
      }
    } catch (err) {
      Alert.alert('Câmera / Galeria', err.message || 'Não foi possível capturar a imagem.');
    }
  };

  const handleSubmit = async () => {
    const parsedPrice = parseFloat(String(priceBrl).replace(',', '.'));
    const parsedStock = parseInt(String(stock), 10);

    if (!name.trim() || !brand.trim() || !specs.trim()) {
      Alert.alert('Campos obrigatórios', 'Preencha Nome, Marca e Especificações.');
      return;
    }
    if (Number.isNaN(parsedPrice) || parsedPrice <= 0) {
      Alert.alert('Preço inválido', 'Informe um preço em R$ maior que zero.');
      return;
    }
    if (Number.isNaN(parsedStock) || parsedStock < 0) {
      Alert.alert('Estoque inválido', 'Informe uma quantidade de estoque válida (0 ou mais).');
      return;
    }

    setSaving(true);
    try {
      await onSave(
        {
          name: name.trim(),
          brand: brand.trim(),
          category,
          price_brl: parsedPrice,
          stock: parsedStock,
          specs: specs.trim(),
          description: description.trim(),
          image_url: imageUrl.trim(),
          featured,
        },
        editingProduct?.id || null
      );
      if (!isEditing) {
        resetForm();
      }
    } finally {
      setSaving(false);
    }
  };

  const previewUri = resolveImageUrl(imageUrl, apiUrl);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.headerRow}>
        <View>
          <Text style={styles.title}>
            {isEditing ? 'Editar Equipamento' : 'Cadastrar Equipamento'}
          </Text>
          <Text style={styles.subtitle}>
            {isEditing
              ? `Atualizando registro #${editingProduct.id} no SQLite`
              : 'Novo produto salvo na API Flask + SQLite'}
          </Text>
        </View>
        {isEditing ? (
          <TouchableOpacity style={styles.cancelChip} onPress={onCancelEdit}>
            <Text style={styles.cancelChipText}>Cancelar</Text>
          </TouchableOpacity>
        ) : null}
      </View>

      {/* Camera & Gallery Native Integration */}
      <View style={styles.photoCard}>
        <Text style={styles.sectionLabel}>Foto do Equipamento (Câmera Nativa / Galeria)</Text>
        {previewUri ? (
          <View style={styles.previewWrapper}>
            <Image source={{ uri: previewUri }} style={styles.previewImg} resizeMode="cover" />
            <TouchableOpacity style={styles.clearPhotoBtn} onPress={() => setImageUrl('')}>
              <Ionicons name="close-circle" size={24} color={COLORS.danger} />
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.photoPlaceholder}>
            <Ionicons name="camera-outline" size={34} color={COLORS.textDim} />
            <Text style={styles.photoPlaceholderText}>Nenhuma imagem selecionada</Text>
          </View>
        )}

        <View style={styles.photoBtnsRow}>
          <TouchableOpacity
            style={styles.cameraBtn}
            onPress={() => handleCaptureImage('camera')}
          >
            <Ionicons name="camera" size={18} color={COLORS.bg} />
            <Text style={styles.cameraBtnText}>Tirar Foto</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.galleryBtn}
            onPress={() => handleCaptureImage('gallery')}
          >
            <Ionicons name="images-outline" size={18} color={COLORS.primary} />
            <Text style={styles.galleryBtnText}>Galeria</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Form Fields */}
      <Text style={styles.label}>Nome do Equipamento *</Text>
      <TextInput
        style={styles.input}
        placeholder="Ex: RTX 4070 Super ASUS Dual"
        placeholderTextColor={COLORS.textDim}
        value={name}
        onChangeText={setName}
      />

      <Text style={styles.label}>Marca *</Text>
      <TextInput
        style={styles.input}
        placeholder="Ex: ASUS, AMD, Logitech, UltronPC"
        placeholderTextColor={COLORS.textDim}
        value={brand}
        onChangeText={setBrand}
      />

      <Text style={styles.label}>Categoria *</Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.catRow}
      >
        {PRODUCT_CATEGORIES.map((cat) => {
          const active = category === cat;
          return (
            <TouchableOpacity
              key={cat}
              style={[styles.catChip, active && styles.catChipActive]}
              onPress={() => setCategory(cat)}
            >
              <Text style={[styles.catChipText, active && styles.catChipTextActive]}>{cat}</Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <View style={styles.twoCols}>
        <View style={{ flex: 1 }}>
          <Text style={styles.label}>Preço (R$) *</Text>
          <TextInput
            style={styles.input}
            placeholder="4599.90"
            placeholderTextColor={COLORS.textDim}
            keyboardType="decimal-pad"
            value={priceBrl}
            onChangeText={setPriceBrl}
          />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.label}>Estoque *</Text>
          <TextInput
            style={styles.input}
            placeholder="10"
            placeholderTextColor={COLORS.textDim}
            keyboardType="number-pad"
            value={stock}
            onChangeText={setStock}
          />
        </View>
      </View>

      <Text style={styles.label}>Especificações Técnicas *</Text>
      <TextInput
        style={[styles.input, styles.multiline]}
        placeholder="Ex: 12GB GDDR6X | Boost 2550MHz | DLSS 3.5 | PCIe 4.0"
        placeholderTextColor={COLORS.textDim}
        multiline
        value={specs}
        onChangeText={setSpecs}
      />

      <Text style={styles.label}>Descrição</Text>
      <TextInput
        style={[styles.input, styles.multiline]}
        placeholder="Detalhes sobre desempenho, garantia ou refrigeração..."
        placeholderTextColor={COLORS.textDim}
        multiline
        value={description}
        onChangeText={setDescription}
      />

      <View style={styles.switchRow}>
        <View>
          <Text style={styles.switchTitle}>Produto em Destaque</Text>
          <Text style={styles.switchSub}>Aparece no topo do catálogo da loja</Text>
        </View>
        <Switch
          value={featured}
          onValueChange={setFeatured}
          trackColor={{ false: COLORS.border, true: COLORS.primary }}
          thumbColor={COLORS.text}
        />
      </View>

      <TouchableOpacity
        style={[styles.submitBtn, saving && { opacity: 0.7 }]}
        disabled={saving}
        onPress={handleSubmit}
      >
        {saving ? (
          <ActivityIndicator color={COLORS.bg} />
        ) : (
          <>
            <Ionicons name={isEditing ? 'save-outline' : 'add-circle'} size={20} color={COLORS.bg} />
            <Text style={styles.submitBtnText}>
              {isEditing ? 'Atualizar Equipamento' : 'Cadastrar Equipamento'}
            </Text>
          </>
        )}
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  content: { padding: 16, paddingBottom: 40 },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  title: { color: COLORS.text, fontSize: 22, fontWeight: '900' },
  subtitle: { color: COLORS.textMuted, fontSize: 12, marginTop: 2 },
  cancelChip: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.danger,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
  },
  cancelChipText: { color: COLORS.danger, fontWeight: '700', fontSize: 12 },
  photoCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 12,
    marginBottom: 16,
  },
  sectionLabel: { color: COLORS.primary, fontSize: 12, fontWeight: '800', marginBottom: 10 },
  previewWrapper: { position: 'relative', height: 150, borderRadius: 10, overflow: 'hidden', marginBottom: 10 },
  previewImg: { width: '100%', height: '100%' },
  clearPhotoBtn: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: 'rgba(7,11,20,0.8)',
    borderRadius: 14,
  },
  photoPlaceholder: {
    height: 110,
    borderRadius: 10,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: COLORS.border,
    backgroundColor: COLORS.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginBottom: 10,
  },
  photoPlaceholderText: { color: COLORS.textDim, fontSize: 12 },
  photoBtnsRow: { flexDirection: 'row', gap: 10 },
  cameraBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: COLORS.primary,
    paddingVertical: 10,
    borderRadius: 10,
  },
  cameraBtnText: { color: COLORS.bg, fontWeight: '800', fontSize: 13 },
  galleryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.primary,
    paddingVertical: 10,
    borderRadius: 10,
  },
  galleryBtnText: { color: COLORS.primary, fontWeight: '800', fontSize: 13 },
  label: { color: COLORS.textMuted, fontSize: 12, fontWeight: '700', marginBottom: 6 },
  input: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    color: COLORS.text,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    marginBottom: 12,
  },
  multiline: { minHeight: 74, textAlignVertical: 'top' },
  catRow: { gap: 8, marginBottom: 14 },
  catChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  catChipActive: { backgroundColor: COLORS.secondary, borderColor: COLORS.secondary },
  catChipText: { color: COLORS.textMuted, fontSize: 13, fontWeight: '600' },
  catChipTextActive: { color: COLORS.text, fontWeight: '800' },
  twoCols: { flexDirection: 'row', gap: 10 },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    padding: 12,
    marginBottom: 18,
  },
  switchTitle: { color: COLORS.text, fontSize: 14, fontWeight: '700' },
  switchSub: { color: COLORS.textMuted, fontSize: 11, marginTop: 2 },
  submitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.primary,
    paddingVertical: 14,
    borderRadius: 12,
  },
  submitBtnText: { color: COLORS.bg, fontSize: 16, fontWeight: '900' },
});
