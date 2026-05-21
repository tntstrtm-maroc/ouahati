import React, { useState } from 'react';
import { Helmet } from 'react-helmet';
import { Users, MessageSquare, TrendingUp } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import Header from '@/components/Header.jsx';
import GroupsList from '@/components/GroupsList.jsx';
import PostsList from '@/components/PostsList.jsx';
import EconomicTips from '@/components/EconomicTips.jsx';
import { useSettings } from '@/contexts/SettingsContext.jsx';

const CommunityPage = () => {
  const { t, language } = useSettings();
  const [activeTab, setActiveTab] = useState('posts');
  return <>
      <Helmet>
        <title>{t('community.title')} - {t('common.app_name')}</title>
        <meta name="description" content={t('community.meta_desc')} />
      </Helmet>

      <div className="min-h-screen bg-background text-foreground" dir={language === 'ar' ? 'rtl' : 'ltr'}>
        <Header />

        <main className="container mx-auto px-4 py-8">
          <div className={`mb-8 text-center ${language === 'ar' ? 'md:text-right' : 'md:text-left'}`}>
            <h1 className="text-3xl md:text-4xl font-bold font-amiri text-[var(--green-deep)] dark:text-green-400 mb-2"> {t('community.title')}</h1>
            <p className="font-cairo text-muted-foreground">
              {t('community.subtitle')}
            </p>
          </div>

          <Tabs defaultValue="posts" value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="grid w-full grid-cols-2 md:grid-cols-3 mb-8 bg-card border border-border shadow-sm rounded-xl p-1 h-auto">
              <TabsTrigger value="posts" className="font-cairo py-3 gap-2 data-[state=active]:bg-[var(--green-pale)] dark:data-[state=active]:bg-green-950 data-[state=active]:text-[var(--green-deep)] dark:data-[state=active]:text-green-400 rounded-lg text-muted-foreground">
                <MessageSquare className="w-4 h-4 shrink-0" />
                {t('community.posts')}
              </TabsTrigger>
              <TabsTrigger value="groups" className="font-cairo py-3 gap-2 data-[state=active]:bg-[var(--green-pale)] dark:data-[state=active]:bg-green-950 data-[state=active]:text-[var(--green-deep)] dark:data-[state=active]:text-green-400 rounded-lg text-muted-foreground">
                <Users className="w-4 h-4 shrink-0" />
                {t('community.groups')}
              </TabsTrigger>
              <TabsTrigger value="tips" className="font-cairo py-3 gap-2 data-[state=active]:bg-[var(--green-pale)] dark:data-[state=active]:bg-green-950 data-[state=active]:text-[var(--green-deep)] dark:data-[state=active]:text-green-400 rounded-lg text-muted-foreground">
                <TrendingUp className="w-4 h-4 shrink-0" />
                {t('community.tips')}
              </TabsTrigger>
            </TabsList>

            <div className="mt-6">
              <TabsContent value="posts" className="m-0 outline-none">
                <PostsList />
              </TabsContent>
              
              <TabsContent value="groups" className="m-0 outline-none">
                <GroupsList />
              </TabsContent>
              
              <TabsContent value="tips" className="m-0 outline-none">
                <EconomicTips />
              </TabsContent>
            </div>
          </Tabs>
        </main>
      </div>
    </>;
};
export default CommunityPage;