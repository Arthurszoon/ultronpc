import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';

const API_URL_STORAGE_KEY = '@ultronpc_api_url';
// Usa automaticamente o IP do PC que está rodando o Expo (mesmo PC do Flask).
function detectDefaultApiUrl() {
  const hostUri = Constants?.expoConfig?.hostUri || Constants?.manifest2?.extra?.expoGo?.debuggerHost || '';
  const host = hostUri.split(':')[0];
  return host ? `http://${host}:5000` : 'http://192.168.1.253:5000';
}
export const DEFAULT_API_URL = detectDefaultApiUrl();

export function normalizeBaseUrl(url) {
  if (!url) return DEFAULT_API_URL;
  return url.trim().replace(/\/+$/, '');
}

export async function getSavedApiUrl() {
  try {
    const saved = await AsyncStorage.getItem(API_URL_STORAGE_KEY);
    return saved ? normalizeBaseUrl(saved) : DEFAULT_API_URL;
  } catch {
    return DEFAULT_API_URL;
  }
}

export async function saveApiUrl(url) {
  const clean = normalizeBaseUrl(url);
  await AsyncStorage.setItem(API_URL_STORAGE_KEY, clean);
  return clean;
}

export function resolveImageUrl(imageUrl, baseUrl) {
  if (!imageUrl) return null;
  if (imageUrl.startsWith('data:image') || imageUrl.startsWith('http://') || imageUrl.startsWith('https://')) {
    return imageUrl;
  }
  if (imageUrl.startsWith('/')) {
    return `${normalizeBaseUrl(baseUrl)}${imageUrl}`;
  }
  return imageUrl;
}

async function apiFetch(baseUrl, path, options = {}) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), options.timeout || 9000);
  const url = `${normalizeBaseUrl(baseUrl)}${path}`;

  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        'ngrok-skip-browser-warning': 'true',
        ...(options.headers || {}),
      },
    });

    const text = await response.text();
    let json = {};
    try {
      json = text ? JSON.parse(text) : {};
    } catch {
      throw new Error(`Resposta inválida do servidor (${response.status}). Verifique a URL do backend.`);
    }

    if (!response.ok) {
      throw new Error(json.error || `Erro HTTP ${response.status}`);
    }
    return json;
  } catch (err) {
    if (err.name === 'AbortError') {
      throw new Error('Tempo esgotado ao conectar no backend. Confira IP/túnel e se o Flask está rodando.');
    }
    throw err;
  } finally {
    clearTimeout(timeoutId);
  }
}

export async function checkBackendHealth(baseUrl) {
  return apiFetch(baseUrl, '/api/health', { timeout: 5000 });
}

export async function fetchProducts(baseUrl, filters = {}) {
  const params = new URLSearchParams();
  if (filters.category && filters.category !== 'Todos') params.append('category', filters.category);
  if (filters.search && filters.search.trim()) params.append('search', filters.search.trim());
  if (filters.inStockOnly) params.append('in_stock', 'true');
  if (filters.featuredOnly) params.append('featured', 'true');
  if (filters.maxPrice && Number(filters.maxPrice) > 0) params.append('max_price', String(filters.maxPrice));
  if (filters.sort) params.append('sort', filters.sort);

  const qs = params.toString();
  return apiFetch(baseUrl, `/api/products${qs ? `?${qs}` : ''}`);
}

export async function createProduct(baseUrl, payload) {
  return apiFetch(baseUrl, '/api/products', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function updateProduct(baseUrl, id, payload) {
  return apiFetch(baseUrl, `/api/products/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export async function deleteProduct(baseUrl, id) {
  return apiFetch(baseUrl, `/api/products/${id}`, {
    method: 'DELETE',
  });
}

export async function fetchOrders(baseUrl, filters = {}) {
  const params = new URLSearchParams();
  if (filters.status && filters.status !== 'Todos') params.append('status', filters.status);
  if (filters.search && filters.search.trim()) params.append('search', filters.search.trim());
  const qs = params.toString();
  return apiFetch(baseUrl, `/api/orders${qs ? `?${qs}` : ''}`);
}

export async function createOrder(baseUrl, payload) {
  return apiFetch(baseUrl, '/api/orders', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function updateOrderStatus(baseUrl, id, status) {
  return apiFetch(baseUrl, `/api/orders/${id}`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });
}

export async function fetchUsdBrlRate(baseUrl) {
  try {
    const resp = await fetch('https://economia.awesomeapi.com.br/json/last/USD-BRL');
    if (resp.ok) {
      const data = await resp.json();
      const bid = parseFloat(data?.USDBRL?.bid);
      if (bid > 0) {
        return { usd_brl: Number(bid.toFixed(2)), source: 'AwesomeAPI' };
      }
    }
  } catch {
  }

  try {
    const backendData = await apiFetch(baseUrl, '/api/external/exchange-rate', { timeout: 5000 });
    if (backendData?.usd_brl) {
      return { usd_brl: Number(backendData.usd_brl.toFixed(2)), source: backendData.source || 'Servidor' };
    }
  } catch {
  }

  try {
    const resp = await fetch('https://api.frankfurter.app/latest?from=USD&to=BRL');
    if (resp.ok) {
      const data = await resp.json();
      const rate = parseFloat(data?.rates?.BRL);
      if (rate > 0) {
        return { usd_brl: Number(rate.toFixed(2)), source: 'Frankfurter' };
      }
    }
  } catch {
  }

  return { usd_brl: 5.85, source: 'Offline' };
}

export async function fetchAddressByCep(cep, baseUrl) {
  const digits = String(cep || '').replace(/\D/g, '');
  if (digits.length !== 8) {
    throw new Error('Digite um CEP válido com 8 dígitos.');
  }

  try {
    const resp = await fetch(`https://viacep.com.br/ws/${digits}/json/`);
    if (resp.ok) {
      const data = await resp.json();
      if (data.erro) {
        throw new Error('CEP não encontrado no ViaCEP.');
      }
      return {
        cep: data.cep || digits,
        logradouro: data.logradouro || '',
        bairro: data.bairro || '',
        localidade: data.localidade || '',
        uf: data.uf || '',
        source: 'ViaCEP',
      };
    }
  } catch (err) {
    if (err.message && err.message.includes('não encontrado')) {
      throw err;
    }
  }

  return apiFetch(baseUrl, `/api/external/cep/${digits}`);
}
