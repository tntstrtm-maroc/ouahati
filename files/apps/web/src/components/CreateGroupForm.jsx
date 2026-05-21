import React, { useState } from 'react';
import { Image as ImageIcon, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext.jsx';
import { useSettings } from '@/contexts/SettingsContext.jsx';
import { getDir, textAlignStart } from '@/lib/i18nUtils.js';
import { db } from '@/lib/firebaseClient';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { uploadImage } from '@/lib/cloudinaryClient.js';

const CreateGroupForm = ({ onSuccess, onCancel }) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const { t, language } = useSettings();
  const [loading, setLoading] = useState(false);
  const [preview, setPreview] = useState(null);
  const [coverFile, setCoverFile] = useState(null);
  const [formData, setFormData] = useState({ name: '', description: '' });

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast({ title: t('common.error'), description: t('community.image_only'), variant: 'destructive' });
      return;
    }
    setCoverFile(file);
    setPreview(URL.createObjectURL(file));
  };

  const clearCover = () => {
    if (preview) URL.revokeObjectURL(preview);
    setPreview(null);
    setCoverFile(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name) {
      toast({ title: t('common.error'), description: t('community.group_name_required'), variant: 'destructive' });
      return;
    }

    try {
      setLoading(true);
      let coverImageUrl = null;
      if (coverFile) coverImageUrl = await uploadImage(coverFile);

      await addDoc(collection(db, 'groups'), {
        name: formData.name,
        description: formData.description,
        creator_id: user.uid,
        members_count: 1,
        cover_image: coverImageUrl,
        created: serverTimestamp()
      });

      toast({ title: t('common.save'), description: t('community.group_created') });
      if (onSuccess) onSuccess();
    } catch (error) {
      console.error('Error creating group:', error);
      toast({ title: t('common.error'), description: error.message || t('community.group_create_error'), variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5" dir={getDir(language)}>
      <div>
        <Label className={`font-cairo text-foreground ${textAlignStart(language)} block`}>
          {t('community.group_name')} <span className="text-red-500">*</span>
        </Label>
        <Input
          value={formData.name}
          onChange={e => setFormData({ ...formData, name: e.target.value })}
          placeholder={t('community.group_name_placeholder')}
          className={`font-cairo mt-1 ${textAlignStart(language)}`}
          required
        />
      </div>

      <div>
        <Label className={`font-cairo text-foreground ${textAlignStart(language)} block`}>{t('community.group_description')}</Label>
        <textarea
          value={formData.description}
          onChange={e => setFormData({ ...formData, description: e.target.value })}
          placeholder={t('community.group_desc_placeholder')}
          className={`w-full min-h-[100px] p-3 rounded-md border border-border font-cairo mt-1 focus:outline-none focus:ring-2 focus:ring-[var(--green-mid)] bg-card ${textAlignStart(language)}`}
        />
      </div>

      <div>
        <Label className={`font-cairo text-foreground mb-2 block ${textAlignStart(language)}`}>{t('community.cover_image')}</Label>
        {preview ? (
          <div className="relative w-full h-40 rounded-lg overflow-hidden border border-border">
            <img src={preview} alt="Preview" className="w-full h-full object-cover" />
            <button type="button" onClick={clearCover} className="absolute top-2 end-2 bg-red-500 text-white p-1 rounded-full hover:bg-red-600">
              <X className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <div className="w-full h-32 border-2 border-dashed border-border rounded-lg flex flex-col items-center justify-center bg-muted/50 hover:bg-muted transition-colors relative">
            <input type="file" accept="image/*" onChange={handleImageChange} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" />
            <ImageIcon className="w-8 h-8 text-muted-foreground mb-2" />
            <span className="font-cairo text-sm text-muted-foreground">{t('community.upload_hint')}</span>
          </div>
        )}
      </div>

      <div className="flex gap-3 pt-4">
        <Button type="submit" disabled={loading} className="flex-1 bg-[var(--green-mid)] hover:bg-[var(--green-deep)] text-white font-cairo">
          {loading ? t('community.creating') : t('community.create_group_btn')}
        </Button>
        <Button type="button" variant="outline" onClick={onCancel} className="flex-1 font-cairo">
          {t('common.cancel')}
        </Button>
      </div>
    </form>
  );
};

export default CreateGroupForm;
