import { normalizeText, parseProductColor, products as fallbackProducts } from './products';

const RELATION_FIELDS = [
  'complementaryProducts',
  'complementary_products',
  'complementaryProductIds',
  'complementary_product_ids',
  'relatedProducts',
  'related_products',
];

const getRelatedProducts = (product) => RELATION_FIELDS.flatMap((field) => {
  const related = product?.[field];
  return Array.isArray(related) ? related : related ? [related] : [];
});

export const getProductPopularityScore = (product) => [
  product.salesCount,
  product.sales_count,
  product.soldCount,
  product.sold_count,
  product.ordersCount,
  product.orders_count,
  product.popularity,
  product.rating,
].reduce((score, value) => score + (Number(value) || 0), 0);

const deduplicateProducts = (productList) => {
  const seenIds = new Set();
  const seenNames = new Set();

  return productList.filter((product) => {
    const id = product?.id === undefined || product?.id === null ? '' : String(product.id);
    const name = normalizeText(product?.name);
    if ((id && seenIds.has(id)) || (name && seenNames.has(name))) {
      return false;
    }

    if (id) seenIds.add(id);
    if (name) seenNames.add(name);
    return Boolean(id || name);
  });
};

const getProductKeywords = (product) => {
  const features = Array.isArray(product.features) ? product.features.join(' ') : '';
  const tags = Array.isArray(product.tags) ? product.tags.join(' ') : String(product.tags || '');
  const usage = [product.usage, product.useCase, product.use_case].filter(Boolean).join(' ');
  const text = normalizeText([product.name, features, tags, usage].join(' '));
  const stopWords = new Set(['avec', 'dans', 'pour', 'sur', 'une', 'des', 'les', 'the', 'with', 'and']);

  return new Set(text.split(/\s+/).filter((word) => word.length > 2 && !stopWords.has(word)));
};

const getKeywordOverlap = (firstProduct, secondProduct) => {
  const firstKeywords = getProductKeywords(firstProduct);
  const secondKeywords = getProductKeywords(secondProduct);
  let overlap = 0;

  firstKeywords.forEach((keyword) => {
    if (secondKeywords.has(keyword)) overlap += 1;
  });
  return overlap;
};

export const getProductRecommendationGroups = (product, catalog = [], limit = 4) => {
  if (!product) {
    return { complementary: [], similar: [], popular: [] };
  }

  const relatedProducts = getRelatedProducts(product);
  const relatedIds = new Set(
    relatedProducts
      .map((related) => (typeof related === 'object' ? related?.id : related))
      .filter((id) => id !== undefined && id !== null)
      .map(String)
  );
  const productId = String(product.id);
  const productName = normalizeText(product.name);
  const availableProducts = deduplicateProducts([
    ...catalog,
    ...relatedProducts.filter((related) => typeof related === 'object' && related?.id),
    ...fallbackProducts,
  ]).filter((candidate) => (
    String(candidate.id) !== productId && normalizeText(candidate.name) !== productName
  ));

  const complementary = availableProducts
    .filter((candidate) => relatedIds.has(String(candidate.id)))
    .slice(0, limit);
  const selectedIds = new Set(complementary.map((candidate) => String(candidate.id)));
  const remainingProducts = availableProducts.filter((candidate) => !selectedIds.has(String(candidate.id)));
  const category = normalizeText(product.category);
  const sameCategory = category
    ? remainingProducts.filter((candidate) => normalizeText(candidate.category) === category)
    : [];
  const keywordMatches = remainingProducts
    .map((candidate) => ({ candidate, overlap: getKeywordOverlap(product, candidate) }))
    .filter(({ overlap }) => overlap > 0)
    .sort((first, second) => (
      second.overlap - first.overlap ||
      getProductPopularityScore(second.candidate) - getProductPopularityScore(first.candidate)
    ))
    .map(({ candidate }) => candidate);
  const similar = (
    sameCategory.length
      ? sameCategory.sort((first, second) => getProductPopularityScore(second) - getProductPopularityScore(first))
      : keywordMatches
  ).slice(0, limit);
  similar.forEach((candidate) => selectedIds.add(String(candidate.id)));

  const popular = remainingProducts
    .filter((candidate) => !selectedIds.has(String(candidate.id)))
    .sort((first, second) => getProductPopularityScore(second) - getProductPopularityScore(first))
    .slice(0, limit);

  return { complementary, similar, popular };
};

export const getDefaultProductCustomization = (product) => {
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
