import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext.jsx';
import { useCity } from '@/contexts/CityContext.jsx';
import { useSettings } from '@/contexts/SettingsContext.jsx';
import { Home, Droplets, Banknote, Users, User, LogOut, MapPin, Settings, MessageCircle, BarChart3, Store } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';

const Header = () => {
  const { t } = useSettings();
  const { selectedCity } = useCity();
  const cityName = selectedCity.name;
  const {
    user,
    logout
  } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const handleLogout = () => {
    logout();
    navigate('/login');
  };
  const navItems = [{
    path: '/',
    label: t('header.home'),
    icon: <Home className="w-5 h-5 md:w-4 md:h-4" />
  }, {
    path: '/advisor',
    label: t('header.advisor'),
    icon: <MessageCircle className="w-5 h-5 md:w-4 md:h-4" />
  }, {
    path: '/smart-watering',
    label: t('header.smart_irrigation'),
    icon: <Droplets className="w-5 h-5 md:w-4 md:h-4" />
  }, {
    path: '/financing',
    label: t('header.financing'),
    icon: <Banknote className="w-5 h-5 md:w-4 md:h-4" />
  }, {
    path: '/community',
    label: t('header.community'),
    icon: <Users className="w-5 h-5 md:w-4 md:h-4" />
  }, {
    path: '/production',
    label: t('header.production'),
    icon: <BarChart3 className="w-5 h-5 md:w-4 md:h-4" />
  }, {
    path: '/marketplace',
    label: t('header.marketplace'),
    icon: <Store className="w-5 h-5 md:w-4 md:h-4" />
  }];
  return <>
      {/* Desktop & Mobile Top Header */}
      <header className="bg-card shadow-sm sticky top-0 z-50 border-b border-border">
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-between h-20">
            
            {/* Logo - Right Side (RTL) — place file at public/logo.png */}
            <Link to="/" className="flex items-center shrink-0" aria-label="واحتي - الصفحة الرئيسية">
              <img
                src="/logo.png"
                alt="واحتي"
                className="h-16 w-auto max-w-[260px] md:h-[4.5rem] md:max-w-[300px] object-contain object-right"
              />
            </Link>

            {/* Desktop Navigation - Center */}
            <nav className="hidden md:flex items-center gap-8">
              {navItems.map(item => {
              const isActive = location.pathname === item.path;
              return <Link key={item.path} to={item.path} className={`flex items-center gap-2 font-cairo transition-colors py-2 border-b-2 ${isActive ? 'text-[var(--green-mid)] dark:text-green-400 border-[var(--green-mid)] dark:border-green-400 font-bold' : 'text-muted-foreground border-transparent hover:text-foreground'}`}>
                    {item.icon}
                    <span>{item.label}</span>
                  </Link>;
            })}
            </nav>

            {/* User Profile - Left Side (RTL) */}
            <div className="flex items-center gap-3">
              <div className="hidden md:flex items-center gap-1 text-sm text-[var(--green-mid)] font-cairo bg-[var(--green-pale)] px-3 py-1 rounded-full">
                <MapPin className="w-3 h-3" />
                {cityName}
              </div>
              
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="flex items-center gap-2 px-2 md:px-4 text-foreground hover:bg-muted">
                    {user?.photoURL ? (
                      <img
                        src={user.photoURL}
                        alt={t('profile.personal_info')}
                        className="w-8 h-8 rounded-full object-cover shadow-sm border border-border"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[var(--green-mid)] to-[var(--green-light)] flex items-center justify-center text-white shadow-sm">
                        <User className="w-4 h-4" />
                      </div>
                    )}
                    <span className="hidden md:block font-cairo font-bold">
                      {user?.name || t('home.num_crops').split(' ')[1]}
                    </span>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48 bg-card border-border" dir={document.documentElement.dir || "rtl"}>
                  <DropdownMenuItem onClick={() => navigate('/profile')} className="cursor-pointer text-foreground hover:bg-muted">
                    <Settings className="mx-2 h-4 w-4 text-muted-foreground" />
                    <span className="font-cairo">{t('header.profile')}</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={handleLogout} className="text-destructive cursor-pointer hover:bg-destructive/10">
                    <LogOut className="mx-2 h-4 w-4" />
                    <span className="font-cairo">{t('header.logout')}</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </div>
      </header>

      {/* Mobile Bottom Navigation Bar */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 bg-card border-t border-border z-50 pb-safe">
        <nav className="flex items-center justify-around h-16 px-2">
          {navItems.map(item => {
          const isActive = location.pathname === item.path;
          return <Link key={item.path} to={item.path} className={`flex flex-col items-center justify-center w-full h-full space-y-1 transition-colors ${isActive ? 'text-[var(--green-mid)] dark:text-green-400' : 'text-muted-foreground hover:text-foreground'}`}>
                <div className={`${isActive ? 'bg-[var(--green-pale)]/50 dark:bg-green-900/30 p-1.5 rounded-full' : 'p-1.5'}`}>
                  {item.icon}
                </div>
                <span className={`text-[10px] font-cairo ${isActive ? 'font-bold' : 'font-normal'}`}>
                  {item.label}
                </span>
              </Link>;
        })}
        </nav>
      </div>
    </>;
};
export default Header;