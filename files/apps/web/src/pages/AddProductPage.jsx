import React, { useState } from 'react';
import { Helmet } from 'react-helmet';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Image as ImageIcon, Loader2 } from 'lucide-react';
import { db } from '@/lib/firebaseClient.js';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { uploadImage } from '@/lib/cloudinaryClient.js';
import { useAuth } from '@/contexts/AuthContext.jsx';
import { useCity } from '@/contexts/CityContext.jsx';
import { useSettings } from '@/contexts/SettingsContext.jsx';
import { useToast } from '@/hooks/use-toast';
import { getDir, isRtl } from '@/lib/i18nUtils.js';

const CATEGORY_KEYS = ['cat_produce', 'cat_grains', 'cat_fertilizer', 'cat_other'];

const AddProductPage = () => {
  const { t, language } = useSettings();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { selectedCity } = useCity();
  const { toast } = useToast();
  const dir = getDir(language);

  const [loading, setLoading] = useState(false);
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);

  const [formData, setFormData] = useState({
    name: '',
    category: 'cat_produce',
    price: '',
    quantity: '',
    location: selectedCity?.name || '',
    description: ''
  });

  const handleImageChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setImageFile(file);
      setImagePreview(URL.createObjectURL(file));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!user) {
      toast({
        title: t('common.error'),
        description: t('add_product.login_required'),
        variant: 'destructive'
      });
      return;
    }

    setLoading(true);

    try {
      let imageUrl = null;
      if (imageFile) {
        imageUrl = await uploadImage(imageFile);
      }

      await addDoc(collection(db, 'products'), {
        name: formData.name,
        category: t(`add_product.${formData.category}`),
        price: Number(formData.price),
        quantity: formData.quantity,
        location: formData.location,
        description: formData.description,
        imageUrl: imageUrl,
        sellerId: user.uid,
        sellerName: user.displayName || t('common.farmer'),
        sellerType: 'farmer',
        rating: 0,
        createdAt: serverTimestamp(),
      });

      toast({
        title: '✅',
        description: t('add_product.publish_success'),
      });

      navigate('/marketplace');
    } catch (error) {
      console.error('Error adding product:', error);
      toast({
        title: t('common.error'),
        description: error.message || t('add_product.publish_error'),
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Helmet>
        <title>{t('add_product.title')} - {t('header.marketplace')}</title>
      </Helmet>

      <div className="min-h-screen bg-background text-foreground pb-20 md:pb-0 font-cairo" dir={dir}>
        <div className="bg-card sticky top-0 z-40 shadow-sm px-4 py-4 flex items-center justify-between border-b border-border">
          <button onClick={() => navigate('/marketplace')} className="p-2 text-muted-foreground hover:text-foreground transition-colors">
            <ArrowRight className={`w-6 h-6 ${isRtl(language) ? '' : 'rotate-180'}`} />
          </button>
          <h1 className="text-xl font-bold text-foreground">{t('add_product.title')}</h1>
          <div className="w-8" />
        </div>

        <div className="container mx-auto px-4 py-6 max-w-lg">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="bg-card rounded-2xl p-4 shadow-sm border border-border">
              <label className="block text-sm font-bold text-foreground mb-3">{t('add_product.product_images')}</label>
              <div className="border-2 border-dashed border-[var(--green-mid)]/30 rounded-xl bg-[var(--green-mid)]/5 hover:bg-[var(--green-mid)]/10 transition-colors cursor-pointer relative overflow-hidden">
                <input
                  type="file"
                  accept="image/*"
                  className="absolute inset-0 opacity-0 cursor-pointer z-10"
                  onChange={handleImageChange}
                />
                {imagePreview ? (
                  <div className="aspect-video w-full">
                    <img src={imagePreview} alt={t('advisor.preview')} className="w-full h-full object-cover" />
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center py-10 px-4 text-center">
                    <div className="w-12 h-12 bg-card rounded-full flex items-center justify-center text-[var(--green-mid)] mb-3 shadow-sm border border-border">
                      <ImageIcon className="w-6 h-6" />
                    </div>
                    <p className="font-bold text-card-foreground mb-1">{t('add_product.tap_upload')}</p>
                    <p className="text-xs text-muted-foreground">{t('add_product.file_hint')}</p>
                  </div>
                )}
              </div>
            </div>

            <div className="bg-card rounded-2xl p-5 shadow-sm border border-border space-y-4">
              <div>
                <label className="block text-sm font-bold text-card-foreground mb-2">{t('add_product.product_name')}</label>
                <input
                  type="text"
                  required
                  placeholder={t('add_product.name_placeholder')}
                  className="w-full bg-muted border border-border rounded-xl px-4 py-3 outline-none focus:border-[var(--green-mid)] focus:ring-1 focus:ring-[var(--green-mid)] transition-colors text-foreground"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  dir={dir}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-bold text-card-foreground mb-2">{t('add_product.category')}</label>
                  <select
                    className="w-full bg-muted border border-border rounded-xl px-4 py-3 outline-none focus:border-[var(--green-mid)] focus:ring-1 focus:ring-[var(--green-mid)] transition-colors text-foreground"
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  >
                    {CATEGORY_KEYS.map((key) => (
                      <option key={key} value={key}>{t(`add_product.${key}`)}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-bold text-card-foreground mb-2">{t('add_product.price_mad')}</label>
                  <input
                    type="number"
                    required
                    placeholder="0.00"
                    className="w-full bg-muted border border-border rounded-xl px-4 py-3 outline-none focus:border-[var(--green-mid)] focus:ring-1 focus:ring-[var(--green-mid)] transition-colors text-foreground"
                    value={formData.price}
                    onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-bold text-card-foreground mb-2">{t('add_product.quantity_available')}</label>
                  <input
                    type="text"
                    required
                    placeholder={t('add_product.quantity_placeholder')}
                    className="w-full bg-muted border border-border rounded-xl px-4 py-3 outline-none focus:border-[var(--green-mid)] focus:ring-1 focus:ring-[var(--green-mid)] transition-colors text-foreground"
                    value={formData.quantity}
                    onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                    dir={dir}
                  />
                </div>
                <div>
                  <label className="block text-sm font-bold text-card-foreground mb-2">{t('add_product.location')}</label>
                  <input
                    type="text"
                    required
                    placeholder={t('add_product.location_placeholder')}
                    className="w-full bg-muted border border-border rounded-xl px-4 py-3 outline-none focus:border-[var(--green-mid)] focus:ring-1 focus:ring-[var(--green-mid)] transition-colors text-foreground"
                    value={formData.location}
                    onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                    dir={dir}
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-bold text-card-foreground mb-2">{t('add_product.description')}</label>
                <textarea
                  rows="4"
                  required
                  placeholder={t('add_product.description_placeholder')}
                  className="w-full bg-muted border border-border rounded-xl px-4 py-3 outline-none focus:border-[var(--green-mid)] focus:ring-1 focus:ring-[var(--green-mid)] transition-colors resize-none text-foreground"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  dir={dir}
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 bg-[var(--green-mid)] text-white py-4 rounded-xl font-bold text-lg hover:bg-[var(--green-deep)] focus:ring-4 focus:ring-[var(--green-mid)]/30 transition-all shadow-md disabled:bg-muted-foreground disabled:cursor-not-allowed"
            >
              {loading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  {t('add_product.publishing')}
                </>
              ) : (
                t('add_product.publish')
              )}
            </button>
          </form>
        </div>
      </div>
    </>
  );
};

export default AddProductPage;
