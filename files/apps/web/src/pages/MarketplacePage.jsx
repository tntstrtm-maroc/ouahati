import React, { useState, useEffect } from 'react';
import { Helmet } from 'react-helmet';
import { useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Search, ShoppingCart, Plus, Star, MapPin, Tag, Leaf, Settings, Box, Grape } from 'lucide-react';
import Header from '@/components/Header.jsx';
import { db } from '@/lib/firebaseClient.js';
import { collection, getDocs } from 'firebase/firestore';
import { useSettings } from '@/contexts/SettingsContext.jsx';
import { useToast } from '@/hooks/use-toast';
import { getProductImageUrl, sortProductsByDate } from '@/lib/productUtils.js';

const MarketplacePage = () => {
  const { t, language } = useSettings();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  const fetchProducts = async () => {
    try {
      setLoading(true);
      const querySnapshot = await getDocs(collection(db, 'products'));
      const productsData = querySnapshot.docs.map((d) => ({
        id: d.id,
        ...d.data(),
      }));
      setProducts(sortProductsByDate(productsData));
    } catch (error) {
      console.error('Error fetching products:', error);
      toast({
        title: 'خطأ',
        description: 'فشل في تحميل المنتجات',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  const matchesSearch = (p) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.trim().toLowerCase();
    return (
      p.name?.toLowerCase().includes(q) ||
      p.category?.toLowerCase().includes(q) ||
      p.location?.toLowerCase().includes(q)
    );
  };

  const visibleProducts = products.filter(matchesSearch);
  const farmerProducts = visibleProducts.filter((p) => p.sellerType === 'farmer');
  const wahatiProducts = visibleProducts.filter((p) => p.sellerType === 'wahati');

  // Static recommendations for now, or filter from products
  const recommendations = visibleProducts.slice(0, 3);

  const categories = [
    { id: '1', name: t('marketplace.categories.fruit_veg'), icon: <Grape className="w-8 h-8 text-[#007800]" /> },
    { id: '2', name: t('marketplace.categories.equipment'), icon: <Settings className="w-8 h-8 text-[#007800]" /> },
    { id: '3', name: t('marketplace.categories.fertilizers'), icon: <Leaf className="w-8 h-8 text-[#007800]" /> },
    { id: '4', name: t('marketplace.categories.sensors'), icon: <Box className="w-8 h-8 text-[#007800]" /> },
  ];

  return (
    <>
      <Helmet>
        <title>{t('header.marketplace')} - {t('common.app_name')}</title>
      </Helmet>

      <div className="min-h-screen bg-background text-foreground pb-20 md:pb-0 font-cairo" dir={language === 'ar' ? 'rtl' : 'ltr'}>
        <Header />

        {/* 1. HEADER (Marketplace specific) */}
        <div className="bg-card sticky top-20 z-40 shadow-sm px-4 py-3 flex items-center justify-between gap-4 border-b border-border">
          <div className="relative flex-1">
            <Search className="absolute end-3 top-1/2 -translate-y-1/2 text-muted-foreground w-5 h-5" />
            <input 
              type="text" 
              placeholder={t('marketplace.search_placeholder')}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-muted border-none rounded-full py-2 pr-10 pl-4 outline-none focus:ring-2 focus:ring-[var(--green-mid)]/20 text-foreground placeholder-muted-foreground"
            />
          </div>
          <button className="relative p-2 bg-muted rounded-full text-foreground hover:bg-secondary transition-colors">
            <ShoppingCart className="w-6 h-6" />
            <span className="absolute -top-1 -right-1 bg-[var(--green-mid)] text-white text-[10px] w-4 h-4 flex items-center justify-center rounded-full font-bold">0</span>
          </button>
        </div>

        <div className="container mx-auto px-4 py-6 space-y-8">

          {/* 5. CATEGORIES */}
          <section>
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-bold text-foreground">{t('marketplace.categories_title')}</h2>
            </div>
            <div className="grid grid-cols-4 gap-2 text-center">
              {categories.map(cat => (
                <div key={cat.id} className="flex flex-col items-center gap-2 cursor-pointer hover:-translate-y-1 transition-transform">
                  <div className="w-16 h-16 bg-card rounded-2xl shadow-sm flex items-center justify-center border border-border">
                    {cat.icon}
                  </div>
                  <span className="text-xs font-bold text-muted-foreground">{cat.name}</span>
                </div>
              ))}
            </div>
          </section>

          {/* 2. SMART RECOMMENDATIONS (AI FEATURE) */}
          <section className="bg-muted -mx-4 px-4 py-6 rounded-t-3xl shadow-inner border-t border-border">
            <div className="flex items-center gap-2 mb-4">
               <h2 className="text-xl font-bold text-foreground">{t('marketplace.recommendations')}</h2>
               <span className="bg-[var(--green-mid)]/10 text-[var(--green-mid)] dark:text-green-400 text-xs px-2 py-1 rounded-md font-bold flex items-center gap-1">
                 {t('marketplace.ai_recommended')}
               </span>
            </div>
            <div className="flex overflow-x-auto gap-4 pb-4 hide-scrollbar snap-x">
              {loading ? (
                <p className="text-muted-foreground text-sm">{t('marketplace.loading_recommendations')}</p>
              ) : recommendations.length > 0 ? (
                recommendations.map(item => (
                  <Link to={`/marketplace/product/${item.id}`} key={item.id} className="min-w-[200px] bg-card rounded-2xl p-3 shadow-sm border border-border snap-center hover:bg-accent/50">
                    <div className="aspect-square bg-muted rounded-xl mb-3 overflow-hidden relative">
                       {getProductImageUrl(item) ? (
                         <img src={getProductImageUrl(item)} alt={item.name} className="w-full h-full object-cover" />
                       ) : (
                         <div className="w-full h-full flex items-center justify-center text-muted-foreground">{t('marketplace.no_image')}</div>
                       )}
                    </div>
                    <h3 className="font-bold text-foreground text-sm mb-1 truncate">{item.name}</h3>
                    <p className="text-[var(--green-mid)] dark:text-green-400 font-bold">{item.price} درهم</p>
                  </Link>
                ))
              ) : (
                 <p className="text-sm text-muted-foreground">{t('marketplace.no_products')}</p>
              )}
            </div>
          </section>

          {/* 3. FARMER PRODUCTS SECTION */}
          <section>
            <h2 className="text-xl font-bold text-foreground mb-4">{t('marketplace.farmer_products')}</h2>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
               {farmerProducts.map(product => (
                 <Link to={`/marketplace/product/${product.id}`} key={product.id} className="bg-card rounded-2xl p-3 shadow-sm hover:shadow-md hover:border-muted-foreground/50 transition-all relative border border-border flex flex-col h-full">
                    <span className="absolute top-2 right-2 bg-orange-100 dark:bg-orange-950 text-orange-700 dark:text-orange-400 text-[10px] px-2 py-1 rounded-md font-bold z-10">{t('marketplace.from_farmer')}</span>
                    <div className="aspect-square bg-muted rounded-xl mb-3 overflow-hidden">
                       {getProductImageUrl(product) ? (
                         <img src={getProductImageUrl(product)} alt={product.name} className="w-full h-full object-cover" />
                       ) : (
                         <div className="w-full h-full flex items-center justify-center text-muted-foreground/50">{t('marketplace.product_image')}</div>
                       )}
                    </div>
                    <div className="flex-1 flex flex-col">
                      <h3 className="font-bold text-card-foreground text-sm mb-1 line-clamp-2">{product.name}</h3>
                      <div className="flex items-center gap-1 text-xs text-muted-foreground mb-2">
                         <Star className="w-3 h-3 text-yellow-400 fill-yellow-400" />
                         <span>{product.rating || '4.5'}</span>
                         <span className="mx-1">•</span>
                         <span className="truncate">{product.sellerName}</span>
                      </div>
                      <div className="mt-auto flex items-center justify-between">
                         <span className="text-[var(--green-mid)] dark:text-green-400 font-bold">{product.price} {t('marketplace.price')}</span>
                         <button className="bg-[var(--green-mid)] text-white text-xs px-3 py-1.5 rounded-lg font-bold hover:bg-[var(--green-deep)]">
                           {t('marketplace.contact')}
                         </button>
                      </div>
                    </div>
                 </Link>
               ))}
               {farmerProducts.length === 0 && !loading && (
                 <div className="col-span-2 text-center py-6 text-muted-foreground border border-dashed border-border rounded-xl bg-card">
                   {t('marketplace.no_farmer_products')}
                 </div>
               )}
            </div>
          </section>

          {/* 4. WAHATI STORE (EQUIPMENT) */}
          <section>
            <h2 className="text-xl font-bold text-foreground mb-4">{t('marketplace.equipment_and_tools')}</h2>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
               {wahatiProducts.map(product => (
                 <Link to={`/marketplace/product/${product.id}`} key={product.id} className="bg-card rounded-2xl p-3 shadow-sm hover:shadow-md transition-shadow relative border border-[var(--green-mid)]/30 flex flex-col h-full">
                    <span className="absolute top-2 right-2 bg-[var(--green-mid)]/10 dark:bg-green-950 text-[var(--green-mid)] dark:text-green-400 text-[10px] px-2 py-1 rounded-md font-bold z-10">{t('marketplace.from_wahati')}</span>
                    <div className="aspect-square bg-muted rounded-xl mb-3 overflow-hidden">
                       {getProductImageUrl(product) ? (
                         <img src={getProductImageUrl(product)} alt={product.name} className="w-full h-full object-cover" />
                       ) : (
                         <div className="w-full h-full flex items-center justify-center text-muted-foreground/50">{t('marketplace.product_image')}</div>
                       )}
                    </div>
                    <div className="flex-1 flex flex-col">
                      <h3 className="font-bold text-card-foreground text-sm mb-1">{product.name}</h3>
                      <p className="text-xs text-muted-foreground line-clamp-2 mb-2">{product.description}</p>
                      <div className="mt-auto flex items-center justify-between">
                         <span className="text-[var(--green-mid)] dark:text-green-400 font-bold">{product.price} {t('marketplace.price')}</span>
                         <button className="bg-[var(--green-mid)] text-white text-xs px-3 py-1.5 rounded-lg font-bold hover:bg-[var(--green-deep)]">
                           {t('marketplace.buy_now')}
                         </button>
                      </div>
                    </div>
                 </Link>
               ))}
               {wahatiProducts.length === 0 && !loading && (
                 <div className="col-span-2 text-center py-6 text-muted-foreground border border-dashed border-[var(--green-mid)]/30 rounded-xl bg-[var(--green-mid)]/5">
                   {t('marketplace.equipment_coming_soon')}
                 </div>
               )}
            </div>
          </section>
        </div>

        {/* 7. SELL PRODUCT FEATURE (IMPORTANT) */}
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => navigate('/marketplace/add')}
          className="fixed bottom-24 left-4 md:bottom-8 md:left-8 bg-[var(--green-mid)] text-white shadow-lg shadow-[var(--green-mid)]/30 rounded-full px-5 py-3 flex items-center gap-2 z-50 hover:bg-[var(--green-deep)] transition-colors"
        >
          <Plus className="w-5 h-5" />
          <span className="font-bold">{t('marketplace.add_product')}</span>
        </motion.button>
      </div>
    </>
  );
};

export default MarketplacePage;
