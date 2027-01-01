import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ShoppingBag, ShoppingCart } from 'lucide-react';
import { useCart } from '../context/CartContext';
import {
  getDefaultProductCustomization,
  getProductRecommendationGroups,
} from '../utils/productRecommendations';

const formatPrice = (price) => `${Number(price || 0).toFixed(3)} TND`;

function RecommendationSection({ title, products, onAddToCart }) {
  if (!products.length) {
    return null;
  }

  return (
    <section aria-labelledby={`recommendations-${title}`} className="mt-8 sm:mt-10">
      <h2 id={`recommendations-${title}`} className="text-xl font-bold text-slate-900 dark:text-white sm:text-2xl">
        {title}
      </h2>
      <div
        role="list"
        aria-label={`Liste de ${title.toLowerCase()}`}
        className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-5"
      >
        {products.map((product) => {
          const image = product.image || product.image_url || product.images?.[0] || '';

          return (
            <article
              key={product.id}
              role="listitem"
              className="flex min-w-0 flex-col overflow-hidden rounded-xl border border-slate-200 bg-white/80 shadow-sm transition hover:-translate-y-1 hover:shadow-lg dark:border-white/10 dark:bg-[#0c1420]/80"
            >
              <Link
                to={`/produit/${product.id}`}
                aria-label={`Voir ${product.name}`}
                className="flex h-[132px] items-center justify-center overflow-hidden bg-slate-50 dark:bg-slate-950/60 sm:h-[150px] lg:h-[168px]"
              >
                {image ? (
                  <img
                    src={image}
                    alt={product.name}
                    width="400"
                    height="300"
                    sizes="(max-width: 767px) 50vw, (max-width: 1023px) 33vw, 20vw"
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-contain transition-transform duration-300 hover:scale-105"
                  />
                ) : (
                  <ShoppingBag size={32} className="text-slate-400" aria-hidden="true" />
                )}
              </Link>

              <div className="flex flex-1 flex-col p-3">
                <Link
                  to={`/produit/${product.id}`}
                  className="line-clamp-2 min-h-[2.5rem] text-sm font-semibold text-slate-900 transition-colors hover:text-[#0f766e] dark:text-white dark:hover:text-[#47d7c6]"
                >
                  {product.name}
                </Link>
                <div className="mt-auto flex items-center justify-between gap-2 pt-3">
                  <span className="text-sm font-bold text-slate-900 dark:text-[#47d7c6]">
                    {formatPrice(product.price)}
                  </span>
                  <button
                    type="button"
                    onClick={() => onAddToCart(product)}
                    aria-label={`Ajouter ${product.name} au panier`}
                    className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#47d7c6] text-xs font-bold text-slate-950 transition hover:bg-emerald-300 focus:outline-none focus:ring-2 focus:ring-[#47d7c6] focus:ring-offset-2 dark:focus:ring-offset-[#0c1420]"
                  >
                    <ShoppingCart size={15} />
                    <span className="sr-only">Ajouter</span>
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}

export default function ProductRecommendations({ product, catalog }) {
  const { addToCart } = useCart();
  const groups = useMemo(
    () => getProductRecommendationGroups(product, catalog, 5),
    [product, catalog]
  );

  if (!groups.complementary.length && !groups.similar.length && !groups.popular.length) {
    return null;
  }

  const handleAddToCart = (recommendedProduct) => {
    addToCart(recommendedProduct, 1, getDefaultProductCustomization(recommendedProduct));
  };

  return (
    <div className="mt-10 border-t border-slate-200 pt-7 dark:border-white/10 sm:mt-12 sm:pt-8">
      <RecommendationSection
        title="Produits complémentaires"
        products={groups.complementary}
        onAddToCart={handleAddToCart}
      />
      <RecommendationSection
        title="Produits similaires"
        products={groups.similar}
        onAddToCart={handleAddToCart}
      />
      <RecommendationSection
        title="Vous pourriez aussi aimer"
        products={groups.popular}
        onAddToCart={handleAddToCart}
      />
    </div>
  );
}
