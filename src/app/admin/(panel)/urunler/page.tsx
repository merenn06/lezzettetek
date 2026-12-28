'use client';

import { useState, useEffect, useRef } from 'react';
import Image from 'next/image';
import { Product, ProductCategory } from '@/types/product';
import {
  DEFAULT_SWATCH_COLOR,
  isMarketProduct,
  MARKET_ORIGINS,
  MARKET_SECTIONS,
} from '@/lib/manav/market-product';

const EMPTY_MARKET_FORM = {
  salesChannel: 'retail',
  marketSection: 'meyve',
  originType: 'bahce',
  unitLabel: 'kg',
  swatchColor: DEFAULT_SWATCH_COLOR,
  isAvailableToday: true,
  isActive: true,
};

// Slugify function
function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[^\w\-]+/g, '')
    .replace(/\-\-+/g, '-')
    .replace(/^-+/, '')
    .replace(/-+$/, '');
}

export default function AdminUrunlerPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<ProductCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [slugManuallyEdited, setSlugManuallyEdited] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [formData, setFormData] = useState({
    name: '',
    slug: '',
    price: '',
    compareAtPrice: '',
    stock: '',
    description: '',
    content: '',
    unitPriceText: '',
    origin: '',
    categoryId: '',
    imageFile: null as File | null,
    imageFile2: null as File | null,
    ...EMPTY_MARKET_FORM,
  });
  const isMarketForm = isMarketProduct({ sales_channel: formData.salesChannel });
  const [togglingId, setTogglingId] = useState<string | null>(null);

  useEffect(() => {
    fetchProducts();
    fetchCategories();
  }, []);

  const fetchCategories = async () => {
    try {
      const response = await fetch('/api/categories', { cache: 'no-store' });
      const data = await response.json();
      if (data.success && Array.isArray(data.categories)) {
        setCategories(data.categories);
      }
    } catch (error) {
      console.error('Kategoriler yüklenirken hata:', error);
    }
  };

  const fetchProducts = async () => {
    try {
      setLoading(true);
      // Admin tarafında arşivlenmiş ürünleri de görebilmek için include_inactive=1 ile çağırıyoruz
      const response = await fetch('/api/products?include_inactive=1', {
        cache: 'no-store',
      });
      const data = await response.json();
      if (data.success) {
        setProducts(data.products || []);
      }
    } catch (error) {
      console.error('Ürünler yüklenirken hata:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));

    // Auto-generate slug from name if slug hasn't been manually edited
    if (name === 'name' && !slugManuallyEdited) {
      setFormData((prev) => ({ ...prev, slug: slugify(value) }));
    }
  };

  const handleSlugChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSlugManuallyEdited(true);
    setFormData((prev) => ({ ...prev, slug: e.target.value }));
  };

  const handleCheckboxChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, checked } = e.target;
    setFormData((prev) => ({ ...prev, [name]: checked }));
  };

  const handleToggleToday = async (product: Product) => {
    const next = product.is_available_today === false;
    setTogglingId(product.id);
    try {
      const response = await fetch(`/api/admin/products/${product.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_available_today: next }),
      });
      const result = await response.json();
      if (!response.ok || !result.success) {
        throw new Error(result.error || 'Güncelleme başarısız');
      }
      setProducts((prev) =>
        prev.map((p) => (p.id === product.id ? { ...p, is_available_today: next } : p))
      );
    } catch (error) {
      console.error('Availability toggle error:', error);
      alert(error instanceof Error ? error.message : 'Güncelleme başarısız');
    } finally {
      setTogglingId(null);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      
      // Validate file type before setting
      const allowedTypes = [
        'image/jpeg',
        'image/jpg',
        'image/png',
        'image/webp',
        'image/gif',
      ];

      const fileType = file.type.toLowerCase();
      const fileName = file.name.toLowerCase();

      // Check for HEIC/HEIF specifically
      if (fileType === 'image/heic' || fileType === 'image/heif' || fileName.endsWith('.heic') || fileName.endsWith('.heif')) {
        alert('Bu dosya formatı desteklenmiyor. Lütfen JPG veya PNG yükleyin.');
        e.target.value = ''; // Clear the input
        return;
      }

      // Check if file type is allowed
      if (!allowedTypes.includes(fileType)) {
        alert('Bu dosya formatı desteklenmiyor. Lütfen JPG veya PNG yükleyin.');
        e.target.value = ''; // Clear the input
        return;
      }

      const fieldName = e.target.name;
      if (fieldName === 'imageFile2') {
        setFormData((prev) => ({ ...prev, imageFile2: file }));
      } else {
        setFormData((prev) => ({ ...prev, imageFile: file }));
      }
    }
  };

  const uploadImage = async (file: File): Promise<string | null> => {
    try {
      const formData = new FormData();
      formData.append('file', file);

      const response = await fetch('/api/admin/upload-image', {
        method: 'POST',
        body: formData,
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        console.error('Image upload error:', result.error);
        return null;
      }

      return result.imageUrl;
    } catch (error) {
      console.error('Image upload error:', error);
      return null;
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setSuccessMessage(null);

    try {
      let imageUrl: string | null = null;
      let imageUrl2: string | null = null;

      // Upload new image if file is selected
      if (formData.imageFile) {
        // Double-check file type before upload
        const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif'];
        const fileType = formData.imageFile.type.toLowerCase();
        const fileName = formData.imageFile.name.toLowerCase();

        if (fileType === 'image/heic' || fileType === 'image/heif' || fileName.endsWith('.heic') || fileName.endsWith('.heif')) {
          throw new Error('Bu dosya formatı desteklenmiyor. Lütfen JPG veya PNG yükleyin.');
        }

        if (!allowedTypes.includes(fileType)) {
          throw new Error('Bu dosya formatı desteklenmiyor. Lütfen JPG veya PNG yükleyin.');
        }

        imageUrl = await uploadImage(formData.imageFile);
        if (!imageUrl) {
          throw new Error('Görsel yüklenirken bir hata oluştu. Lütfen tekrar deneyin.');
        }
      } else if (editingProduct) {
        // If editing and no new image, keep existing image_url
        imageUrl = editingProduct.image_url || null;
      }

      if (formData.imageFile2) {
        const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif'];
        const fileType = formData.imageFile2.type.toLowerCase();
        const fileName = formData.imageFile2.name.toLowerCase();

        if (fileType === 'image/heic' || fileType === 'image/heif' || fileName.endsWith('.heic') || fileName.endsWith('.heif')) {
          throw new Error('Bu dosya formatı desteklenmiyor. Lütfen JPG veya PNG yükleyin.');
        }

        if (!allowedTypes.includes(fileType)) {
          throw new Error('Bu dosya formatı desteklenmiyor. Lütfen JPG veya PNG yükleyin.');
        }

        imageUrl2 = await uploadImage(formData.imageFile2);
        if (!imageUrl2) {
          throw new Error('İkinci görsel yüklenirken bir hata oluştu. Lütfen tekrar deneyin.');
        }
      } else if (editingProduct) {
        imageUrl2 = editingProduct.image_url_2 || null;
      }

      const productPayload = {
        name: formData.name.trim(),
        slug: formData.slug.trim(),
        price: parseFloat(formData.price),
        compare_at_price: formData.compareAtPrice.trim()
          ? parseFloat(formData.compareAtPrice)
          : null,
        stock: parseInt(formData.stock, 10),
        description: formData.description.trim(),
        content: formData.content.trim() || null,
        unit_price_text: formData.unitPriceText.trim() || null,
        origin: formData.origin.trim() || null,
        category_id: formData.categoryId.trim() || null,
        image_url: imageUrl,
        image_url_2: imageUrl2,
        // Kavanoz kayıtlarına manav alanı gönderilmez; kanal değiştiyse retail bildirilir.
        ...(isMarketForm
          ? {
              sales_channel: 'manav',
              market_section: formData.marketSection,
              origin_type: formData.originType,
              unit_label: formData.unitLabel.trim(),
              swatch_color: formData.swatchColor,
              is_available_today: formData.isAvailableToday,
              is_active: formData.isActive,
            }
          : editingProduct && isMarketProduct(editingProduct)
          ? { sales_channel: 'retail' }
          : {}),
      };

      let response;
      if (editingProduct) {
        // Update
        response = await fetch(`/api/admin/products/${editingProduct.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(productPayload),
        });
      } else {
        // Create
        response = await fetch('/api/products', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(productPayload),
        });
      }

      const result = await response.json();

      if (!response.ok || !result.success) {
        // Handle duplicate slug error specifically
        if (result.error && result.error.includes('duplicate key') && result.error.includes('slug')) {
          throw new Error('Bu slug zaten kullanılıyor. Lütfen farklı bir slug girin.');
        }
        throw new Error(result.error || 'İşlem başarısız');
      }

      setSuccessMessage(
        editingProduct ? 'Ürün başarıyla güncellendi!' : 'Ürün başarıyla eklendi!'
      );
      resetForm();
      fetchProducts();

      // Clear success message after 3 seconds
      setTimeout(() => setSuccessMessage(null), 3000);
    } catch (error) {
      console.error('Form submit error:', error);
      alert(error instanceof Error ? error.message : 'Bir hata oluştu');
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = (product: Product) => {
    setEditingProduct(product);
    setSlugManuallyEdited(true);
    setFormData({
      name: product.name,
      slug: product.slug,
      price: product.price.toString(),
      compareAtPrice: product.compare_at_price != null ? String(product.compare_at_price) : '',
      stock: product.stock.toString(),
      description: product.description || '',
      content: product.content || '',
      unitPriceText: product.unit_price_text || '',
      origin: product.origin || '',
      categoryId: product.category_id || product.category?.id || '',
      imageFile: null,
      imageFile2: null,
      salesChannel: isMarketProduct(product) ? 'manav' : 'retail',
      marketSection: product.market_section || EMPTY_MARKET_FORM.marketSection,
      originType: product.origin_type || EMPTY_MARKET_FORM.originType,
      unitLabel: product.unit_label || EMPTY_MARKET_FORM.unitLabel,
      swatchColor: product.swatch_color || EMPTY_MARKET_FORM.swatchColor,
      isAvailableToday: product.is_available_today !== false,
      isActive: product.is_active !== false,
    });
    // Scroll to form
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (id: string, name: string) => {
    if (!window.confirm(`"${name}" ürününü silmek istediğinize emin misiniz?`)) {
      return;
    }

    try {
      const response = await fetch(`/api/admin/products/${id}`, {
        method: 'DELETE',
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.error || 'Silme işlemi başarısız');
      }

      setProducts((prev) => prev.filter((p) => p.id !== id));
      setSuccessMessage('Ürün başarıyla silindi!');
      setTimeout(() => setSuccessMessage(null), 3000);
    } catch (error) {
      console.error('Delete error:', error);
      alert(error instanceof Error ? error.message : 'Silme işlemi başarısız');
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      slug: '',
      price: '',
      compareAtPrice: '',
      stock: '',
      description: '',
      content: '',
      unitPriceText: '',
      origin: '',
      categoryId: '',
      imageFile: null,
      imageFile2: null,
      ...EMPTY_MARKET_FORM,
    });
    setEditingProduct(null);
    setSlugManuallyEdited(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const formatPrice = (price: number) => {
    return price.toLocaleString('tr-TR', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  };

  const formatDate = (dateString?: string) => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleDateString('tr-TR');
  };

  return (
    <main className="min-h-screen bg-gradient-to-b from-green-50 to-white py-12">
      <div className="max-w-7xl mx-auto px-4">
        <h1 className="text-4xl font-bold text-gray-900 mb-8">Ürün Yönetimi</h1>

        {/* Success Message */}
        {successMessage && (
          <div className="mb-6 bg-green-50 border border-green-200 text-green-800 px-4 py-3 rounded-lg">
            {successMessage}
          </div>
        )}

        {/* Product Form */}
        <div className="bg-white rounded-xl shadow-md p-6 mb-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">
            {editingProduct ? 'Ürünü Güncelle' : 'Yeni Ürün Ekle'}
          </h2>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="salesChannel" className="block text-sm font-medium text-gray-700 mb-1">
                Satış kanalı
              </label>
              <select
                id="salesChannel"
                name="salesChannel"
                value={formData.salesChannel}
                onChange={handleInputChange}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
              >
                <option value="retail">Ürünlerimiz (retail)</option>
                <option value="manav">Ayşe Teyze&apos;nin Pazarı (manav)</option>
              </select>
            </div>

            {isMarketForm && (
              <fieldset className="grid grid-cols-1 gap-4 rounded-lg border border-green-200 bg-green-50 p-4 md:grid-cols-2">
                <legend className="px-2 text-sm font-semibold text-green-900">Manav bilgileri</legend>
                <div>
                  <label htmlFor="marketSection" className="block text-sm font-medium text-gray-700 mb-1">
                    Tezgâh bölümü
                  </label>
                  <select
                    id="marketSection"
                    name="marketSection"
                    value={formData.marketSection}
                    onChange={handleInputChange}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
                  >
                    {MARKET_SECTIONS.map((section) => (
                      <option key={section.id} value={section.id}>
                        {section.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="originType" className="block text-sm font-medium text-gray-700 mb-1">
                    Köken
                  </label>
                  <select
                    id="originType"
                    name="originType"
                    value={formData.originType}
                    onChange={handleInputChange}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
                  >
                    {MARKET_ORIGINS.map((origin) => (
                      <option key={origin.id} value={origin.id}>
                        {origin.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="unitLabel" className="block text-sm font-medium text-gray-700 mb-1">
                    Birim <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    id="unitLabel"
                    name="unitLabel"
                    value={formData.unitLabel}
                    onChange={handleInputChange}
                    placeholder="Örn: kg, adet, 500 g file"
                    required
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
                  />
                </div>
                <div>
                  <label htmlFor="swatchColor" className="block text-sm font-medium text-gray-700 mb-1">
                    Meyve rengi (görsel yoksa)
                  </label>
                  <input
                    type="color"
                    id="swatchColor"
                    name="swatchColor"
                    value={formData.swatchColor}
                    onChange={handleInputChange}
                    className="h-[42px] w-full rounded-lg border border-gray-300 px-2 py-1"
                  />
                </div>
                <label className="flex min-h-[44px] items-center gap-3 text-sm font-medium text-gray-700">
                  <input
                    type="checkbox"
                    name="isAvailableToday"
                    checked={formData.isAvailableToday}
                    onChange={handleCheckboxChange}
                    className="h-5 w-5"
                  />
                  Bugün tezgâhta var
                </label>
                <label className="flex min-h-[44px] items-center gap-3 text-sm font-medium text-gray-700">
                  <input
                    type="checkbox"
                    name="isActive"
                    checked={formData.isActive}
                    onChange={handleCheckboxChange}
                    className="h-5 w-5"
                  />
                  Sitede yayında
                </label>
              </fieldset>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-1">
                  Ürün Adı <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  id="name"
                  name="name"
                  value={formData.name}
                  onChange={handleInputChange}
                  required
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
                />
              </div>

              <div>
                <label htmlFor="slug" className="block text-sm font-medium text-gray-700 mb-1">
                  Slug <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  id="slug"
                  name="slug"
                  value={formData.slug}
                  onChange={handleSlugChange}
                  required
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
                />
              </div>

              <div>
                <label htmlFor="price" className="block text-sm font-medium text-gray-700 mb-1">
                  Fiyat (₺) <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  id="price"
                  name="price"
                  value={formData.price}
                  onChange={handleInputChange}
                  step="0.01"
                  min="0"
                  required
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
                />
              </div>

              <div>
                <label htmlFor="compareAtPrice" className="block text-sm font-medium text-gray-700 mb-1">
                  Karşılaştırmalı Fiyat (opsiyonel)
                </label>
                <input
                  type="number"
                  id="compareAtPrice"
                  name="compareAtPrice"
                  value={formData.compareAtPrice}
                  onChange={handleInputChange}
                  step="0.01"
                  min="0"
                  placeholder="Örn: 119.95"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
                />
              </div>

              <div>
                <label htmlFor="unitPriceText" className="block text-sm font-medium text-gray-700 mb-1">
                  Birim Fiyat (metin)
                </label>
                <input
                  type="text"
                  id="unitPriceText"
                  name="unitPriceText"
                  value={formData.unitPriceText}
                  onChange={handleInputChange}
                  placeholder="Örn: 59,95 ₺ / adet"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
                />
              </div>

              <div>
                <label htmlFor="origin" className="block text-sm font-medium text-gray-700 mb-1">
                  Menşei
                </label>
                <input
                  type="text"
                  id="origin"
                  name="origin"
                  value={formData.origin}
                  onChange={handleInputChange}
                  placeholder="Örn: İzmir Urla"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
                />
              </div>

              <div>
                <label
                  htmlFor="categoryId"
                  className="block text-sm font-medium text-gray-700 mb-1"
                >
                  Vitrin kategorisi
                </label>
                <select
                  id="categoryId"
                  name="categoryId"
                  value={formData.categoryId}
                  onChange={handleInputChange}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
                >
                  <option value="">Kategori seçilmedi</option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="stock" className="block text-sm font-medium text-gray-700 mb-1">
                  Stok <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  id="stock"
                  name="stock"
                  value={formData.stock}
                  onChange={handleInputChange}
                  min="0"
                  required
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
                />
              </div>

              <div>
                <label htmlFor="imageFile" className="block text-sm font-medium text-gray-700 mb-1">
                  Ürün Görseli
                </label>
                <input
                  ref={fileInputRef}
                  type="file"
                  id="imageFile"
                  name="imageFile"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
                />
                {editingProduct && editingProduct.image_url && !formData.imageFile && (
                  <p className="mt-1 text-xs text-gray-500">
                    Mevcut görsel: {editingProduct.image_url}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="imageFile2" className="block text-sm font-medium text-gray-700 mb-1">
                  Ürün Görseli 2 (opsiyonel)
                </label>
                <input
                  type="file"
                  id="imageFile2"
                  name="imageFile2"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
                />
                {editingProduct && editingProduct.image_url_2 && !formData.imageFile2 && (
                  <p className="mt-1 text-xs text-gray-500">
                    Mevcut 2. görsel: {editingProduct.image_url_2}
                  </p>
                )}
              </div>
            </div>

            <div>
              <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-1">
                {isMarketForm ? (
                  'Kısa not (opsiyonel)'
                ) : (
                  <>
                    Açıklama <span className="text-red-500">*</span>
                  </>
                )}
              </label>
              <textarea
                id="description"
                name="description"
                value={formData.description}
                onChange={handleInputChange}
                rows={4}
                required={!isMarketForm}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
              />
            </div>

            <div>
              <label htmlFor="content" className="block text-sm font-medium text-gray-700 mb-1">
                İçerik
              </label>
              <textarea
                id="content"
                name="content"
                value={formData.content}
                onChange={handleInputChange}
                rows={6}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
              />
            </div>

            <div className="flex gap-4">
              <button
                type="submit"
                disabled={submitting}
                className="px-6 py-3 bg-green-700 text-white rounded-lg font-semibold hover:bg-green-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {submitting
                  ? 'İşleniyor...'
                  : editingProduct
                  ? 'Güncelle'
                  : 'Ürün Ekle'}
              </button>
              {editingProduct && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="px-6 py-3 bg-gray-200 text-gray-700 rounded-lg font-semibold hover:bg-gray-300 transition-colors"
                >
                  İptal
                </button>
              )}
            </div>
          </form>
        </div>

        {/* Products List */}
        <div className="bg-white rounded-xl shadow-md p-6">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">Ürün Listesi</h2>

          {loading ? (
            <div className="text-center py-8 text-gray-600">Yükleniyor...</div>
          ) : products.length === 0 ? (
            <div className="text-center py-8 text-gray-600">Henüz ürün eklenmemiş.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-200">
                    <th className="text-left py-3 px-4 font-semibold text-gray-700">Görsel</th>
                    <th className="text-left py-3 px-4 font-semibold text-gray-700">Ad</th>
                    <th className="text-left py-3 px-4 font-semibold text-gray-700">Fiyat</th>
                    <th className="text-left py-3 px-4 font-semibold text-gray-700">Stok</th>
                    <th className="text-left py-3 px-4 font-semibold text-gray-700">Tezgâh</th>
                    <th className="text-left py-3 px-4 font-semibold text-gray-700">Slug</th>
                    <th className="text-left py-3 px-4 font-semibold text-gray-700">Oluşturulma</th>
                    <th className="text-left py-3 px-4 font-semibold text-gray-700">İşlemler</th>
                  </tr>
                </thead>
                <tbody>
                  {products.map((product) => (
                    <tr key={product.id} className="border-b border-gray-100 hover:bg-gray-50">
                      <td className="py-3 px-4">
                        {product.image_url ? (
                          <Image
                            src={product.image_url.trim()}
                            alt={product.name}
                            width={64}
                            height={64}
                            className="w-16 h-16 object-cover rounded"
                          />
                        ) : (
                          <div className="w-16 h-16 bg-gray-200 rounded flex items-center justify-center text-gray-400 text-xs">
                            Görsel Yok
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 font-medium text-gray-900">{product.name}</td>
                      <td className="py-3 px-4 text-gray-700">{formatPrice(product.price)} ₺</td>
                      <td className="py-3 px-4 text-gray-700">{product.stock}</td>
                      <td className="py-3 px-4 text-sm">
                        {isMarketProduct(product) ? (
                          <div className="flex flex-col items-start gap-1">
                            <button
                              type="button"
                              role="switch"
                              aria-checked={product.is_available_today !== false}
                              aria-label={`${product.name} bugün tezgâhta`}
                              disabled={togglingId === product.id}
                              onClick={() => void handleToggleToday(product)}
                              className={`min-h-[36px] whitespace-nowrap rounded-full px-3 font-semibold transition-colors disabled:opacity-50 ${
                                product.is_available_today !== false
                                  ? 'bg-green-700 text-white hover:bg-green-800'
                                  : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                              }`}
                            >
                              {product.is_available_today !== false ? 'Bugün var' : 'Bugün yok'}
                            </button>
                            {product.is_active === false && (
                              <span className="text-xs text-gray-500">Yayında değil</span>
                            )}
                          </div>
                        ) : (
                          <span className="text-gray-400">-</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-gray-600 text-sm">{product.slug}</td>
                      <td className="py-3 px-4 text-gray-600 text-sm">
                        {formatDate(product.created_at)}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleEdit(product)}
                            className="px-3 py-1 bg-blue-600 text-white rounded text-sm hover:bg-blue-700 transition-colors"
                          >
                            Düzenle
                          </button>
                          <button
                            onClick={() => handleDelete(product.id, product.name)}
                            className="px-3 py-1 bg-red-600 text-white rounded text-sm hover:bg-red-700 transition-colors"
                          >
                            Sil
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}

