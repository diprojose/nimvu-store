import axios from "axios";

// En desarrollo se usa 127.0.0.1 (IPv4) y no 'localhost': en Windows 'localhost'
// resuelve primero a IPv6 (::1), y si otro proceso ocupa ese lado del puerto
// 3001 —Docker Desktop lo hace— las peticiones se van a ese proceso y vuelven
// 404 aunque el backend esté corriendo. El admin ya tenía esta misma corrección.
const API_URL = process.env.NEXT_PUBLIC_API_URL || (process.env.NODE_ENV === "production" ? "https://nimvu-be-nest.onrender.com" : "http://127.0.0.1:3001");

export const api = axios.create({
  baseURL: API_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

// Helper de `fetch` nativo de Next.js para activar la caché y Revalidación (ISR)
const fetchWrapper = async <T>(endpoint: string, options?: RequestInit): Promise<T> => {
  const url = `${API_URL}${endpoint}`;
  const res = await fetch(url, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options?.headers,
    },
  });
  if (!res.ok) {
    throw new Error(`Failed to fetch ${url}: ${res.statusText}`);
  }
  return res.json();
};

api.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const storage = localStorage.getItem('nimvu-auth-storage');
    if (storage) {
      const { state } = JSON.parse(storage);
      if (state?.token) {
        config.headers.Authorization = `Bearer ${state.token}`;
      }
    }
  }
  return config;
});

export interface BackendCategory {
  id: string;
  name: string;
  slug: string;
  description?: string;
  image?: string;
  order?: number;
  universeId?: string;
  universe?: BackendUniverse;
  _count?: { products: number };
  createdAt: string;
  updatedAt: string;
}

export interface BackendUniverse {
  id: string;
  name: string;
  slug: string;
  description?: string;
  icon?: string;
  primaryColor?: string;
  secondaryColor?: string;
  accentColor?: string;
  order: number;
  isActive: boolean;
  comingSoon: boolean;
  categories?: BackendCategory[];
  createdAt: string;
  updatedAt: string;
}

