import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { productApi } from '@/lib/api';
import { ArrowRight, Search, Filter } from 'lucide-react';

export default function Products() {
  const [products, setProducts] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [categories, setCategories] = useState([]);
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    productApi.categories().then(r => setCategories(Array.isArray(r?.data?.categories) ? r.data.categories : [])).catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true);
    const params = {};
    if (search) params.search = search;
    if (category) params.category = category;
    setLoadError(false);
    productApi.list(params)
      .then(r => {
        const list = Array.isArray(r?.data?.products) ? r.data.products : null;
        if (!list) throw new Error('Unexpected catalog response');
        setProducts(list);
        setTotal(Number(r.data.total) || list.length);
      })
      .catch(() => { setProducts([]); setTotal(0); setLoadError(true); })
      .finally(() => setLoading(false));
  }, [search, category]);

  return (
    <main className="pt-20 min-h-screen" data-testid="products-page">
      {/* Header */}
      <section className="py-16 px-6 border-b border-border/40">
        <div className="max-w-7xl mx-auto">
          <h1 className="font-heading text-4xl md:text-6xl font-bold mb-4">Product Catalog</h1>
          <p className="text-muted-foreground max-w-lg mb-8">
            {total} SKUs across microfiber, bamboo, and premium cotton. All prices server-side calculated with tier breakpoints.
          </p>
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search by SKU, name, or material..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="w-full bg-[#18181B] border border-border/40 pl-10 pr-4 py-3 text-sm font-mono text-foreground placeholder:text-muted-foreground focus:border-primary/50 focus:outline-none transition-colors"
                data-testid="product-search"
              />
            </div>
            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-muted-foreground" />
              <select
                value={category}
                onChange={e => setCategory(e.target.value)}
                className="bg-[#18181B] border border-border/40 px-4 py-3 text-sm font-mono text-foreground focus:border-primary/50 focus:outline-none transition-colors appearance-none cursor-pointer"
                data-testid="category-filter"
              >
                <option value="">All Materials</option>
                {categories.map(c => (
                  <option key={c} value={c}>{c.charAt(0).toUpperCase() + c.slice(1)}</option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </section>

      {/* Product Grid */}
      <section className="py-12 px-6">
        <div className="max-w-7xl mx-auto">
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1,2,3,4,5,6].map(i => (
                <div key={i} className="bg-[#18181B] border border-border/40 h-80 animate-pulse" />
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="text-center py-24">
              <p className="text-muted-foreground">
                {loadError
                  ? "We couldn't load the catalog right now. Please refresh, or contact us for a quote."
                  : 'No products found matching your criteria.'}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {products.map(product => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </section>
    </main>
  );
}

function ProductCard({ product }) {
  const lowestPrice = product.tier_pricing?.length > 0
    ? product.tier_pricing[product.tier_pricing.length - 1]
    : null;
  const startPrice = product.tier_pricing?.length > 1
    ? product.tier_pricing[1]
    : product.tier_pricing?.[0];

  return (
    <Link
      to={`/products/${product.handle || product.id}`}
      className="group bg-[#18181B] border border-border/40 hover:border-primary/40 transition-all duration-300 overflow-hidden flex flex-col"
      data-testid={`product-card-${product.sku}`}
    >
      {/* Image */}
      <div className="relative h-48 bg-[#27272A] overflow-hidden">
        {product.images?.[0] && (
          <img src={product.images[0]} alt={product.title} className="w-full h-full object-cover opacity-60 group-hover:opacity-80 transition-opacity duration-300" />
        )}
        <div className="absolute top-3 left-3">
          <span className="font-mono text-[10px] uppercase tracking-wider bg-primary/90 text-white px-2 py-1">
            {product.category}
          </span>
        </div>
        <div className="absolute top-3 right-3">
          <span className="font-mono text-[10px] text-muted-foreground bg-[#09090B]/80 px-2 py-1">
            {product.sku}
          </span>
        </div>
      </div>

      {/* Content */}
      <div className="p-6 flex-1 flex flex-col">
        <h3 className="font-heading text-lg font-bold mb-2 group-hover:text-primary transition-colors">{product.title}</h3>
        
        <div className="flex flex-wrap gap-2 mb-4">
          <span className="font-mono text-[10px] text-muted-foreground border border-border/40 px-2 py-0.5">
            {product.specifications?.gsm} GSM
          </span>
          <span className="font-mono text-[10px] text-muted-foreground border border-border/40 px-2 py-0.5">
            {product.specifications?.size_inches}
          </span>
          <span className="font-mono text-[10px] text-muted-foreground border border-border/40 px-2 py-0.5">
            {product.specifications?.weave_type}
          </span>
        </div>

        <p className="text-xs text-muted-foreground mb-4 line-clamp-2 leading-relaxed flex-1">
          {product.description}
        </p>

        {/* Pricing */}
        <div className="border-t border-border/40 pt-4 mt-auto">
          <div className="flex items-end justify-between">
            <div>
              <p className="font-mono text-xs text-muted-foreground">From</p>
              <p className="font-mono text-xl font-bold text-primary">
                ${startPrice?.price?.toFixed(2)}
                <span className="text-xs text-muted-foreground font-normal ml-1">/{startPrice?.label}</span>
              </p>
            </div>
            {lowestPrice && (
              <div className="text-right">
                <p className="font-mono text-xs text-muted-foreground">As low as</p>
                <p className="font-mono text-sm text-foreground">${lowestPrice.price?.toFixed(2)}/{lowestPrice.label}</p>
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between mt-4">
          <span className="font-mono text-[10px] text-muted-foreground">MOQ: {product.moq}</span>
          <ArrowRight className="w-4 h-4 text-muted-foreground group-hover:text-primary group-hover:translate-x-1 transition-all duration-200" />
        </div>
      </div>
    </Link>
  );
}
