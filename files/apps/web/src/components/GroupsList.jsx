import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Users, Search, Plus, Image as ImageIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext.jsx';
import { useSettings } from '@/contexts/SettingsContext.jsx';
import { getDir, textAlignStart } from '@/lib/i18nUtils.js';
import { db } from '@/lib/firebaseClient';
import {
  collection,
  getDocs,
  addDoc,
  deleteDoc,
  doc,
  updateDoc,
  query,
  where,
  serverTimestamp
} from 'firebase/firestore';
import CreateGroupForm from './CreateGroupForm.jsx';

const GroupsList = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const { t, language } = useSettings();
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [userMemberships, setUserMemberships] = useState([]);

  const fetchGroupsAndMemberships = async () => {
    try {
      setLoading(true);
      const snapshot = await getDocs(collection(db, 'groups'));
      const groupsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setGroups(groupsData);

      if (user) {
        const q = query(collection(db, 'group_members'), where('user_id', '==', user.uid));
        const membersSnapshot = await getDocs(q);
        setUserMemberships(membersSnapshot.docs.map(d => d.data().group_id));
      }
    } catch (error) {
      console.error('Error fetching groups:', error);
      toast({ title: t('common.error'), description: t('community.fetch_groups_error'), variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchGroupsAndMemberships();
  }, [user]);

  const handleJoinToggle = async (groupId, isMember) => {
    try {
      if (isMember) {
        const q = query(
          collection(db, 'group_members'),
          where('group_id', '==', groupId),
          where('user_id', '==', user.uid)
        );
        const snapshot = await getDocs(q);
        snapshot.docs.forEach(d => deleteDoc(doc(db, 'group_members', d.id)));

        const group = groups.find(g => g.id === groupId);
        await updateDoc(doc(db, 'groups', groupId), {
          members_count: Math.max(0, (group.members_count || 1) - 1)
        });

        toast({ title: t('community.left_info'), description: t('community.left_success') });
      } else {
        await addDoc(collection(db, 'group_members'), {
          group_id: groupId,
          user_id: user.uid,
          joined_at: serverTimestamp()
        });

        const group = groups.find(g => g.id === groupId);
        await updateDoc(doc(db, 'groups', groupId), {
          members_count: (group.members_count || 0) + 1
        });

        toast({ title: t('common.save'), description: t('community.joined_success') });
      }
      fetchGroupsAndMemberships();
    } catch (error) {
      console.error('Error toggling membership:', error);
      toast({ title: t('common.error'), description: t('community.join_error'), variant: 'destructive' });
    }
  };

  const filteredGroups = groups.filter(g =>
    g.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6" dir={getDir(language)}>
      <div className="flex flex-col md:flex-row justify-between items-center gap-4 bg-card p-4 rounded-xl shadow-sm border border-border">
        <div className="relative w-full md:w-96">
          <Search className="absolute end-3 top-1/2 -translate-y-1/2 text-muted-foreground w-5 h-5" />
          <Input
            placeholder={t('community.search_groups')}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className={`ps-4 pe-10 font-cairo ${textAlignStart(language)}`}
          />
        </div>
        <Button
          onClick={() => setIsCreateModalOpen(true)}
          className="w-full md:w-auto bg-[var(--green-mid)] hover:bg-[var(--green-deep)] text-white font-cairo gap-2"
        >
          <Plus className="w-5 h-5" />
          {t('community.create_group_title')}
        </Button>
      </div>

      <Dialog open={isCreateModalOpen} onOpenChange={setIsCreateModalOpen}>
        <DialogContent className="sm:max-w-md" dir={getDir(language)}>
          <DialogHeader>
            <DialogTitle className={`font-cairo ${textAlignStart(language)} text-xl text-[var(--green-deep)]`}>{t('community.create_group_title')}</DialogTitle>
          </DialogHeader>
          <CreateGroupForm
            onSuccess={() => {
              setIsCreateModalOpen(false);
              fetchGroupsAndMemberships();
            }}
            onCancel={() => setIsCreateModalOpen(false)}
          />
        </DialogContent>
      </Dialog>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map(i => (
            <div key={i} className="bg-white rounded-xl shadow-md h-64 animate-pulse">
              <div className="h-32 bg-gray-200 rounded-t-xl"></div>
              <div className="p-4 space-y-3">
                <div className="h-6 bg-gray-200 rounded w-3/4"></div>
                <div className="h-4 bg-gray-200 rounded w-1/2"></div>
                <div className="h-10 bg-gray-200 rounded w-full mt-4"></div>
              </div>
            </div>
          ))}
        </div>
      ) : filteredGroups.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-xl shadow-sm">
          <Users className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h3 className="text-xl font-cairo text-muted-foreground">{t('community.no_groups')}</h3>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredGroups.map((group, index) => {
            const isMember = userMemberships.includes(group.id);
            return (
              <motion.div
                key={group.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
                className="bg-white rounded-xl shadow-md overflow-hidden hover:shadow-lg transition-shadow flex flex-col"
              >
                <div className="h-32 bg-gray-100 relative">
                  {group.cover_image ? (
                    <img src={group.cover_image} alt={group.name} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[var(--green-pale)] to-[var(--sand)]">
                      <ImageIcon className="w-10 h-10 text-[var(--green-mid)] opacity-50" />
                    </div>
                  )}
                  <div className="absolute top-2 end-2 bg-black/50 backdrop-blur-sm text-white px-2 py-1 rounded-full text-xs font-cairo flex items-center gap-1">
                    <Users className="w-3 h-3" />
                    {group.members_count || 0} {t('community.members')}
                  </div>
                </div>
                <div className="p-5 flex flex-col flex-grow">
                  <h3 className="text-xl font-bold font-cairo text-[var(--green-deep)] mb-2 line-clamp-1">{group.name}</h3>
                  <p className="text-gray-600 font-cairo text-sm mb-4 line-clamp-2 flex-grow">
                    {group.description || t('community.no_group_description')}
                  </p>
                  <Button
                    onClick={() => handleJoinToggle(group.id, isMember)}
                    variant={isMember ? "outline" : "default"}
                    className={`w-full font-cairo ${!isMember ? 'bg-[var(--gold)] hover:bg-[var(--gold-light)] text-white' : 'border-red-200 text-red-600 hover:bg-red-50'}`}
                  >
                    {isMember ? t('community.leave_group_full') : t('community.join_group_full')}
                  </Button>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default GroupsList;