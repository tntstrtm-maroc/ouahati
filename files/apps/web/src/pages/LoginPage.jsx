import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet';
import { motion } from 'framer-motion';
import { Share2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/contexts/AuthContext.jsx';
import { useSettings } from '@/contexts/SettingsContext.jsx';
import { useToast } from '@/hooks/use-toast';
import { getDir, textAlignStart, isRtl } from '@/lib/i18nUtils.js';

const LoginPage = () => {
  const { t, language } = useSettings();
  const navigate = useNavigate();
  const { login, register } = useAuth();
  const { toast } = useToast();
  const [isLogin, setIsLogin] = useState(true);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
  });

  const dir = getDir(language);
  const align = textAlignStart(language);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.email || !formData.password) {
      toast({
        title: t('common.error'),
        description: t('login_page.fill_all'),
        variant: 'destructive',
      });
      return;
    }

    try {
      setLoading(true);
      if (isLogin) {
        await login(formData.email, formData.password);
        toast({
          title: `✅ ${t('login_page.welcome')}`,
          description: t('login_page.login_success'),
        });
        navigate('/');
      } else {
        if (!formData.name) {
          toast({
            title: t('common.error'),
            description: t('login_page.enter_name'),
            variant: 'destructive',
          });
          return;
        }
        await register(formData.name, formData.email, formData.password);
        toast({
          title: `✅ ${t('login_page.account_created')}`,
          description: t('login_page.welcome_app'),
        });
        navigate('/city-selection');
      }
    } catch (error) {
      toast({
        title: t('common.error'),
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleWhatsAppShare = () => {
    const text = encodeURIComponent(t('login_page.share_text'));
    window.open(`https://wa.me/?text=${text}`, '_blank');
  };

  return (
    <>
      <Helmet>
        <title>{t('login_page.page_title')} - {t('common.app_name')}</title>
      </Helmet>

      <div className="min-h-screen bg-gradient-to-br from-[var(--green-deep)] via-[var(--green-mid)] to-[var(--green-light)] dark:from-green-950 dark:via-green-900 dark:to-green-800 flex items-center justify-center p-4 text-foreground" dir={dir}>
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <motion.div
            animate={{ scale: [1, 1.2, 1], opacity: [0.1, 0.2, 0.1] }}
            transition={{ duration: 8, repeat: Infinity }}
            className="absolute top-20 right-20 w-64 h-64 bg-card rounded-full blur-3xl"
          />
          <motion.div
            animate={{ scale: [1, 1.3, 1], opacity: [0.1, 0.15, 0.1] }}
            transition={{ duration: 10, repeat: Infinity }}
            className="absolute bottom-20 left-20 w-96 h-96 bg-card rounded-full blur-3xl"
          />
        </div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-card rounded-2xl shadow-2xl p-8 w-full max-w-md relative z-10 border border-border"
        >
          <div className="text-center mb-8">
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', stiffness: 200 }}
              className="inline-flex items-center justify-center w-32 h-32 mb-4"
            >
              <img src="/logo.png" alt="شعار التطبيق" className="w-full h-full object-contain" />
            </motion.div>
            <h1 className="text-3xl font-bold font-amiri text-[var(--green-deep)] dark:text-green-400 mb-2">
              {t('login_page.welcome_app')}
            </h1>
            <p className="font-cairo text-muted-foreground">
              {t('login_page.subtitle')}
            </p>
          </div>

          <div className="flex mb-6 bg-muted rounded-xl p-1">
            <button
              onClick={() => setIsLogin(true)}
              className={`flex-1 py-2 rounded-lg font-cairo transition-all ${isLogin ? 'bg-card shadow text-card-foreground font-bold' : 'text-muted-foreground'}`}
            >
              {t('login_page.tab_login')}
            </button>
            <button
              onClick={() => setIsLogin(false)}
              className={`flex-1 py-2 rounded-lg font-cairo transition-all ${!isLogin ? 'bg-card shadow text-card-foreground font-bold' : 'text-muted-foreground'}`}
            >
              {t('login_page.tab_register')}
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {!isLogin && (
              <div>
                <Label htmlFor="name" className={`font-cairo ${align} block mb-2 text-foreground`}>
                  {t('auth.full_name')}
                </Label>
                <Input
                  id="name"
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder={t('login_page.name_placeholder')}
                  className={`${align} font-cairo bg-muted border-border text-foreground`}
                  dir={dir}
                />
              </div>
            )}

            <div>
              <Label htmlFor="email" className={`font-cairo ${align} block mb-2 text-foreground`}>
                {t('auth.email')}
              </Label>
              <Input
                id="email"
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                placeholder={t('login_page.email_placeholder')}
                className={`${align} font-cairo bg-muted border-border text-foreground`}
                dir="ltr"
              />
            </div>

            <div>
              <Label htmlFor="password" className={`font-cairo ${align} block mb-2 text-foreground`}>
                {t('auth.password')}
              </Label>
              <Input
                id="password"
                type="password"
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                placeholder={t('login_page.password_placeholder')}
                className={`${align} font-cairo bg-muted border-border text-foreground`}
                dir={dir}
              />
            </div>

            <Button
              type="submit"
              disabled={loading}
              className="w-full bg-gradient-to-r from-[var(--green-mid)] to-[var(--green-light)] hover:from-[var(--green-deep)] hover:to-[var(--green-mid)] text-white font-cairo text-lg py-6"
            >
              {loading ? t('common.loading') : isLogin ? t('login_page.submit_login') : t('login_page.submit_register')}
            </Button>
          </form>

          <div className="mt-6">
            <Button
              onClick={handleWhatsAppShare}
              variant="outline"
              className="w-full border-2 border-[var(--green-mid)] text-[var(--green-mid)] hover:bg-[var(--green-pale)] font-cairo"
            >
              <Share2 className={`h-5 w-5 ${isRtl(language) ? 'ml-2' : 'mr-2'}`} />
              {t('login_page.share_btn')}
            </Button>
          </div>

          <div className="mt-6 text-center">
            <p className="text-sm font-cairo text-muted-foreground">
              🌴 {t('login_page.footer_tagline')}
            </p>
          </div>
        </motion.div>
      </div>
    </>
  );
};

export default LoginPage;