export interface BackendBanner {
  id: string;
  universeId?: string | null;
  universe?: BackendUniverse | null;
  image: string;
  mobileImage?: string | null;
  badge?: string | null;
  title: string;
  subtitle?: string | null;
  ctaText?: string | null;
  ctaHref?: string | null;
  textColor?: string | null;
  badgeColor?: string | null;
  titleColor?: string | null;
  subtitleColor?: string | null;
  accentLineColor?: string | null;
  ctaBgColor?: string | null;
  ctaTextColor?: string | null;
  order: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export type CustomKind = "TOTE" | "PET_BOWL";

/** Color de la paleta de filamentos que el cliente puede elegir. */
export interface FilamentColor {
  id: string;
  name: string;
  hex: string;
}

/** Color elegido para una pieza, tal como viaja en el carrito y el pedido. */
export interface CustomColorChoice {
  part: string;
  colorId: string;
  name: string;
  hex: string;
}

/**
 * Un producto se compra desde su ficha (no con compra rápida) si el cliente
 * escribe algo o elige colores.
 */
export const needsCustomizer = (p: { isCustomizable?: boolean; colorParts?: string[] }) =>
  !!p.isCustomizable || (p.colorParts?.length ?? 0) > 0;

export interface BackendProduct {
  id: string;
  name: string;
  description: string | null;
  slug: string;
  price: number;
  discountPrice?: number;
  stock: number;
  images: string[];
  createdAt: string;
  updatedAt: string;
  width?: number;
  length?: number;
  height?: number;
  longDescription?: string;
  categoryId?: string;
  category?: BackendCategory;
  universeId?: string;
  universe?: BackendUniverse;
  discountEndDate?: string | null;
  variants?: BackendVariant[];
  isB2BOnly?: boolean;
  isCustomizable?: boolean;
  customKind?: CustomKind;
  colorParts?: string[];
  /** Agregados denormalizados de las reseñas aprobadas. */
  ratingAverage?: number;
  ratingCount?: number;
}

export interface BackendVariant {
  id: string;
  productId: string;
  name: string;
  stock: number;
  price: number | null;
  discountPrice?: number;
  images: string[];
  sku: string;
}

export interface BackendCollection {
  id: string;
  name: string;
  description: string;
  slug: string;
  isActive: boolean;
  image: string;
  products: BackendProduct[];
}

// Frontend interfaces based on what I saw in page.tsx
export interface FrontendProduct {
  id: string;
  title: string;
  description: string;
  slug: string;
  thumbnail: string;
  price: number;
  discountPrice?: number;
  stock: number;
  images: { id: string; url: string }[];
  variants: { id: string; title: string; sku: string; inventory_quantity: number; price?: number; discountPrice?: number; images?: string[] }[];
  category?: { id: string; name: string; slug: string };
  universe?: { id: string; name: string; slug: string };
  dimensions?: { width: number; height: number; length: number };
  longDescription?: string;
  discountEndDate?: string | null;
  isB2BOnly?: boolean;
  /** El cliente escribe su propia frase (tote personalizable): no admite compra rápida. */
  isCustomizable?: boolean;
  /** Qué escribe el cliente si isCustomizable: la frase del tote o el nombre de su mascota. */
  customKind?: CustomKind;
  /** Piezas que el cliente pinta con la paleta de filamentos ([] = sin colores). */
  colorParts?: string[];
  /** Fecha de última modificación en backend; la usa el sitemap como lastModified. */
  updatedAt?: string;
  /** Promedio de estrellas sobre las reseñas aprobadas (0 si no hay ninguna). */
  ratingAverage: number;
  /** Cuántas reseñas aprobadas tiene. Con 0 no se pintan estrellas. */
  ratingCount: number;
  // Add other fields as necessary based on usage
}

// Adapter to transform BackendProduct to FrontendProduct
const adaptProduct = (product: BackendProduct): FrontendProduct => {
  return {
    id: product.id,
    title: product.name,
    description: product.description || "",
    slug: product.slug || "",
    thumbnail: product.images[0] || "",
    price: product.price,
    discountPrice: product.discountPrice,
    stock: product.stock,
    images: product.images.map((url, index) => ({
      id: `${product.id}-img-${index}`,
      url: url,
    })),
    variants: product.variants?.map((v) => ({
      id: v.id,
      title: v.name,
      sku: v.sku, // Allow frontend search by variant sku
      inventory_quantity: v.stock,
      price: v.price || product.price,
      discountPrice: v.discountPrice,
      images: v.images,
    })) || [],
    category: product.category ? {
      id: product.category.id,
      name: product.category.name,
      slug: product.category.slug
    } : undefined,
    universe: product.universe ? {
      id: product.universe.id,
      name: product.universe.name,
      slug: product.universe.slug
    } : undefined,
    dimensions: {
      width: product.width || 0,
      height: product.height || 0,
      length: product.length || 0,
    },
    longDescription: product.longDescription || "",
    discountEndDate: product.discountEndDate || null,
    isB2BOnly: product.isB2BOnly || false,
    isCustomizable: product.isCustomizable || false,
    customKind: product.customKind ?? "TOTE",
    colorParts: product.colorParts ?? [],
    updatedAt: product.updatedAt,
    ratingAverage: product.ratingAverage ?? 0,
    ratingCount: product.ratingCount ?? 0,
  };
};

export const products = {
  list: async (
    opts:
      | { isB2BContext?: boolean; universeSlug?: string; categorySlug?: string }
      | boolean = {},
  ) => {
    // Backwards-compat: previously called as products.list(isB2BContext: boolean)
    const normalized =
      typeof opts === 'boolean' ? { isB2BContext: opts } : opts;
    const params = new URLSearchParams();
    if (normalized.isB2BContext) params.set('isB2B', 'true');
    if (normalized.universeSlug) params.set('universeSlug', normalized.universeSlug);
    if (normalized.categorySlug) params.set('categorySlug', normalized.categorySlug);
    const qs = params.toString() ? `?${params.toString()}` : '';
    const data = await fetchWrapper<BackendProduct[]>(`/products${qs}`, {
      next: { revalidate: 300, tags: ['products'] },
    });
    return data.map(adaptProduct);
  },
  retrieve: async (term: string) => {
    const data = await fetchWrapper<BackendProduct>(`/products/${term}`, {
      next: { revalidate: 300, tags: ['products', `product-${term}`] },
    });
    return { product: adaptProduct(data) };
  },
};

export const orders = {
  create: async (data: any) => {
    const response = await api.post("/orders", data);
    return response.data;
  },
  createGuest: async (data: any) => {
    const response = await api.post("/orders/guest", data);
    return response.data;
  },
  /** Estado del pago tras volver de Wompi. Público: sirve también a invitados. */
  paymentStatus: async (id: string) => {
    const response = await api.get<{ status: "approved" | "pending" | "declined"; total: number }>(
      `/orders/${id}/payment-status`,
    );
    return response.data;
  },
  list: async () => {
    const response = await api.get("/orders");
    return response.data;
  },
  update: async (id: string, data: any) => {
    const response = await api.patch(`/orders/${id}`, data);
    return response.data;
  }
};

export interface CheckoutLeadPayload {
  sessionId: string;
  email: string;
  phone?: string;
  name?: string;
  shippingAddress?: unknown;
  items: { productId: string; variantId?: string; quantity: number }[];
}

export const checkoutLeads = {
  /**
   * Captura de carrito abandonado. Corre en segundo plano mientras el cliente
   * llena el checkout, así que nunca debe interrumpirlo: si falla, se traga el
   * error y ya. Perder un lead es aceptable; romper el checkout no.
   */
  capture: async (data: CheckoutLeadPayload) => {
    try {
      await api.post("/checkout-leads", data);
    } catch {
      // Silencio intencional.
    }
  },
};

export const auth = {
  login: async (email, password) => {
    // Assuming standard NestJS auth pattern or similar
    const response = await api.post("/auth/login", { email, password });
    return response.data; // Should return { access_token, user } or similar
  },
  me: async (token?: string) => {
    const config = token ? { headers: { Authorization: `Bearer ${token}` } } : {};
    const response = await api.get("/auth/profile", config);
    return response.data;
  },
  register: async (data: any) => {
    // Backend expects 'name' string, not first_name/last_name
    const payload = {
      email: data.email,
      password: data.password,
      name: `${data.first_name} ${data.last_name}`.trim(),
    };
    const response = await api.post("/users", payload);
    return response.data;
  },
  updateProfile: async (data: any) => {
    // Placeholder for profile update
    const response = await api.patch("/users/me", data);
    return response.data;
  },
  forgotPassword: async (email: string) => {
    const response = await api.post("/auth/forgot-password", { email });
    return response.data;
  },
  resetPassword: async (token: string, password: string) => {
    const response = await api.post("/auth/reset-password", { token, password });
    return response.data;
  },
};

export const addresses = {
  create: async (data: any) => {
    // Map frontend fields to backend fields
    const payload = {
      street: data.address_1,
      city: data.city,
      state: data.province,
      zip: data.postal_code,
      country: "Colombia",
      phone: data.phone,
      company: data.company,
      first_name: data.first_name,
      last_name: data.last_name
    };
    const response = await api.post("/addresses", payload);
    return response.data;
  },
  update: async (id: string, data: any) => {
    const payload = {
      street: data.address_1,
      city: data.city,
      state: data.province,
      zip: data.postal_code,
      country: "Colombia",
      phone: data.phone,
      company: data.company,
      first_name: data.first_name,
      last_name: data.last_name
    };
    const response = await api.patch(`/addresses/${id}`, payload);
    return response.data;
  },
  delete: async (id: string) => {
    const response = await api.delete(`/addresses/${id}`);
    return response.data;
  }
};

export const categories = {
  list: async (opts: { universeSlug?: string } = {}) => {
    const params = new URLSearchParams();
    if (opts.universeSlug) params.set('universeSlug', opts.universeSlug);
    const qs = params.toString() ? `?${params.toString()}` : '';
    const data = await fetchWrapper<BackendCategory[]>(`/categories${qs}`, {
      next: { revalidate: 300, tags: ['categories'] },
    });
    return data;
  }
};

export const filamentColors = {
  /** Paleta activa; el admin la refresca con la etiqueta "filament-colors". */
  listActive: async () =>
    fetchWrapper<FilamentColor[]>(`/filament-colors?activeOnly=true`, {
      next: { revalidate: 300, tags: ['filament-colors'] },
    }),
};

export const universes = {
  list: async (opts: { activeOnly?: boolean } = {}) => {
    const params = new URLSearchParams();
    if (opts.activeOnly) params.set('activeOnly', 'true');
    const qs = params.toString() ? `?${params.toString()}` : '';
    const data = await fetchWrapper<BackendUniverse[]>(`/universes${qs}`, {
      next: { revalidate: 300, tags: ['universes'] },
    });
    return data;
  },
  retrieve: async (idOrSlug: string) => {
    const data = await fetchWrapper<BackendUniverse>(`/universes/${idOrSlug}`, {
      next: { revalidate: 300, tags: ['universes', `universe-${idOrSlug}`] },
    });
    return data;
  },
};

export const banners = {
  list: async (opts: { universeSlug?: string; universeId?: string; home?: boolean; activeOnly?: boolean } = {}) => {
    const params = new URLSearchParams();
    if (opts.universeSlug) params.set('universeSlug', opts.universeSlug);
    if (opts.universeId) params.set('universeId', opts.universeId);
    if (opts.home) params.set('home', 'true');
    if (opts.activeOnly) params.set('activeOnly', 'true');
    const qs = params.toString() ? `?${params.toString()}` : '';
    const data = await fetchWrapper<BackendBanner[]>(`/banners${qs}`, {
      next: { revalidate: 300, tags: ['banners'] },
    });
    return data;
  },
};

export const shipping = {
  calculate: async (data: { country: string; state?: string; city?: string }) => {
    const response = await api.post<{ id: string; price: number; country: string; state?: string; city?: string }>("/shipping/calculate", data);
    return response.data;
  }
};

export const discounts = {
  validate: async (code: string) => {
    const response = await api.get(`/discounts/validate/${code}`);
    return response.data;
  }
};

export const collections = {
  list: async () => {
    const data = await fetchWrapper<BackendCollection[]>(`/collections`, {
      next: { revalidate: 300, tags: ['collections'] },
    });
    return data;
  },
  retrieve: async (id: string) => {
    const data = await fetchWrapper<BackendCollection>(`/collections/${id}`, {
      next: { revalidate: 300, tags: ['collections'] },
    });
    return {
      ...data,
      products: data.products.map(adaptProduct)
    };
  },
  retrieveBySlug: async (slug: string) => {
    const data = await fetchWrapper<BackendCollection>(`/collections/slug/${slug}`, {
      next: { revalidate: 300, tags: ['collections'] },
    });
    return {
      ...data,
      products: data.products.map(adaptProduct)
    };
  }
};

// ── Resenas de producto ────────────────────────────────────────────────────

export interface BackendReview {
  id: string;
  rating: number;
  comment: string;
  authorName: string;
  /** Respuesta publica de Nimvu, si la hay. */
  adminReply?: string | null;
  createdAt: string;
}

export interface FeaturedReview extends BackendReview {
  product: { name: string; slug: string | null; images: string[] };
}

export interface ReviewEligibility {
  hasPurchased: boolean;
  alreadyReviewed: boolean;
  /** Unico campo que decide si se muestra el formulario. */
  canReview: boolean;
  review: {
    id: string;
    rating: number;
    comment: string;
    status: 'PENDING' | 'APPROVED' | 'REJECTED';
    createdAt: string;
  } | null;
}

export const reviews = {
  /**
   * Resenas publicadas de un producto. Va por `fetchWrapper` para que entre en
   * la cache de Next con el mismo tag del producto: al aprobar una resena el
   * backend invalida `product-<slug>` y esto se refresca solo.
   */
  listByProduct: async (productId: string, productSlug?: string) => {
    const tags = ['reviews', `reviews-${productId}`];
    if (productSlug) tags.push(`product-${productSlug}`);

    return fetchWrapper<{ items: BackendReview[]; total: number }>(
      `/reviews/product/${productId}`,
      { next: { revalidate: 300, tags } },
    );
  },

  /**
   * Reseñas recientes de toda la tienda, para el home. Lleva el tag
   * `products` porque es el que el backend invalida al moderar.
   */
  featured: async (take = 6) =>
    fetchWrapper<FeaturedReview[]>(`/reviews/featured?take=${take}`, {
      next: { revalidate: 300, tags: ['reviews', 'products'] },
    }),

  /** Requiere sesion: va por axios, que adjunta el token. */
  eligibility: async (productId: string) => {
    const response = await api.get<ReviewEligibility>('/reviews/eligibility', {
      params: { productId },
    });
    return response.data;
  },

  create: async (data: { productId: string; rating: number; comment: string }) => {
    const response = await api.post<BackendReview>('/reviews', data);
    return response.data;
  },
};

export interface ReviewInvite {
  valid: boolean;
  product?: { id: string; name: string; slug: string | null; images: string[] };
  alreadyReviewed?: boolean;
  authorName?: string;
}

/**
 * Resena desde el enlace del correo post-entrega. No requiere sesion: el token
 * firmado es la credencial. Va por `fetch` sin caché porque cada token es
 * distinto y la respuesta depende de si ya se reseñó.
 */
export const reviewInvites = {
  retrieve: async (token: string) =>
    fetchWrapper<ReviewInvite>(`/reviews/invite?token=${encodeURIComponent(token)}`, {
      cache: 'no-store',
    }),

  submit: async (data: { token: string; rating: number; comment: string }) => {
    const response = await api.post('/reviews/by-token', data);
    return response.data;
  },
};
