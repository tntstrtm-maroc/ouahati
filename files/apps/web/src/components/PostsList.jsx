import React, { useState, useEffect } from 'react';
import { Plus, Filter } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { useSettings } from '@/contexts/SettingsContext.jsx';
import { getDir, textAlignStart } from '@/lib/i18nUtils.js';
import { db } from '@/lib/firebaseClient';
import {
  collection,
  getDocs,
  query,
  orderBy,
  where
} from 'firebase/firestore';
import PostCard from './PostCard.jsx';
import CreatePostForm from './CreatePostForm.jsx';

const PostsList = () => {
  const { toast } = useToast();
  const { t, language } = useSettings();
  const [posts, setPosts] = useState([]);
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [selectedGroupFilter, setSelectedGroupFilter] = useState('');

  const fetchPosts = async () => {
    try {
      setLoading(true);
      let q;
      if (selectedGroupFilter) {
        q = query(
          collection(db, 'posts'),
          where('group_id', '==', selectedGroupFilter)
        );
      } else {
        q = query(
          collection(db, 'posts'),
          orderBy('created', 'desc')
        );
      }
      const snapshot = await getDocs(q);
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

      if (selectedGroupFilter) {
        data.sort((a, b) => {
          const aTime = a.created?.toDate ? a.created.toDate().getTime() : (a.created ? new Date(a.created).getTime() : 0);
          const bTime = b.created?.toDate ? b.created.toDate().getTime() : (b.created ? new Date(b.created).getTime() : 0);
          return bTime - aTime;
        });
      }

      setPosts(data);
    } catch (error) {
      console.error('Error fetching posts:', error);
      toast({ title: t('common.error'), description: t('community.fetch_posts_error'), variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  const fetchGroups = async () => {
    try {
      const snapshot = await getDocs(collection(db, 'groups'));
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setGroups(data);
    } catch (error) {
      console.error('Error fetching groups:', error);
    }
  };

  useEffect(() => {
    fetchGroups();
  }, []);

  useEffect(() => {
    fetchPosts();
  }, [selectedGroupFilter]);

  return (
    <div className="max-w-2xl mx-auto space-y-6" dir={getDir(language)}>
      <div className="flex flex-col sm:flex-row justify-between items-center gap-4 bg-card p-4 rounded-xl shadow-sm border border-border">
        <Button
          onClick={() => setIsCreateModalOpen(true)}
          className="w-full sm:w-auto bg-[var(--green-mid)] hover:bg-[var(--green-deep)] text-white font-cairo gap-2"
        >
          <Plus className="w-5 h-5" />
          {t('community.new_post')}
        </Button>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <Filter className="w-5 h-5 text-muted-foreground shrink-0" />
          <select
            value={selectedGroupFilter}
            onChange={(e) => setSelectedGroupFilter(e.target.value)}
            className={`w-full sm:w-48 p-2 border border-border rounded-md font-cairo text-sm focus:outline-none focus:ring-1 focus:ring-[var(--green-mid)] bg-muted ${textAlignStart(language)}`}
          >
            <option value="">{t('community.all_posts')}</option>
            {groups.map(g => (
              <option key={g.id} value={g.id}>{g.name}</option>
            ))}
          </select>
        </div>
      </div>

      <Dialog open={isCreateModalOpen} onOpenChange={setIsCreateModalOpen}>
        <DialogContent className="sm:max-w-lg" dir={getDir(language)}>
          <DialogHeader>
            <DialogTitle className={`font-cairo ${textAlignStart(language)} text-xl text-[var(--green-deep)]`}>
              {t('community.create_post_title')}
            </DialogTitle>
          </DialogHeader>
          <CreatePostForm
            onSuccess={() => {
              setIsCreateModalOpen(false);
              fetchPosts();
            }}
            onCancel={() => setIsCreateModalOpen(false)}
          />
        </DialogContent>
      </Dialog>

      <div className="space-y-6">
        {loading ? (
          [1, 2, 3].map(i => (
            <div key={i} className="bg-card rounded-xl shadow-sm p-4 animate-pulse border border-border">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 bg-muted rounded-full"></div>
                <div className="space-y-2">
                  <div className="h-4 bg-muted rounded w-32"></div>
                  <div className="h-3 bg-muted rounded w-24"></div>
                </div>
              </div>
              <div className="space-y-2 mb-4">
                <div className="h-4 bg-muted rounded w-full"></div>
                <div className="h-4 bg-muted rounded w-5/6"></div>
              </div>
              <div className="h-48 bg-muted rounded-lg w-full"></div>
            </div>
          ))
        ) : posts.length === 0 ? (
          <div className="text-center py-12 bg-card rounded-xl shadow-sm border border-border">
            <p className="text-xl font-cairo text-muted-foreground">{t('community.no_posts')}</p>
          </div>
        ) : (
          posts.map(post => (
            <PostCard
              key={post.id}
              post={post}
              onUpdate={fetchPosts}
              onDelete={(id) => setPosts(posts.filter(p => p.id !== id))}
            />
          ))
        )}
      </div>
    </div>
  );
};

export default PostsList;
