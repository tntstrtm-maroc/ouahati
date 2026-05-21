import React, { useState, useEffect } from 'react';
import { Helmet } from 'react-helmet';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ArrowRight, Star, MapPin, Grid, MessageCircle, User } from 'lucide-react';
import { db } from '@/lib/firebaseClient.js';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { useSettings } from '@/contexts/SettingsContext.jsx';
import { getProductImageUrl, sortProductsByDate } from '@/lib/productUtils.js';

const SellerProfilePage = () => {
  const { language } = useSettings();
  const { id } = useParams();
  const navigate = useNavigate();
  
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sellerName, setSellerName] = useState('فلاح');

  useEffect(() => {
    const fetchSellerProducts = async () => {
      try {
        const q = query(
          collection(db, 'products'),
          where('sellerId', '==', id)
        );
        const querySnapshot = await getDocs(q);
        const productsData = querySnapshot.docs.map((d) => ({
          id: d.id,
          ...d.data(),
        }));

        setProducts(sortProductsByDate(productsData));
        if (productsData.length > 0) {
           setSellerName(productsData[0].sellerName || 'فلاح');
        }
      } catch (error) {
        console.error("Error fetching seller products:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchSellerProducts();
  }, [id]);

  return (
    <>
      <Helmet>
        <title>حساب البائع - {sellerName}</title>
      </Helmet>

      <div className="min-h-screen bg-background pb-10 font-cairo" dir={language === 'ar' ? 'rtl' : 'ltr'}>
        {/* Header */}
        <div className="bg-card sticky top-0 z-40 shadow-sm px-4 py-4 flex items-center justify-between border-b border-border">
          <button onClick={() => navigate(-1)} className="p-2 -ml-2 text-muted-foreground hover:text-foreground transition-colors">
            <ArrowRight className="w-6 h-6" />
          </button>
          <h1 className="text-xl font-bold text-card-foreground">حساب البائع</h1>
          <div className="w-8"></div>
        </div>

        {/* Profile Card */}
        <div className="bg-card border-b border-border pt-6 pb-8 px-4 text-center">
          <div className="w-24 h-24 bg-gradient-to-br from-[var(--green-deep)] to-[var(--green-mid)] rounded-full mx-auto flex items-center justify-center text-white text-3xl font-bold mb-4 shadow-lg ring-4 ring-[var(--green-mid)]/10">
            {sellerName ? sellerName.charAt(0) : <User className="w-10 h-10" />}
          </div>
          <h2 className="text-2xl font-bold text-card-foreground mb-1">{sellerName}</h2>
          
          <div className="flex items-center justify-center gap-4 text-sm text-muted-foreground mb-6">
            {products.length > 0 && products[0].location && (
               <div className="flex items-center gap-1">
                 <MapPin className="w-4 h-4 text-[#007800]" />
                 <span>{products[0].location}</span>
               </div>
            )}
            <div className="flex items-center gap-1">
              <Star className="w-4 h-4 text-yellow-400 fill-yellow-400" />
              <span className="font-bold text-card-foreground">4.8</span>
              <span className="text-xs text-muted-foreground">(24 تقييم)</span>
            </div>
          </div>

          <button className="bg-muted text-[var(--green-mid)] border border-[var(--green-mid)]/20 py-2.5 px-6 rounded-full font-bold inline-flex items-center gap-2 hover:bg-muted/80 transition-colors">
             <MessageCircle className="w-5 h-5" />
             تواصل الآن
          </button>
        </div>

        <div className="container mx-auto px-4 py-6">
           <div className="flex items-center gap-2 mb-4">
             <Grid className="w-5 h-5 text-[var(--green-mid)]" />
             <h3 className="text-lg font-bold text-foreground">منتجات البائع ({products.length})</h3>
           </div>

           {loading ? (
             <div className="text-center py-10 text-muted-foreground">جاري التحميل...</div>
           ) : products.length > 0 ? (
             <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
               {products.map(product => (
                 <Link to={`/marketplace/product/${product.id}`} key={product.id} className="bg-card rounded-2xl p-3 shadow-sm hover:shadow-md transition-shadow border border-border flex flex-col h-full">
                    <div className="aspect-square bg-muted rounded-xl mb-3 overflow-hidden">
                       {getProductImageUrl(product) ? (
                         <img src={getProductImageUrl(product)} alt={product.name} className="w-full h-full object-cover" />
                       ) : (
                         <div className="w-full h-full flex items-center justify-center text-muted-foreground/30">صورة</div>
                       )}
                    </div>
                    <div className="flex-1 flex flex-col">
                      <h3 className="font-bold text-card-foreground text-sm mb-2">{product.name}</h3>
                      <div className="mt-auto">
                         <span className="text-[var(--green-mid)] font-bold">{product.price} درهم</span>
                      </div>
                    </div>
                 </Link>
               ))}
             </div>
           ) : (
             <div className="text-center py-10 bg-card rounded-2xl border border-dashed border-border">
               <p className="text-muted-foreground font-bold mb-1">لا توجد منتجات حالياً</p>
             </div>
           )}
        </div>
      </div>
    </>
  );
};

export default SellerProfilePage;
