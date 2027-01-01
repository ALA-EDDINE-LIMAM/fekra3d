import { useEffect, useMemo, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Check, CheckCircle2, ShoppingBag, ShoppingCart, X } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { parseProductColor, products as fallbackProducts, useProducts } from '../utils/products';

const getComplementaryIds = (product) => {
  const relationFields = [
    'complementaryProducts',
    'complementary_products',
    'complementaryProductIds',
    'complementary_product_ids',
    'relatedProducts',
    'related_products',
  ];

  return relationFields
    .flatMap((field) => {
      const related = product?.[field];
      return Array.isArray(related) ? related : [];
    })
    .map((related) => (typeof related === 'object' ? related?.id : related))
    .filter((id) => id !== undefined && id !== null)
    .map(String);
};

const getPopularityScore = (product) => {
  const values = [
    product.salesCount,
    product.sales_count,
    product.soldCount,
    product.sold_count,
    product.ordersCount,
    product.orders_count,
    product.popularity,
    product.rating,
  ];
  return values.reduce((score, value) => score + (Number(value) || 0), 0);
};

const getRecommendations = (addedProduct, catalog) => {
  const availableProducts = [...catalog, ...fallbackProducts].filter(
    (product, index, list) => list.findIndex((candidate) => String(candidate.id) === String(product.id)) === index
  );
  const candidates = availableProducts.filter(
    (product) => String(product.id) !== String(addedProduct.id)
  );

  const complementaryIds = new Set(getComplementaryIds(addedProduct));
  const complementaryProducts = candidates.filter((product) => complementaryIds.has(String(product.id)));
  if (complementaryProducts.length) {
    return { products: complementaryProducts.slice(0, 3), label: 'Idées complémentaires' };
  }

  const category = String(addedProduct.category || '').trim().toLocaleLowerCase();
  const sameCategoryProducts = category
    ? candidates
      .filter((product) => String(product.category || '').trim().toLocaleLowerCase() === category)
      .sort((first, second) => getPopularityScore(second) - getPopularityScore(first))
    : [];
  if (sameCategoryProducts.length) {
    const hasSalesData = sameCategoryProducts.some((product) => getPopularityScore(product) > 0);
    return {
      products: sameCategoryProducts.slice(0, 3),
      label: hasSalesData ? 'Meilleures ventes de la catégorie' : 'À découvrir dans la même catégorie',
    };
  }

  const popularProducts = candidates.sort(
    (first, second) => getPopularityScore(second) - getPopularityScore(first)
  );
  return { products: popularProducts.slice(0, 3), label: 'Produits populaires' };
};

const getDefaultCustomization = (product) => {
  const customizableParts = Number(product.customizableParts) || 1;
  const firstColor = Array.isArray(product.colors) && product.colors.length
    ? parseProductColor(product.colors[0]).name
    : '';

  return {
    colors: firstColor ? Array.from({ length: customizableParts }, () => firstColor) : [],
    material: Array.isArray(product.materials) ? product.materials[0] || '' : '',
    customizableParts,
  };
};

const formatPrice = (price) => `${Number(price || 0).toFixed(3)} TND`;

