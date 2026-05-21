import React, { useState, useEffect } from 'react';
import { Image as ImageIcon, X, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext.jsx';
import { useSettings } from '@/contexts/SettingsContext.jsx';
import { getDir, textAlignStart } from '@/lib/i18nUtils.js';
import { db } from '@/lib/firebaseClient';
import { collection, addDoc, getDocs, serverTimestamp } from 'firebase/firestore';
import { uploadImage } from '@/lib/cloudinaryClient';
import { resolveAuthorPhoto } from '@/lib/profilePhotos.js';

const CreatePostForm = ({ onSuccess, onCancel }) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const { t, language } = useSettings();
  const [loading, setLoading] = useState(false);
  const [groups, setGroups] = useState([]);
  const [content, setContent] = useState('');
  const [selectedGroup, setSelectedGroup] = useState('');
  const [previews, setPreviews] = useState([]);
  const [selectedFiles, setSelectedFiles] = useState([]);

  useEffect(() => {
    const fetchGroups = async () => {
      try {
        const snapshot = await getDocs(collection(db, 'groups'));
        setGroups(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      } catch (error) {
        console.error('Error fetching groups:', error);
      }
    };
    fetchGroups();
  }, []);

  const handleImageChange = (e) => {
    const files = Array.from(e.target.files);
    if (files.length + previews.length > 10) {
      toast({ title: t('common.error'), description: t('community.max_images'), variant: 'destructive' });
      return;
    }
    setSelectedFiles(prev => [...prev, ...files]);
    setPreviews(prev => [...prev, ...files.map(file => URL.createObjectURL(file))]);
  };

  const removeImage = (index) => {
    URL.revokeObjectURL(previews[index]);
    setPreviews(prev => prev.filter((_, i) => i !== index));
    setSelectedFiles(prev => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!content.trim() && selectedFiles.length === 0) {
      toast({ title: t('common.error'), description: t('community.post_content_required'), variant: 'destructive' });
      return;
    }

    try {
      setLoading(true);
      let imageUrls = [];
      if (selectedFiles.length > 0) {
        toast({ title: t('community.uploading_images'), description: t('community.please_wait') });
        for (const file of selectedFiles) {
          imageUrls.push(await uploadImage(file));
        }
      }

      const authorPhoto = await resolveAuthorPhoto(user);
      await addDoc(collection(db, 'posts'), {
        content: content.trim(),
        author_id: user.uid,
        author_name: user.displayName || t('common.user'),
        author_photo_url: authorPhoto,
        group_id: selectedGroup || null,
        images: imageUrls,
        likes_count: 0,
        comments_count: 0,
        created: serverTimestamp()
      });

      toast({ title: t('common.save'), description: t('community.post_published') });
      setContent('');
      setSelectedGroup('');
      setPreviews([]);
      setSelectedFiles([]);
      if (onSuccess) onSuccess();
    } catch (error) {
      console.error('Error creating post:', error);
      toast({ title: t('common.error'), description: error.message || t('community.post_publish_error'), variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4" dir={getDir(language)}>
      <div>
        <Label className={`font-cairo text-foreground mb-2 block ${textAlignStart(language)}`}>{t('community.post_group_optional')}</Label>
        <select
          value={selectedGroup}
          onChange={(e) => setSelectedGroup(e.target.value)}
          className={`w-full p-2 border border-border rounded-md font-cairo focus:outline-none focus:ring-2 focus:ring-[var(--green-mid)] bg-card ${textAlignStart(language)}`}
        >
          <option value="">{t('community.post_public')}</option>
          {groups.map((g) => (
            <option key={g.id} value={g.id}>{g.name}</option>
          ))}
        </select>
      </div>

      <div>
        <Label className={`font-cairo text-foreground mb-2 block ${textAlignStart(language)}`}>{t('community.post_content')}</Label>
        <textarea
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder={t('community.post_content_placeholder')}
          className={`w-full min-h-[120px] p-3 rounded-md border border-border font-cairo focus:outline-none focus:ring-2 focus:ring-[var(--green-mid)] resize-y bg-card ${textAlignStart(language)}`}
        />
      </div>

      <div>
        <div className="flex items-center justify-between mb-2 gap-2">
          <Label className="font-cairo text-foreground">{t('community.images_label')} ({previews.length}/10)</Label>
          <label className="cursor-pointer text-[var(--green-mid)] hover:text-[var(--green-deep)] flex items-center gap-1 font-cairo text-sm shrink-0">
            <ImageIcon className="w-4 h-4" />
            {t('community.add_images')}
            <input type="file" multiple accept="image/*" className="hidden" onChange={handleImageChange} />
          </label>
        </div>
        {previews.length > 0 && (
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 mt-2">
            {previews.map((src, idx) => (
              <div key={idx} className="relative aspect-square rounded-md overflow-hidden border border-border">
                <img src={src} alt="preview" className="w-full h-full object-cover" />
                <button
                  type="button"
                  onClick={() => removeImage(idx)}
                  className="absolute top-1 end-1 bg-red-500/80 text-white p-1 rounded-full hover:bg-red-600"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="flex gap-3 pt-4 border-t border-border">
        <Button
          type="submit"
          disabled={loading || (!content.trim() && selectedFiles.length === 0)}
          className="flex-1 bg-[var(--green-mid)] hover:bg-[var(--green-deep)] text-white font-cairo"
        >
          {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : t('community.publish_btn')}
        </Button>
        <Button type="button" variant="outline" onClick={onCancel} className="flex-1 font-cairo">
          {t('common.cancel')}
        </Button>
      </div>
    </form>
  );
};

export default CreatePostForm;
