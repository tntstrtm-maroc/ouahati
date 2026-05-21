import React, { useEffect, useMemo, useState } from 'react';
import { Helmet } from 'react-helmet';
import { motion } from 'framer-motion';
import { Camera, Plus, Save, Trash2, Edit3 } from 'lucide-react';
import Header from '@/components/Header.jsx';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext.jsx';
import { db } from '@/lib/firebaseClient';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { updateProfile as updateFirebaseProfile } from 'firebase/auth';
import { uploadImage } from '@/lib/cloudinaryClient.js';
import { setCachedProfilePhoto } from '@/lib/profilePhotos.js';
import { useSettings } from '@/contexts/SettingsContext.jsx';
import { getDir, textAlignStart } from '@/lib/i18nUtils.js';

const generateId = () => {
  return typeof crypto !== 'undefined' && crypto.randomUUID 
    ? crypto.randomUUID() 
    : Date.now().toString(36) + Math.random().toString(36).substring(2);
};

const emptyParcelDraft = () => ({
  id: generateId(),
  number: '',
  area: '',
  crop: '',
  plantedAt: '',
  isSmartIrrigation: false,
});

const ProfilePage = () => {
  const { toast } = useToast();
  const { user, refreshUser } = useAuth();
  const { t, setLanguage: setGlobalLanguage, setAppearance: setGlobalAppearance } = useSettings();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  const [description, setDescription] = useState('');
  const [photoURL, setPhotoURL] = useState('');
  const [parcels, setParcels] = useState([]);

  const [language, setLanguageLocal] = useState('ar');
  const [appearance, setAppearanceLocal] = useState('light');

  const [draft, setDraft] = useState(emptyParcelDraft());
  const [editingId, setEditingId] = useState(null);

  const parcelsCount = parcels.length;

  useEffect(() => {
    const run = async () => {
      if (!user?.uid) return;
      setLoading(true);
      try {
        const refDoc = doc(db, 'user_profiles', user.uid);
        const snap = await getDoc(refDoc);
        if (snap.exists()) {
          const data = snap.data() || {};
          setDescription(data.description || '');
          setPhotoURL(data.photoURL || user.photoURL || '');
          setParcels(Array.isArray(data.parcels) ? data.parcels : []);
          setLanguageLocal(data.language || 'ar');
          setAppearanceLocal(data.appearance || 'light');
        } else {
          setDescription('');
          setPhotoURL(user.photoURL || '');
          setParcels([]);
        }
      } catch (e) {
        toast({
          title: t('common.error'),
          description: t('profile.error_loading'),
          variant: 'destructive',
        });
      } finally {
        setLoading(false);
      }
    };
    run();
  }, [toast, user?.uid, user?.photoURL]);

  const canSubmitDraft = useMemo(() => {
    return (
      String(draft.number).trim() !== '' &&
      String(draft.crop).trim() !== ''
    );
  }, [draft]);

  const startEdit = (parcel) => {
    setEditingId(parcel.id);
    setDraft({
      id: parcel.id,
      number: parcel.number ?? '',
      area: parcel.area ?? '',
      crop: parcel.crop ?? '',
      plantedAt: parcel.plantedAt ?? '',
      isSmartIrrigation: parcel.isSmartIrrigation ?? false,
    });
  };

  const resetDraft = () => {
    setEditingId(null);
    setDraft(emptyParcelDraft());
  };

  const syncParcels = async (newParcels) => {
    if (!user?.uid) return;
    try {
      const refDoc = doc(db, 'user_profiles', user.uid);
      await setDoc(refDoc, { parcels: newParcels, updatedAt: new Date().toISOString() }, { merge: true });
    } catch (e) {
      toast({ title: t('common.error'), description: t('profile.error_auto_save'), variant: 'destructive' });
    }
  };

  const upsertParcel = async () => {
    if (!canSubmitDraft) return;
    let newParcels = editingId 
      ? parcels.map((p) => (p.id === editingId ? { ...p, ...draft } : p))
      : [...parcels, draft];
      
    setParcels(newParcels);
    resetDraft();
    
    await syncParcels(newParcels);
    toast({ title: '✅ ' + t('common.save'), description: t('profile.parcel_saved_success') });
  };

  const removeParcel = async (id) => {
    const newParcels = parcels.filter((p) => p.id !== id);
    setParcels(newParcels);
    if (editingId === id) resetDraft();
    
    await syncParcels(newParcels);
    toast({ title: '🗑️ ' + t('common.delete'), description: t('profile.parcel_deleted_success') });
  };

  const handlePhotoChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !user?.uid) return;
    if (!file.type.startsWith('image/')) {
      toast({
        title: t('profile.invalid_file'),
        description: t('profile.choose_image_only'),
        variant: 'destructive',
      });
      return;
    }

    setUploadingPhoto(true);
    try {
      const url = await uploadImage(file);
      setPhotoURL(url);
      setCachedProfilePhoto(user.uid, url);
      await updateFirebaseProfile(user, { photoURL: url });
      const refDoc = doc(db, 'user_profiles', user.uid);
      await setDoc(refDoc, { photoURL: url, updatedAt: new Date().toISOString() }, { merge: true });
      await refreshUser();
      toast({
        title: '✅ ' + t('profile.photo_updated'),
        description: t('profile.photo_saved_success'),
      });
    } catch (err) {
      console.error('Photo upload error:', err);
      toast({
        title: t('common.error'),
        description: err.message || t('profile.error_photo_upload'),
        variant: 'destructive',
      });
    } finally {
      setUploadingPhoto(false);
      e.target.value = '';
    }
  };

  const saveProfile = async () => {
    if (!user?.uid) return;
    setSaving(true);
    try {
      let finalParcels = parcels;
      if (canSubmitDraft) {
        finalParcels = editingId 
          ? parcels.map((p) => (p.id === editingId ? { ...p, ...draft } : p))
          : [...parcels, draft];
        setParcels(finalParcels);
        resetDraft();
      }

      const refDoc = doc(db, 'user_profiles', user.uid);
      await setDoc(
        refDoc,
        {
          description: description.trim(),
          photoURL: photoURL || user.photoURL || '',
          parcels: finalParcels,
          language,
          appearance,
          updatedAt: new Date().toISOString(),
        },
        { merge: true }
      );
      toast({
        title: '✅ ' + t('common.save'),
        description: t('profile.profile_saved_success'),
      });
      // Sync to global context
      setGlobalLanguage(language);
      setGlobalAppearance(appearance);
    } catch (e) {
      toast({
        title: t('common.error'),
        description: t('profile.error_profile_save'),
        variant: 'destructive',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <Helmet>
        <title>{t('profile.title')} - {t('common.app_name')}</title>
      </Helmet>

      <div className="min-h-screen bg-background pb-20 md:pb-0" dir={language === 'ar' ? 'rtl' : 'ltr'}>
        <Header />

        <main className="container mx-auto px-4 py-8 max-w-4xl">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-card rounded-2xl shadow-lg border border-border overflow-hidden"
          >
            <div className="p-6 md:p-8 bg-gradient-to-br from-[var(--green-pale)]/60 dark:from-green-950 to-card">
              <div className="flex items-center justify-between gap-4">
                <div className={textAlignStart(language)}>
                  <h1 className="text-3xl md:text-4xl font-bold font-amiri text-[var(--green-deep)] dark:text-green-400">
                    {t('profile.title')}
                  </h1>
                  <p className="font-cairo text-muted-foreground mt-1">
                    {t('profile.subtitle')}
                  </p>
                </div>

                <div className="flex items-center gap-4">
                  <div className="relative">
                    {photoURL ? (
                      <img
                        src={photoURL}
                        alt="الصورة الشخصية"
                        className="w-20 h-20 rounded-full object-cover border-2 border-border shadow"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <div className="w-20 h-20 rounded-full bg-card border border-border shadow flex items-center justify-center text-muted-foreground font-cairo">
                        {t('profile.no_image')}
                      </div>
                    )}
                    <label className="absolute -bottom-2 -left-2 bg-[var(--green-mid)] text-white rounded-full p-2 shadow cursor-pointer hover:bg-[var(--green-deep)] transition-colors">
                      <Camera className="w-4 h-4" />
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={handlePhotoChange}
                        disabled={uploadingPhoto}
                      />
                    </label>
                  </div>
                </div>
              </div>
            </div>

            <div className="p-6 md:p-8">
              {loading ? (
                <p className="font-cairo text-center text-muted-foreground">{t('common.loading')}</p>
              ) : (
                <>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="md:col-span-2">
                      <Label className={`font-cairo ${textAlignStart(language)} block mb-2 text-foreground`}>{t('profile.description')}</Label>
                      <textarea
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        className="w-full min-h-[110px] rounded-xl border border-border p-3 font-cairo text-right outline-none focus:ring-2 focus:ring-[var(--green-pale)] bg-muted text-foreground"
                        dir={getDir(language)}
                        placeholder={t('profile.description_placeholder')}
                      />
                    </div>

                    <div className="bg-muted rounded-xl p-4 border border-border">
                      <p className={`font-cairo text-muted-foreground text-sm ${textAlignStart(language)}`}>{t('profile.parcels_count')}</p>
                      <p className={`font-cairo font-bold text-3xl text-[var(--green-deep)] dark:text-green-400 ${textAlignStart(language)}`}>
                        {parcelsCount}
                      </p>
                    </div>
                  </div>

                  <div className="mt-8">
                    <div className="flex items-center justify-between mb-4">
                      <h2 className="text-2xl font-bold font-amiri text-[var(--green-deep)] dark:text-green-400">{t('profile.my_parcels')}</h2>
                      <Button
                        onClick={saveProfile}
                        disabled={saving || uploadingPhoto}
                        className="bg-[var(--green-mid)] hover:bg-[var(--green-deep)] text-white font-cairo"
                      >
                        <Save className="ml-2 h-4 w-4" />
                        {saving ? t('common.loading') : t('common.save')}
                      </Button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4 bg-card border border-border rounded-2xl p-4">
                      <div>
                        <Label className="font-cairo text-right block mb-2 text-foreground">{t('profile.parcel_number_label')}</Label>
                        <Input
                          value={draft.number}
                          onChange={(e) => setDraft((d) => ({ ...d, number: e.target.value }))}
                          className="text-right font-cairo bg-muted text-foreground border-border"
                          dir={getDir(language)}
                          placeholder="مثال: 1"
                        />
                      </div>
                      <div>
                        <Label className="font-cairo text-right block mb-2 text-foreground">{t('profile.surface_label')}</Label>
                        <Input
                          value={draft.area}
                          onChange={(e) => setDraft((d) => ({ ...d, area: e.target.value }))}
                          className="text-right font-cairo bg-muted text-foreground border-border"
                          dir={getDir(language)}
                          placeholder="مثال: 2500"
                        />
                      </div>
                      <div>
                        <Label className="font-cairo text-right block mb-2 text-foreground">{t('profile.crop')}</Label>
                        <Input
                          value={draft.crop}
                          onChange={(e) => setDraft((d) => ({ ...d, crop: e.target.value }))}
                          className="text-right font-cairo bg-muted text-foreground border-border"
                          dir={getDir(language)}
                          placeholder="مثال: طماطم"
                        />
                      </div>
                      <div>
                        <Label className="font-cairo text-right block mb-2 text-foreground">{t('profile.planted_at')}</Label>
                        <Input
                          type="date"
                          value={draft.plantedAt}
                          onChange={(e) => setDraft((d) => ({ ...d, plantedAt: e.target.value }))}
                          className="text-right font-cairo bg-muted text-foreground border-border"
                          dir={getDir(language)}
                        />
                      </div>

                      <div className="md:col-span-4 flex items-center justify-end gap-3 mt-2 font-cairo">
                        <Label htmlFor="smart-irrigation" className="cursor-pointer text-foreground font-bold select-none">
                          {t('profile.enable_smart_irrigation')}
                        </Label>
                        <input
                          id="smart-irrigation"
                          type="checkbox"
                          checked={draft.isSmartIrrigation}
                          onChange={(e) => setDraft((d) => ({ ...d, isSmartIrrigation: e.target.checked }))}
                          className="w-5 h-5 rounded border-border bg-muted text-[var(--green-deep)] focus:ring-[var(--green-mid)] cursor-pointer"
                        />
                      </div>

                      <div className="md:col-span-4 flex items-center gap-3 justify-end">
                        {editingId && (
                          <Button
                            variant="outline"
                            onClick={resetDraft}
                            className="font-cairo"
                          >
                            {t('common.cancel')}
                          </Button>
                        )}
                        <Button
                          onClick={upsertParcel}
                          disabled={!canSubmitDraft}
                          className="bg-[var(--green-mid)] hover:bg-[var(--green-deep)] text-white font-cairo"
                        >
                          <Plus className="ml-2 h-4 w-4" />
                          {editingId ? t('profile.update_parcel') : t('profile.add_parcel')}
                        </Button>
                      </div>
                    </div>

                    <div className="mt-4 space-y-3">
                      {parcels.length === 0 ? (
                        <p className="font-cairo text-muted-foreground text-right">
                          {t('profile.no_parcels')}
                        </p>
                      ) : (
                        parcels.map((p) => (
                          <div
                            key={p.id}
                            className="bg-card border border-border rounded-2xl p-4 shadow-sm flex items-center justify-between gap-3"
                          >
                            <div className="text-right flex-1">
                              <p className="font-cairo font-bold text-card-foreground">
                                {t('profile.parcel_number_label')} {p.number} — {p.crop}
                              </p>
                              <p className="font-cairo text-sm text-muted-foreground mt-1 mb-2">
                                {t('profile.surface')}: {p.area} م² • {t('profile.planted_at')}: {p.plantedAt}
                              </p>
                              {p.isSmartIrrigation && (
                                <span className="inline-block px-3 py-1 bg-green-100 text-[var(--green-deep)] dark:bg-green-950 dark:text-green-400 text-xs font-bold rounded-full font-cairo shadow-sm">
                                  {t('profile.smart_irrigation_active')} ✅
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-2">
                              <Button
                                variant="outline"
                                onClick={() => startEdit(p)}
                                className="font-cairo"
                              >
                                <Edit3 className="ml-2 h-4 w-4" />
                                {t('common.edit')}
                              </Button>
                              <Button
                                variant="outline"
                                onClick={() => removeParcel(p.id)}
                                className="font-cairo text-red-700 border-red-200 hover:bg-red-50"
                              >
                                <Trash2 className="ml-2 h-4 w-4" />
                                {t('common.delete')}
                              </Button>
                            </div>
                          </div>
                        ))
                      )}
                    </div>

                    <div className="mt-6">
                      <p className="font-cairo text-xs text-muted-foreground text-right">
                        {t('profile.save_note')}
                      </p>
                    </div>
                  </div>

                  <div className="mt-10 pt-8 border-t border-border">
                    <h2 className="text-2xl font-bold font-amiri text-[var(--green-deep)] dark:text-green-400 text-right mb-6">{t('header.settings')}</h2>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-card border border-border rounded-2xl p-5">
                      <div>
                        <Label className="font-cairo text-right block mb-2 font-bold text-foreground">{t('header.appearance')}</Label>
                        <select
                          value={appearance}
                          onChange={(e) => setAppearanceLocal(e.target.value)}
                          className="w-full rounded-xl border border-border p-3 font-cairo text-right outline-none focus:ring-2 focus:ring-[var(--green-pale)] bg-muted text-foreground"
                          dir={getDir(language)}
                        >
                          <option value="light">{t('header.light')}</option>
                          <option value="dark">{t('header.dark')}</option>
                        </select>
                      </div>

                      <div>
                        <Label className="font-cairo text-right block mb-2 font-bold text-foreground">{t('header.language')}</Label>
                        <select
                          value={language}
                          onChange={(e) => setLanguageLocal(e.target.value)}
                          className="w-full rounded-xl border border-border p-3 font-cairo text-right outline-none focus:ring-2 focus:ring-[var(--green-pale)] bg-muted text-foreground"
                          dir={getDir(language)}
                        >
                          <option value="ar">{t('header.arabic')}</option>
                          <option value="fr">{t('header.french')}</option>
                          <option value="en">{t('header.english')}</option>
                        </select>
                      </div>
                    </div>
                  </div>
                </>
              )}
            </div>
          </motion.div>
        </main>
      </div>
    </>
  );
};

export default ProfilePage;

