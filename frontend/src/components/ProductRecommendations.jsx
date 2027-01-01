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
    <section aria-labelledby={`recommendations-${title}`} className="mt-10 sm:mt-12">
      <h2 id={`recommendations-${title}`} className="text-xl font-bold text-slate-900 dark:text-white sm:text-2xl">
        {title}
      </h2>
      <div
        role="list"
        aria-label={`Carrousel de ${title.toLowerCase()}`}
        className="mt-5 flex snap-x snap-mandatory gap-4 overflow-x-auto overscroll-x-contain pb-3 md:grid md:grid-cols-3 md:overflow-visible lg:grid-cols-4"
      >
        {products.map((product) => {
          const image = product.image || product.image_url || product.images?.[0] || '';

          return (
            <article
              key={product.id}
              role="listitem"
              className="flex min-w-[78%] snap-start flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white/80 shadow-sm transition hover:-translate-y-1 hover:shadow-lg dark:border-white/10 dark:bg-[#0c1420]/80 sm:min-w-[44%] md:min-w-0"
            >
              <Link
                to={`/produit/${product.id}`}
                aria-label={`Voir ${product.name}`}
                className="flex aspect-[4/3] items-center justify-center overflow-hidden bg-slate-50 dark:bg-slate-950/60"
              >
                {image ? (
                  <img
                    src={image}
                    alt={product.name}
                    width="400"
                    height="300"
                    sizes="(max-width: 640px) 78vw, (max-width: 1024px) 44vw, 25vw"
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-contain transition-transform duration-300 hover:scale-105"
                  />
                ) : (
                  <ShoppingBag size={32} className="text-slate-400" aria-hidden="true" />
                )}
              </Link>

              <div className="flex flex-1 flex-col p-4">
                <Link
                  to={`/produit/${product.id}`}
                  className="line-clamp-2 min-h-10 text-sm font-semibold text-slate-900 transition-colors hover:text-[#0f766e] dark:text-white dark:hover:text-[#47d7c6]"
                >
                  {product.name}
                </Link>
                <div className="mt-auto flex items-center justify-between gap-3 pt-4">
                  <span className="text-sm font-bold text-slate-900 dark:text-[#47d7c6]">
                    {formatPrice(product.price)}
                  </span>
                  <button
                    type="button"
                    onClick={() => onAddToCart(product)}
                    aria-label={`Ajouter ${product.name} au panier`}
                    className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-[#47d7c6] px-3 text-xs font-bold text-slate-950 transition hover:bg-emerald-300 focus:outline-none focus:ring-2 focus:ring-[#47d7c6] focus:ring-offset-2 dark:focus:ring-offset-[#0c1420]"
                  >
                    <ShoppingCart size={15} />
                    <span>Ajouter</span>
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
    () => getProductRecommendationGroups(product, catalog),
    [product, catalog]
  );

  if (!groups.complementary.length && !groups.similar.length && !groups.popular.length) {
    return null;
  }

  const handleAddToCart = (recommendedProduct) => {
    addToCart(recommendedProduct, 1, getDefaultProductCustomization(recommendedProduct));
  };

  return (
    <div className="mt-12 border-t border-slate-200 pt-8 dark:border-white/10 sm:mt-16 sm:pt-10">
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
