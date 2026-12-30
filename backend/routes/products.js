const express = require('express');
const router = express.Router();
const { Product, ProductVariant, Category } = require('../models');
const authMiddleware = require('../utils/auth');

const CATALOG_CACHE_TTL_MS = 30_000;
let catalogCache;
let catalogCacheExpiresAt = 0;
let catalogRequest;
let catalogGeneration = 0;

const parseImages = (value, fallback = []) => {
  if (Array.isArray(value)) {
    return value.map((entry) => String(entry).trim()).filter(Boolean);
  }

  if (typeof value === 'string' && value.trim()) {
    try {
      const parsed = JSON.parse(value);

      if (Array.isArray(parsed)) {
        return parsed.map((entry) => String(entry).trim()).filter(Boolean);
      }
    } catch (error) {
      return [value.trim()];
    }

    return [value.trim()];
  }

  return fallback;
};

const serializeProduct = (product) => {
  const plainProduct = product.get({ plain: true });
  const fallbackImages = plainProduct.image_url ? [plainProduct.image_url] : [];
  const images = parseImages(plainProduct.images, fallbackImages);
  const colors = parseImages(plainProduct.colors, []);
  const materials = parseImages(plainProduct.materials, []);

  return {
    ...plainProduct,
    images,
    colors,
    materials,
    image_url: plainProduct.image_url || images[0] || null,
  };
};

const buildProductData = (body, existingImages = []) => {
  const incomingImages = parseImages(body.images);
  const manualPrimaryImage = typeof body.image_url === 'string' ? body.image_url.trim() : '';
  const images = incomingImages.length > 0 ? incomingImages : existingImages;
  const primaryImage = manualPrimaryImage || images[0] || null;

  return {
    name: body.name?.trim(),
    description: body.description?.trim() ?? '',
    price: Number(body.price),
    original_price: body.original_price ? Number(body.original_price) : null,
    stock: Number.isFinite(Number(body.stock)) ? Number(body.stock) : 0,
    category_id: body.category_id || null,
    image_url: primaryImage,
    images: JSON.stringify(images.length > 0 ? images : primaryImage ? [primaryImage] : []),
    model3d: body.model3d || null,
    colors: JSON.stringify(Array.isArray(body.colors) ? body.colors : []),
    materials: JSON.stringify(Array.isArray(body.materials) ? body.materials : []),
    customizableParts: Number(body.customizableParts) || 1,
    dimensions: body.dimensions || null,
    weight: body.weight || null,
  };
};

const invalidateCatalogCache = () => {
  catalogGeneration += 1;
  catalogCache = undefined;
  catalogCacheExpiresAt = 0;
  catalogRequest = undefined;
};

const loadCatalog = async () => {
  if (catalogCache && Date.now() < catalogCacheExpiresAt) {
    return { products: catalogCache, cacheHit: true };
  }

  if (!catalogRequest) {
    const generation = catalogGeneration;
    let pendingRequest;
    pendingRequest = (async () => {
      const databaseStartedAt = process.hrtime.bigint();
      const products = await Product.findAll({
        include: [{ model: Category, attributes: ['name'] }]
      });
      const databaseDuration = Number(process.hrtime.bigint() - databaseStartedAt) / 1e6;
      const serializationStartedAt = process.hrtime.bigint();
      const serializedProducts = products.map(serializeProduct);
      const serializationDuration = Number(process.hrtime.bigint() - serializationStartedAt) / 1e6;

      if (generation === catalogGeneration) {
        catalogCache = serializedProducts;
        catalogCacheExpiresAt = Date.now() + CATALOG_CACHE_TTL_MS;
      }

      return {
        products: serializedProducts,
        cacheHit: false,
        databaseDuration,
        serializationDuration,
      };
    })().finally(() => {
      if (catalogRequest === pendingRequest) {
        catalogRequest = undefined;
      }
    });
    catalogRequest = pendingRequest;
  }

  return catalogRequest;
};

// GET all products (catalogue)
router.get('/', async (req, res) => {
  try {
    const catalog = await loadCatalog();
    res.set('Cache-Control', 'public, max-age=30, s-maxage=30, stale-while-revalidate=60');
    res.set(
      'Server-Timing',
      catalog.cacheHit
        ? 'catalog-cache;desc="hit"'
        : `db;dur=${catalog.databaseDuration.toFixed(1)}, serialize;dur=${catalog.serializationDuration.toFixed(1)}`
    );
    res.json(catalog.products);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET single product by ID
router.get('/:id', async (req, res) => {
  try {
    const product = await Product.findByPk(req.params.id, {
      include: [
        { model: Category, attributes: ['name'] },
        { model: ProductVariant, as: 'variants' }
      ]
    });
    if (!product) return res.status(404).json({ message: 'Product not found' });
    res.json(serializeProduct(product));
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST new product (for Admin)
router.post('/', authMiddleware, async (req, res) => {
  try {
    const productData = buildProductData(req.body);
    if (!productData.name || !Number.isFinite(productData.price)) {
      return res.status(400).json({ error: 'Product name and price are required' });
    }

    const product = await Product.create(productData, {
      include: [{ model: ProductVariant, as: 'variants' }]
    });
    invalidateCatalogCache();

    const createdProduct = await Product.findByPk(product.id, {
      include: [
        { model: Category, attributes: ['name'] },
        { model: ProductVariant, as: 'variants' }
      ]
    });

    res.status(201).json(serializeProduct(createdProduct ?? product));
  } catch (error) {
    console.error('POST Error details:');
    console.error('req.body:', req.body);
    console.error('error message:', error.message);
    res.status(400).json({ error: error.message });
  }
});

// PUT update product (for Admin)
router.put('/:id', authMiddleware, async (req, res) => {
  try {
    const product = await Product.findByPk(req.params.id);
    if (!product) return res.status(404).json({ message: 'Product not found' });

    const existingImages = parseImages(product.getDataValue('images'), product.getDataValue('image_url') ? [product.getDataValue('image_url')] : []);
    const productData = buildProductData(req.body, existingImages);

    if (!productData.name || !Number.isFinite(productData.price)) {
      return res.status(400).json({ error: 'Product name and price are required' });
    }

    await product.update(productData);
    invalidateCatalogCache();

    const updatedProduct = await Product.findByPk(product.id, {
      include: [
        { model: Category, attributes: ['name'] },
        { model: ProductVariant, as: 'variants' }
      ]
    });

    res.json(serializeProduct(updatedProduct ?? product));
  } catch (error) {
    console.error('PUT Error:', error);
    res.status(400).json({ error: error.message });
  }
});

// DELETE product (for Admin)
router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    const product = await Product.findByPk(req.params.id);
    if (!product) return res.status(404).json({ message: 'Product not found' });

    await product.destroy();
    invalidateCatalogCache();
    res.status(204).send();
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

module.exports = router;
