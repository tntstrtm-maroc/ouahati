import React, { useState, useEffect } from 'react';
import { Send, Trash2 } from 'lucide-react';
import UserAvatar from '@/components/UserAvatar.jsx';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext.jsx';
import { useSettings } from '@/contexts/SettingsContext.jsx';
import { getDir, textAlignStart } from '@/lib/i18nUtils.js';
import { resolveAuthorPhoto } from '@/lib/profilePhotos.js';
import { db } from '@/lib/firebaseClient';
import {
  collection,
  addDoc,
  deleteDoc,
  doc,
  query,
  where,
  getDocs,
  updateDoc,
  getDoc,
  serverTimestamp
} from 'firebase/firestore';

const localeByLang = { ar: 'ar-MA', en: 'en-US', fr: 'fr-FR' };

const CommentsSection = ({ postId, onCommentAdded }) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const { t, language } = useSettings();
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [newComment, setNewComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchComments = async () => {
    try {
      setLoading(true);
      const q = query(
        collection(db, 'comments'),
        where('post_id', '==', postId)
      );
      const snapshot = await getDocs(q);
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

      data.sort((a, b) => {
        const aTime = a.created?.toDate ? a.created.toDate().getTime() : (a.created ? new Date(a.created).getTime() : 0);
        const bTime = b.created?.toDate ? b.created.toDate().getTime() : (b.created ? new Date(b.created).getTime() : 0);
        return aTime - bTime;
      });

      setComments(data);
    } catch (error) {
      console.error('Error fetching comments:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchComments();
  }, [postId]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!newComment.trim()) return;

    try {
      setSubmitting(true);
      const authorPhoto = await resolveAuthorPhoto(user);

      await addDoc(collection(db, 'comments'), {
        post_id: postId,
        author_id: user.uid,
        author_name: user.displayName || t('common.user'),
        author_photo_url: authorPhoto,
        content: newComment.trim(),
        created: serverTimestamp()
      });

      const postRef = doc(db, 'posts', postId);
      const postSnap = await getDoc(postRef);
      await updateDoc(postRef, {
        comments_count: (postSnap.data().comments_count || 0) + 1
      });

      setNewComment('');
      fetchComments();
      if (onCommentAdded) onCommentAdded();
    } catch (error) {
      console.error('Error adding comment:', error);
      toast({ title: t('common.error'), description: t('community.comment_add_error'), variant: 'destructive' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (commentId) => {
    if (!window.confirm(t('community.delete_comment_confirm'))) return;
    try {
      await deleteDoc(doc(db, 'comments', commentId));

      const postRef = doc(db, 'posts', postId);
      const postSnap = await getDoc(postRef);
      await updateDoc(postRef, {
        comments_count: Math.max(0, (postSnap.data().comments_count || 1) - 1)
      });

      fetchComments();
      if (onCommentAdded) onCommentAdded();
    } catch (error) {
      console.error('Error deleting comment:', error);
      toast({ title: t('common.error'), description: t('community.comment_delete_error'), variant: 'destructive' });
    }
  };

  return (
    <div className="flex flex-col h-[60vh] max-h-[500px]" dir={getDir(language)}>
      <div className="flex-grow overflow-y-auto p-4 space-y-4 bg-muted/50 rounded-t-lg">
        {loading ? (
          <div className="text-center text-muted-foreground font-cairo py-4">{t('community.loading_comments')}</div>
        ) : comments.length === 0 ? (
          <div className="text-center text-muted-foreground font-cairo py-8">{t('community.no_comments')}</div>
        ) : (
          comments.map((comment) => (
            <div key={comment.id} className="bg-card p-3 rounded-lg shadow-sm border border-border">
              <div className="flex justify-between items-start mb-2 gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <UserAvatar
                    userId={comment.author_id}
                    photoURL={comment.author_photo_url}
                    name={comment.author_name}
                    className="w-8 h-8"
                    iconClassName="w-4 h-4"
                  />
                  <div className="min-w-0">
                    <p className="font-cairo font-bold text-sm text-foreground truncate">{comment.author_name || t('common.user')}</p>
                    <p className="text-xs text-muted-foreground font-cairo">
                      {comment.created?.toDate ? new Date(comment.created.toDate()).toLocaleString(localeByLang[language] || 'en-US') : ''}
                    </p>
                  </div>
                </div>
                {user?.uid === comment.author_id && (
                  <button onClick={() => handleDelete(comment.id)} className="text-red-400 hover:text-red-600 p-1 shrink-0">
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
              <p className={`font-cairo text-muted-foreground text-sm ${language === 'ar' ? 'pe-10' : 'ps-10'}`}>{comment.content}</p>
            </div>
          ))
        )}
      </div>

      <form onSubmit={handleSubmit} className="p-3 bg-card border-t border-border flex gap-2 rounded-b-lg">
        <Input
          value={newComment}
          onChange={(e) => setNewComment(e.target.value)}
          placeholder={t('community.comment_placeholder')}
          className={`font-cairo flex-grow ${textAlignStart(language)}`}
          disabled={submitting}
        />
        <Button type="submit" disabled={submitting || !newComment.trim()} className="bg-[var(--green-mid)] hover:bg-[var(--green-deep)] text-white px-3 shrink-0">
          <Send className={`w-4 h-4 ${language === 'ar' ? 'rotate-180' : ''}`} />
        </Button>
      </form>
    </div>
  );
};

export default CommentsSection;
