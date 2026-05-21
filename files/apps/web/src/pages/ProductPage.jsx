import React, { useState, useEffect } from 'react';
import { Helmet } from 'react-helmet';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { MessageCircle, Star, MapPin, Store, ShieldCheck, Loader2, ArrowRight, ShoppingCart } from 'lucide-react';
import { db } from '@/lib/firebaseClient.js';
import { doc, getDoc } from 'firebase/firestore';
import { useSettings } from '@/contexts/SettingsContext.jsx';
import { getProductImageUrl } from '@/lib/productUtils.js';
import { getDir, isRtl } from '@/lib/i18nUtils.js';

const ProductPage = () => {
  const { t, language } = useSettings();
  const { id } = useParams();
  const navigate = useNavigate();
  const dir = getDir(language);

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchProduct = async () => {
      try {
        const docRef = doc(db, 'products', id);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          setProduct({ id: docSnap.id, ...docSnap.data() });
        }
      } catch (error) {
        console.error('Error fetching product:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchProduct();
  }, [id]);

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-[var(--green-mid)] animate-spin" />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center font-cairo text-center p-4" dir={dir}>
        <h2 className="text-xl font-bold text-foreground mb-2">{t('product.not_found')}</h2>
        <button onClick={() => navigate('/marketplace')} className="text-[var(--green-mid)] font-bold">
          {t('product.back_market')}
        </button>
      </div>
    );
  }

  const isFarmer = product.sellerType === 'farmer';
  const productImage = getProductImageUrl(product);
  const badgePos = isRtl(language) ? 'right-4' : 'left-4';

  return (
    <>
      <Helmet>
        <title>{product.name} - {t('header.marketplace')}</title>
      </Helmet>

      <div className="min-h-screen bg-background pb-24 font-cairo" dir={dir}>
        <div className="fixed top-0 left-0 right-0 z-40 p-4 flex justify-between items-center bg-gradient-to-b from-black/50 to-transparent">
          <button onClick={() => navigate(-1)} className="p-2 bg-black/40 backdrop-blur-md rounded-full text-white hover:bg-black/60 transition-colors">
            <ArrowRight className={`w-6 h-6 ${isRtl(language) ? '' : 'rotate-180'}`} />
          </button>
          <button className="relative p-2 bg-black/40 backdrop-blur-md rounded-full text-white hover:bg-black/60 transition-colors">
            <ShoppingCart className="w-6 h-6" />
            <span className="absolute -top-1 -right-1 bg-[var(--green-mid)] text-white text-[10px] w-4 h-4 flex items-center justify-center rounded-full font-bold">0</span>
          </button>
        </div>

        <div className="w-full h-[40vh] bg-muted relative">
          {productImage ? (
            <img src={productImage} alt={product.name} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-muted-foreground">{t('product.no_image')}</div>
          )}

          <div className={`absolute bottom-4 ${badgePos} flex gap-2`}>
            <span className={`px-3 py-1 rounded-full text-xs font-bold shadow-sm flex items-center gap-1 ${isFarmer ? 'bg-orange-100 text-orange-700' : 'bg-[var(--green-mid)] text-white backdrop-blur-sm'}`}>
              {isFarmer ? <Store className="w-3 h-3" /> : <ShieldCheck className="w-3 h-3" />}
              {isFarmer ? t('product.from_farmer') : t('product.from_wahati')}
            </span>
            {product.category && (
              <span className="bg-card/90 backdrop-blur-sm text-foreground px-3 py-1 rounded-full text-xs font-bold shadow-sm">
                {product.category}
              </span>
            )}
          </div>
        </div>

        <div className="container mx-auto px-4 py-6 -mt-4 relative z-10">
          <div className="bg-card rounded-3xl p-6 shadow-sm border border-border mb-4">
            <h1 className="text-2xl font-bold text-card-foreground leading-tight">{product.name}</h1>

            <div className="flex items-center gap-4 text-sm text-muted-foreground mb-4 pb-4 border-b border-border mt-2">
              {product.rating > 0 && (
                <div className="flex items-center gap-1">
                  <Star className="w-4 h-4 text-yellow-400 fill-yellow-400" />
                  <span className="font-bold text-card-foreground">{product.rating}</span>
                </div>
              )}
              {product.location && (
                <div className="flex items-center gap-1">
                  <MapPin className="w-4 h-4" />
                  <span>{product.location}</span>
                </div>
              )}
              {product.quantity && (
                <div className="flex items-center gap-1">
                  <span className="bg-muted px-2 py-0.5 rounded text-xs text-muted-foreground border border-border">
                    {t('product.quantity_label')}: {product.quantity}
                  </span>
                </div>
              )}
            </div>

            <div className="mb-2">
              <span className="text-3xl font-bold text-[var(--green-mid)]">{product.price}</span>
              <span className={`text-muted-foreground text-sm ${isRtl(language) ? 'mr-2' : 'ml-2'}`}>{t('common.currency')}</span>
            </div>
          </div>

          {isFarmer && (
            <Link to={`/marketplace/seller/${product.sellerId}`} className="bg-card rounded-2xl p-4 shadow-sm border border-border mb-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-muted rounded-full flex items-center justify-center text-[var(--green-mid)] font-bold text-lg border border-border">
                  {product.sellerName ? product.sellerName.charAt(0) : t('common.farmer').charAt(0)}
                </div>
                <div>
                  <h3 className="font-bold text-card-foreground">{product.sellerName || t('common.farmer')}</h3>
                  <p className="text-xs text-muted-foreground">{t('product.verified_farmer')}</p>
                </div>
              </div>
              <ArrowRight className={`w-5 h-5 text-muted-foreground ${isRtl(language) ? 'rotate-180' : ''}`} />
            </Link>
          )}

          <div className="bg-card rounded-3xl p-6 shadow-sm border border-border mb-4">
            <h3 className="font-bold text-card-foreground mb-3">{t('product.description_title')}</h3>
            <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-wrap">
              {product.description || t('product.no_description')}
            </p>
          </div>
        </div>

        <div className="fixed bottom-0 left-0 right-0 bg-card border-t border-border p-4 pb-safe z-40 shadow-[0_-4px_20px_rgba(0,0,0,0.3)] dark:shadow-none">
          <div className="container mx-auto flex gap-3 max-w-2xl">
            <button className="flex-1 bg-card border-2 border-[var(--green-mid)] text-[var(--green-mid)] py-3.5 rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-muted transition-colors">
              <ShoppingCart className="w-5 h-5" />
              {t('product.add_to_cart')}
            </button>
            {isFarmer ? (
              <button className="flex-1 bg-[var(--green-mid)] text-white py-3.5 rounded-xl font-bold flex items-center justify-center gap-2 shadow-md hover:bg-[var(--green-deep)] transition-colors">
                <MessageCircle className="w-5 h-5" />
                {t('product.contact_seller')}
              </button>
            ) : (
              <button className="flex-1 bg-[var(--green-mid)] text-white py-3.5 rounded-xl font-bold flex items-center justify-center shadow-md hover:bg-[var(--green-deep)] transition-colors">
                {t('product.buy_now')}
              </button>
            )}
          </div>
        </div>
      </div>
    </>
  );
};

export default ProductPage;
