import { lazy, useState, Suspense, useMemo, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import PageShell from '../components/PageShell';
import Seo, { SITE_URL } from '../components/Seo';
import ProductRecommendations from '../components/ProductRecommendations';
import { useCart } from '../context/CartContext';
import { parseProductColor, useProducts } from '../utils/products';
import { resolveMediaUrl } from '../services/api';
import { Box, ChevronLeft, ChevronRight, Image as ImageIcon, Ruler, Scale, Layers, Star } from 'lucide-react';

const RawModelViewer = lazy(() => import('../components/RawModelViewer'));
const GoogleModelViewer = lazy(() => import('../components/GoogleModelViewer'));

function ProductGallery({ product, selectedColors }) {
  const resolvedImages = useMemo(() => {
    const gallery = Array.isArray(product?.images) ? product.images : [];
    const fallback = product?.image ?? product?.image_url ?? '';
    const nextImages = gallery.map(resolveMediaUrl).filter(Boolean);
    const primary = resolveMediaUrl(fallback) || nextImages[0] || '';

    return {
      mainImage: primary,
      galleryImages: nextImages.length > 0 ? nextImages : primary ? [primary] : [],
    };
  }, [product?.image, product?.image_url, product?.images]);

  const [mainImage, setMainImage] = useState(resolvedImages.mainImage);
  const [viewMode, setViewMode] = useState('2d');

  const isUnsupportedFormat = (url) => {
    if (!url) return false;
    const lowerUrl = url.toLowerCase();
    if (lowerUrl.endsWith('.stl') || lowerUrl.endsWith('.obj') || lowerUrl.endsWith('.3mf')) return true;
    if (lowerUrl.includes('model/stl') || lowerUrl.includes('model/obj') || lowerUrl.includes('model/3mf')) return true;
    // Octet-stream is often the mime type assigned by the browser when picking STL/OBJ/3MF files
    if (lowerUrl.startsWith('data:application/octet-stream') || lowerUrl.startsWith('data:text/plain')) return true;
    return false;
  };

  const modelUrl = product?.model3d;
  const unsupported = isUnsupportedFormat(modelUrl);

  useEffect(() => {
    setMainImage(resolvedImages.mainImage);
  }, [resolvedImages.mainImage]);

  const activeImageIndex = Math.max(0, resolvedImages.galleryImages.indexOf(mainImage));
  const hasMultipleImages = resolvedImages.galleryImages.length > 1;
  const showPreviousImage = () => {
    if (!hasMultipleImages) return;
    const previousIndex = (activeImageIndex - 1 + resolvedImages.galleryImages.length) % resolvedImages.galleryImages.length;
    setMainImage(resolvedImages.galleryImages[previousIndex]);
  };
  const showNextImage = () => {
    if (!hasMultipleImages) return;
    const nextIndex = (activeImageIndex + 1) % resolvedImages.galleryImages.length;
    setMainImage(resolvedImages.galleryImages[nextIndex]);
  };

  return (
    <div className="mx-auto w-full max-w-[34rem] space-y-4">
      <div className="group relative overflow-hidden rounded-[1.75rem] border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0c1420]">
        {viewMode === '3d' ? (
          <Suspense fallback={<div className="h-[20rem] w-full sm:h-[24rem]" aria-label="Chargement du visualiseur 3D" />}>
            {unsupported
              ? <RawModelViewer url={modelUrl} colors={selectedColors} />
              : <GoogleModelViewer url={modelUrl} colors={selectedColors} />}
          </Suspense>
        ) : (
          <div className="relative flex h-[20rem] w-full items-center justify-center overflow-hidden bg-slate-100 dark:bg-slate-950 sm:h-[24rem]">
            <img 
              src={mainImage} 
              alt="" 
              width="800"
              height="600"
              aria-hidden="true"
              className="absolute inset-0 h-full w-full object-cover blur-md opacity-45 scale-110 pointer-events-none select-none" 
            />
            <img 
              src={mainImage} 
              alt={product.name} 
              width="800"
              height="600"
              sizes="(max-width: 640px) 100vw, 34rem"
              loading="eager"
              fetchPriority="high"
              decoding="async"
              onError={(event) => {
                const sameProductImage = resolvedImages.galleryImages.find((image) => image !== mainImage);
                if (sameProductImage && !event.currentTarget.dataset.sameProductFallback) {
                  event.currentTarget.dataset.sameProductFallback = 'true';
                  event.currentTarget.src = sameProductImage;
                  return;
                }
                event.currentTarget.style.visibility = 'hidden';
              }}
              className="relative z-10 h-full w-full object-contain" 
            />
            {hasMultipleImages && (
              <>
                <button
                  type="button"
                  onClick={showPreviousImage}
                  aria-label="Image précédente"
                  className="absolute left-3 top-1/2 z-20 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/30 bg-slate-950/60 text-white shadow-lg backdrop-blur transition hover:bg-[#47d7c6] hover:text-slate-950"
                >
                  <ChevronLeft size={20} />
                </button>
                <button
                  type="button"
                  onClick={showNextImage}
                  aria-label="Image suivante"
                  className="absolute right-3 top-1/2 z-20 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/30 bg-slate-950/60 text-white shadow-lg backdrop-blur transition hover:bg-[#47d7c6] hover:text-slate-950"
                >
                  <ChevronRight size={20} />
                </button>
                <span className="absolute right-3 top-3 z-20 rounded-full bg-slate-950/65 px-3 py-1 text-xs font-semibold text-white backdrop-blur">
                  {activeImageIndex + 1} / {resolvedImages.galleryImages.length}
                </span>
              </>
            )}
          </div>
        )}

        {modelUrl && modelUrl.trim() !== '' && (
          <div className="absolute bottom-4 left-1/2 z-20 flex -translate-x-1/2 gap-2 rounded-full border border-slate-200 dark:border-white/10 bg-white/70 dark:bg-black/50 p-1 backdrop-blur-md">
            <button
              onClick={() => setViewMode('2d')}
              className={`flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition-colors ${viewMode === '2d' ? 'bg-[#47d7c6] text-slate-950' : 'text-slate-700 dark:text-white hover:bg-slate-200 dark:hover:bg-white/20'}`}
            >
              <ImageIcon size={16} />
              Images
            </button>
            <button
              onClick={() => setViewMode('3d')}
              className={`flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition-colors ${viewMode === '3d' ? 'bg-[#47d7c6] text-slate-950' : 'text-slate-700 dark:text-white hover:bg-slate-200 dark:hover:bg-white/20'}`}
            >
              <Box size={16} />
              Vue 3D
            </button>
          </div>
        )}
      </div>

      {hasMultipleImages ? (
        <div className="grid grid-cols-4 gap-3 sm:grid-cols-5">
          {resolvedImages.galleryImages.map((image, index) => (
            <button
              key={`${product.id}-${image}-${index}`}
              type="button"
              onClick={() => setMainImage(image)}
              aria-label={`Afficher l'image ${index + 1}`}
              className={`relative overflow-hidden rounded-2xl border p-1 transition-all ${mainImage === image ? 'border-[#47d7c6] bg-[#47d7c6]/10 ring-2 ring-[#47d7c6]/30' : 'border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0c1420] hover:border-slate-350 dark:hover:border-white/20'}`}
            >
              <img
                src={image}
                alt={`${product.name} - Vue ${index + 1}`}
                width="160"
                height="160"
                loading="lazy"
                fetchPriority="low"
                decoding="async"
                className="aspect-square w-full rounded-xl object-cover"
              />
            </button>
          ))}
        </div>
      ) : null}

      {hasMultipleImages ? (
        <p className="text-xs uppercase tracking-[0.24em] text-slate-500">
          {resolvedImages.galleryImages.length} image(s) disponible(s)
        </p>
      ) : null}
    </div>
  );
}

export default function ProductPage() {
  const { id } = useParams();
  const { addToCart } = useCart();
  const catalog = useProducts();
  const product = useMemo(() => catalog.find((item) => item.id === id), [catalog, id]);

  const customizablePartsCount = product?.customizableParts || 1;
  const availableColors = useMemo(() => (
    Array.isArray(product?.colors)
      ? product.colors.filter(Boolean).map(parseProductColor).filter((color) => color.name)
      : []
  ), [product?.colors]);
  const availableMaterials = useMemo(
    () => (Array.isArray(product?.materials) ? product.materials.filter(Boolean) : []),
    [product?.materials]
  );
  const [selectedColors, setSelectedColors] = useState(() => {
    return availableColors.length > 0
      ? Array.from({ length: customizablePartsCount }).map(() => availableColors[0].name)
      : [];
  });
  const [selectedMaterial, setSelectedMaterial] = useState(availableMaterials[0] ?? '');
  const selectedCustomization = useMemo(() => ({
    colors: selectedColors,
    material: selectedMaterial,
    customizableParts: customizablePartsCount,
  }), [selectedColors, selectedMaterial, customizablePartsCount]);

  const productImages = product?.images;
  const productImageFallback = product?.image ?? product?.image_url ?? '';
  const productImage = useMemo(() => {
    const gallery = Array.isArray(productImages) ? productImages : [];
    const nextImages = gallery.map(resolveMediaUrl).filter(Boolean);
    return resolveMediaUrl(productImageFallback) || nextImages[0] || '';
  }, [productImages, productImageFallback]);

  useEffect(() => {
    if (!product?.id) {
      return;
    }

    setSelectedColors(
      availableColors.length > 0
        ? Array.from({ length: customizablePartsCount }).map(() => availableColors[0].name)
        : []
    );
    setSelectedMaterial(availableMaterials[0] ?? '');
  }, [product?.id, availableColors, availableMaterials, customizablePartsCount]);

  if (!product) {
    return (
      <PageShell eyebrow="Produit" title="Produit introuvable" description="L'article demandé n'existe pas dans le catalogue.">
        <Seo title="Produit introuvable | Fekra3D" description="Ce produit n'existe plus dans le catalogue Fekra3D." noindex />
        <Link to="/catalogue" className="inline-flex rounded-xl bg-[#47d7c6] px-5 py-3 font-semibold text-slate-950">
          Retour au catalogue
        </Link>
      </PageShell>
    );
  }

  const technicalInfo = [
    { label: 'Matériau', value: selectedMaterial || 'Standard' },
    { label: 'Dimensions', value: product.dimensions || 'Standard' },
    { label: 'Poids', value: product.weight || 'Standard' },
    { label: 'Résolution', value: product.resolution || 'Standard' },
  ];

  return (
    <PageShell eyebrow="Produit" title={product.name} description={product.description}>
      <Seo
        title={`${product.name} | Fekra3D Impression 3D`}
        description={product.description || `Achetez ${product.name} sur Fekra3D. Création en impression 3D fabriquée en Tunisie.`}
        path={`/produit/${product.id}`}
        image={productImage || product.image}
        type="product"
        structuredData={{
          '@context': 'https://schema.org',
          '@type': 'Product',
          name: product.name,
          description: product.description,
          image: productImage || product.image,
          sku: String(product.id),
          category: product.category,
          brand: { '@type': 'Brand', name: 'Fekra3D' },
          offers: {
            '@type': 'Offer',
            url: `${SITE_URL}/produit/${product.id}`,
            priceCurrency: 'TND',
            price: Number(product.price).toFixed(3),
            availability: 'https://schema.org/InStock',
          },
        }}
      />
      <div className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
        <ProductGallery
          key={product.id}
          product={product}
          selectedColors={selectedColors.map((colorName) => availableColors.find((color) => color.name === colorName)?.value || colorName)}
        />
        <div className="glass-panel flex flex-col gap-6 p-6">
          <div>
            <div className="text-sm uppercase tracking-[0.24em] text-slate-500">{product.category}</div>
            <div className="mt-3 flex items-center gap-3">
              <div className="text-3xl font-bold text-slate-900 dark:text-white">
                {Number(product.price).toFixed(3)} <span className="text-sm font-semibold text-slate-500 dark:text-white/70">TND</span>
              </div>
              {product.originalPrice && (
                <div className="text-lg font-medium text-slate-400 line-through">
                  {Number(product.originalPrice).toFixed(3)} TND
                </div>
              )}
            </div>
          </div>

          {availableColors.length > 0 || availableMaterials.length > 0 ? (
            <div className="flex flex-col gap-6 border-y border-slate-200 dark:border-white/10 py-6">
              {availableColors.length > 0 ? (
                Array.from({ length: customizablePartsCount }).map((_, partIndex) => (
                  <div key={partIndex}>
                    <h3 className="text-sm font-medium uppercase tracking-[0.15em] text-slate-550 dark:text-slate-400">
                      {customizablePartsCount > 1 ? `Couleur Partie ${partIndex + 1}` : 'Couleur'}
                    </h3>
                    <div className="mt-3 flex flex-wrap gap-3">
                      {availableColors.map((color) => {
                        const isSelected = selectedColors[partIndex] === color.name;
                        return (
                          <button
                            key={color}
                            onClick={() => {
                              const newColors = [...selectedColors];
                              newColors[partIndex] = color.name;
                              setSelectedColors(newColors);
                            }}
                            className={`flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm transition-all ${isSelected ? 'border-[#47d7c6] bg-[#47d7c6]/10 text-slate-900 dark:text-white font-medium' : 'border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10'}`}
                          >
                            <span className="block h-4 w-4 rounded-full border border-slate-300 dark:border-white/20 shadow-inner" style={{ backgroundColor: color.value }}>
                              <span className="sr-only">{color.name}</span>
                            </span>
                            <span className="capitalize">{color.name}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))
              ) : null}

              {availableMaterials.length > 0 ? (
                <div>
                  <h3 className="text-sm font-medium uppercase tracking-[0.15em] text-slate-550 dark:text-slate-400">Matériau</h3>
                  <div className="mt-3 flex flex-wrap gap-3">
                    {availableMaterials.map((material) => (
                      <button
                        key={material}
                        onClick={() => setSelectedMaterial(material)}
                        className={`rounded-xl border px-4 py-2 text-sm transition-all ${selectedMaterial === material ? 'border-[#47d7c6] bg-[#47d7c6]/10 text-slate-900 dark:text-white font-medium' : 'border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10'}`}
                      >
                        {material}
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>
          ) : null}

          {product.features?.length > 0 ? (
            <div>
              <h3 className="text-xl font-semibold text-slate-900 dark:text-white">Spécifications</h3>
              <ul className="mt-4 space-y-3 text-sm leading-7 text-slate-700 dark:text-slate-300">
                {product.features.map((feature) => (
                  <li key={feature} className="rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 px-4 py-3">{feature}</li>
                ))}
              </ul>
            </div>
          ) : null}

          <div>
            <h3 className="text-xl font-semibold text-slate-900 dark:text-white">Infos Techniques</h3>
            <ul className="mt-4 space-y-4 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 p-4">
              {technicalInfo.map((info) => (
                <li key={info.label} className="flex items-center gap-3 text-slate-750 dark:text-slate-300">
                  {info.label === 'Matériau' ? <Layers className="shrink-0 text-[#47d7c6]" size={18} /> : null}
                  {info.label === 'Dimensions' ? <Ruler className="shrink-0 text-[#47d7c6]" size={18} /> : null}
                  {info.label === 'Poids' ? <Scale className="shrink-0 text-[#47d7c6]" size={18} /> : null}
                  {info.label === 'Résolution' ? <Star className="shrink-0 text-[#47d7c6]" size={18} /> : null}
                  <span className="text-sm font-medium text-slate-900 dark:text-slate-200">{info.label}:</span>
                  <span className="text-sm">{info.value}</span>
                </li>
              ))}
            </ul>
          </div>

          <button
            type="button"
            onClick={() => addToCart(product, 1, selectedCustomization)}
            className="mt-4 inline-flex items-center justify-center rounded-xl bg-[#47d7c6] px-5 py-4 font-bold text-slate-950 transition-colors hover:bg-emerald-400"
          >
            Ajouter au panier
          </button>
        </div>
      </div>
      <ProductRecommendations product={product} catalog={catalog} />
    </PageShell>
  );
}