function MiniCartModal() {
  const dialogRef = useRef(null);
  const closeButtonRef = useRef(null);
  const catalog = useProducts();
  const {
    addToCart,
    dismissMiniCart,
    recentlyAdded,
    totalItems,
    totalPrice,
  } = useCart();

  const recommendationSet = useMemo(
    () => (recentlyAdded ? getRecommendations(recentlyAdded.product, catalog) : { products: [], label: '' }),
    [catalog, recentlyAdded]
  );

  useEffect(() => {
    if (!recentlyAdded) {
      return undefined;
    }

    const previousOverflow = document.body.style.overflow;
    const previousFocus = document.activeElement;
    document.body.style.overflow = 'hidden';
    closeButtonRef.current?.focus();
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        dismissMiniCart();
        return;
      }

      if (event.key === 'Tab') {
        const focusableElements = dialogRef.current?.querySelectorAll(
          'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        if (!focusableElements?.length) {
          event.preventDefault();
          return;
        }

        const firstElement = focusableElements[0];
        const lastElement = focusableElements[focusableElements.length - 1];
        if (event.shiftKey && document.activeElement === firstElement) {
          event.preventDefault();
          lastElement.focus();
        } else if (!event.shiftKey && document.activeElement === lastElement) {
          event.preventDefault();
          firstElement.focus();
        }
      }
    };
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleKeyDown);
      if (previousFocus instanceof HTMLElement) {
        previousFocus.focus();
      }
    };
  }, [recentlyAdded, dismissMiniCart]);

  if (!recentlyAdded) {
    return null;
  }

  const addedImage = recentlyAdded.product.image
    || recentlyAdded.product.image_url
    || recentlyAdded.product.images?.[0]
    || '';
  const cartItemCountLabel = `${totalItems} article${totalItems > 1 ? 's' : ''}`;

  return (
    <div
      className="mini-cart-backdrop fixed inset-0 z-[100] flex items-end justify-center bg-slate-950/65 p-0 backdrop-blur-sm sm:items-center sm:p-5"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          dismissMiniCart();
        }
      }}
    >
      <section
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="mini-cart-title"
        className="mini-cart-panel relative flex max-h-[94dvh] w-full max-w-3xl flex-col overflow-hidden rounded-t-[1.75rem] border border-slate-200 bg-white text-slate-900 shadow-2xl dark:border-white/10 dark:bg-[#0c1420] dark:text-white sm:rounded-[1.75rem]"
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-white/10 sm:px-7">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-400/15 dark:text-[#47d7c6]">
              <CheckCircle2 size={22} />
            </span>
            <div>
              <h2 id="mini-cart-title" className="text-lg font-bold leading-tight sm:text-xl">Ajouté au panier</h2>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Votre sélection est bien enregistrée.</p>
            </div>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={dismissMiniCart}
            aria-label="Fermer la fenêtre du panier"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-white"
          >
            <X size={21} />
          </button>
        </div>

        <div className="overflow-y-auto overscroll-contain">
          <div className="grid gap-5 p-5 sm:grid-cols-[1.1fr_0.9fr] sm:gap-7 sm:px-7 sm:py-6">
            <div className="flex min-w-0 items-center gap-4">
              <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 dark:border-white/10 dark:bg-slate-950/60 sm:h-24 sm:w-24">
                {addedImage ? (
                  <img src={addedImage} alt={recentlyAdded.product.name} className="h-full w-full object-contain" />
                ) : (
                  <ShoppingBag className="text-slate-400" size={28} />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="mb-1 text-xs font-semibold uppercase tracking-[0.16em] text-emerald-700 dark:text-[#47d7c6]">
                  <Check size={13} className="mr-1 inline" /> Ajout confirmé
                </p>
                <h3 className="line-clamp-2 text-sm font-bold sm:text-base">{recentlyAdded.product.name}</h3>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  Quantité : <span className="font-semibold text-slate-800 dark:text-slate-200">{recentlyAdded.quantity}</span>
                </p>
                <p className="mt-1 text-sm font-bold text-slate-900 dark:text-[#47d7c6]">
                  {formatPrice(recentlyAdded.product.price * recentlyAdded.quantity)}
                </p>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-white/10 dark:bg-white/[0.03]">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-600 dark:text-slate-300">
                <ShoppingCart size={17} />
                Récapitulatif du panier
              </div>
              <div className="mt-3 flex items-center justify-between text-sm">
                <span className="text-slate-500 dark:text-slate-400">Articles</span>
                <span className="font-semibold">{cartItemCountLabel}</span>
              </div>
              <div className="mt-2 flex items-center justify-between border-t border-slate-200 pt-3 dark:border-white/10">
                <span className="text-sm text-slate-500 dark:text-slate-400">Total</span>
                <span className="text-lg font-bold">{formatPrice(totalPrice)}</span>
              </div>
            </div>
          </div>

          <div className="border-t border-slate-200 px-5 py-5 dark:border-white/10 sm:px-7">
            <div className="mb-3 flex items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-bold sm:text-lg">Produits recommandés</h3>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{recommendationSet.label}</p>
              </div>
              <span className="hidden text-xs text-slate-500 dark:text-slate-400 sm:inline">Ajout direct au panier</span>
            </div>

            {recommendationSet.products.length ? (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {recommendationSet.products.map((product) => {
                  const image = product.image || product.image_url || product.images?.[0] || '';
                  return (
                    <article
                      key={product.id}
                      className="flex min-w-0 items-center gap-3 rounded-2xl border border-slate-200 p-3 dark:border-white/10 sm:block"
                    >
                      <Link
                        to={`/produit/${product.id}`}
                        onClick={dismissMiniCart}
                        className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-slate-50 dark:bg-slate-950/60 sm:mb-3 sm:h-28 sm:w-full"
                      >
                        {image ? (
                          <img src={image} alt={product.name} loading="lazy" className="h-full w-full object-contain" />
                        ) : (
                          <ShoppingBag className="text-slate-400" size={24} />
                        )}
                      </Link>
                      <div className="min-w-0 flex-1 sm:flex">
                        <div className="min-w-0 flex-1">
                          <Link
                            to={`/produit/${product.id}`}
                            onClick={dismissMiniCart}
                            className="line-clamp-2 text-xs font-semibold leading-snug hover:text-emerald-700 dark:hover:text-[#47d7c6] sm:min-h-8"
                          >
                            {product.name}
                          </Link>
                          <p className="mt-1 text-xs font-bold text-slate-700 dark:text-slate-200">{formatPrice(product.price)}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => addToCart(product, 1, getDefaultCustomization(product))}
                          aria-label={`Ajouter ${product.name} au panier`}
                          className="mt-2 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#47d7c6] text-slate-950 transition hover:bg-emerald-300 focus:outline-none focus:ring-2 focus:ring-[#47d7c6] focus:ring-offset-2 dark:focus:ring-offset-[#0c1420] sm:mt-3 sm:h-8 sm:w-full sm:gap-2 sm:rounded-xl"
                        >
                          <ShoppingCart size={15} />
                          <span className="hidden text-xs font-bold sm:inline">Ajouter</span>
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              <p className="rounded-xl border border-slate-200 px-4 py-3 text-sm text-slate-500 dark:border-white/10 dark:text-slate-400">
                Découvrez tous les produits de notre catalogue.
              </p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 border-t border-slate-200 bg-white/95 p-4 dark:border-white/10 dark:bg-[#0c1420]/95 sm:px-7 sm:py-5">
          <button
            type="button"
            onClick={dismissMiniCart}
            className="min-h-12 rounded-xl border border-slate-300 px-3 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-white/15 dark:text-slate-200 dark:hover:bg-white/5 sm:px-5"
          >
            Continuer vos achats
          </button>
          <Link
            to="/checkout"
            onClick={dismissMiniCart}
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#47d7c6] px-3 py-3 text-sm font-bold text-slate-950 transition hover:bg-emerald-300 sm:px-5"
          >
            Passer à la caisse
          </Link>
          <Link
            to="/panier"
            onClick={dismissMiniCart}
            className="col-span-2 py-1 text-center text-sm font-semibold text-slate-600 underline decoration-slate-300 underline-offset-4 transition hover:text-emerald-700 dark:text-slate-300 dark:decoration-white/30 dark:hover:text-[#47d7c6]"
          >
            Voir le panier complet
          </Link>
        </div>
      </section>
    </div>
  );
}

export default MiniCartModal;
