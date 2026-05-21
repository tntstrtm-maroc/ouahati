import React, { useState, useEffect, useMemo } from 'react';
import { Helmet } from 'react-helmet';
import { motion, AnimatePresence } from 'framer-motion';
import { Check, X, Droplets, ThermometerSun, Calendar as CalendarIcon, Sprout, Ruler, Info, Search } from 'lucide-react';
import Header from '@/components/Header.jsx';
import { cropsData } from '@/data/cropsData.js';
import useWeather from '@/hooks/useWeather';
import { useCity } from '@/contexts/CityContext.jsx';
import { useSettings } from '@/contexts/SettingsContext.jsx';
import WeatherCard from '@/components/WeatherCard.jsx';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';

const HomePage = () => {
  const { t, language } = useSettings();
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth());
  const [selectedCrop, setSelectedCrop] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchActive, setSearchActive] = useState(false);
  
  // الحصول على المدينة المختارة من Context
  const { selectedCity } = useCity();


  const months = t('months');

  // Search function with multiple criteria
  const searchCrops = useMemo(() => {
    if (searchQuery.trim().length < 2) return [];

    const query = searchQuery.toLowerCase().trim();

    return cropsData.filter(crop => {
      // Search by crop name
      const nameMatch = crop.nameAr.toLowerCase().includes(query);

      // Search by water needs (type)
      const typeMatch = crop.waterNeeds.toLowerCase().includes(query);

      // Search by season
      const seasonMatch = crop.season.toLowerCase().includes(query);

      // Search by growth days (harvest duration)
      const growthMatch = crop.growthDays.toString().includes(query);

      // Search by difficulty
      const difficultyMatch = crop.difficulty.toLowerCase().includes(query);

      return nameMatch || typeMatch || seasonMatch || growthMatch || difficultyMatch;
    });
  }, [searchQuery]);

  const currentCrops = searchActive && searchQuery.trim().length >= 2
    ? searchCrops
    : cropsData.filter(crop => crop.months.includes(selectedMonth));

  const handleCropClick = (crop) => {
    setSelectedCrop(crop);
    setIsModalOpen(true);
  };

  const handleSearchChange = (e) => {
    const value = e.target.value;
    setSearchQuery(value);
    setSearchActive(value.trim().length >= 2);
  };

  const handleClearSearch = () => {
    setSearchQuery('');
    setSearchActive(false);
  };

  const selectedCityObj = useMemo(() => {
    return selectedCity;
  }, [selectedCity]);

  const { days, todayIndex, loading, error } = useWeather(selectedCityObj);

  return (
    <>
      <Helmet>
        <title>{t('home.calendar_title')} - {t('common.app_name')}</title>
        <meta name="description" content={t('home.hero_subtitle')} />
      </Helmet>

      <div className="min-h-screen bg-background text-foreground pb-20 md:pb-0 font-cairo">
        <Header />
        <div className="container mx-auto px-4 py-6">
          <WeatherCard
            cityName={selectedCityObj.name}
            days={days}
            todayIndex={todayIndex}
            loading={loading}
            error={error}
          />
        </div>
        {/* Hero Section */}
        <section className="relative overflow-hidden bg-gradient-to-br from-[var(--green-deep)] via-[var(--green-mid)] to-[var(--green-light)] py-12 md:py-20">

          <div className="absolute inset-0 overflow-hidden pointer-events-none">
            <motion.div
              animate={{ scale: [1, 1.2, 1], opacity: [0.1, 0.2, 0.1] }}
              transition={{ duration: 8, repeat: Infinity }}
              className="absolute top-10 right-10 w-64 h-64 md:w-96 md:h-96 bg-white rounded-full blur-3xl"
            />
            <motion.div
              animate={{ scale: [1, 1.3, 1], opacity: [0.1, 0.15, 0.1] }}
              transition={{ duration: 10, repeat: Infinity }}
              className="absolute bottom-10 left-10 w-80 h-80 md:w-[500px] md:h-[500px] bg-white rounded-full blur-3xl"
            />
          </div>

          <div className="container mx-auto px-4 relative z-10 text-center">
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8 }}>
              <h1 className="text-4xl md:text-6xl font-bold font-amiri text-white mb-4">
                {t('home.calendar_title')}
              </h1>
              <p className="text-lg md:text-2xl font-cairo text-white/90 max-w-2xl mx-auto">
                {t('home.hero_subtitle')}
              </p>
            </motion.div>
          </div>
        </section>

        {/* Calendar Section */}
        <section className="py-8 md:py-12">
          <div className="container mx-auto px-4">

            {/* Search Bar with Glassmorphism */}
            <motion.div
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              className="mb-8"
            >
              <div className="relative">
                <div className="flex items-center gap-3 px-4 py-3 rounded-2xl backdrop-blur-lg bg-card/60 border border-border shadow-lg hover:bg-card/80 transition-all focus-within:bg-card focus-within:border-[var(--green-mid)]/30">
                  <Search className="w-5 h-5 text-[var(--green-mid)] flex-shrink-0" />
                  <input
                    type="text"
                    placeholder={t('home.search_placeholder')}
                    value={searchQuery}
                    onChange={handleSearchChange}
                    onFocus={() => searchQuery.trim().length >= 2 && setSearchActive(true)}
                    className="flex-1 bg-transparent outline-none text-foreground placeholder-muted-foreground font-cairo text-base"
                    dir={language === 'ar' ? 'rtl' : 'ltr'}
                  />
                  {searchQuery && (
                    <motion.button
                      initial={{ opacity: 0, scale: 0.8 }}
                      animate={{ opacity: 1, scale: 1 }}
                      onClick={handleClearSearch}
                      className="p-1 hover:bg-white/30 rounded-lg transition-colors flex-shrink-0"
                      aria-label={t('common.delete')}
                    >
                      <X className="w-5 h-5 text-muted-foreground" />
                    </motion.button>
                  )}
                </div>

                {/* Search hint */}
                {searchQuery.trim().length > 0 && searchQuery.trim().length < 2 && (
                  <motion.p
                    initial={{ opacity: 0, y: -5 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="text-xs text-muted-foreground font-cairo mt-2 text-right"
                  >
                    {t('home.search_hint')}
                  </motion.p>
                )}
              </div>
            </motion.div>

            {/* Month Selector - Hidden when search is active */}
            <AnimatePresence>
              {!searchActive && (
                <motion.div
                  initial={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  transition={{ duration: 0.3 }}
                  className="mb-8 overflow-x-auto pb-4 hide-scrollbar"
                >
                  <div className="flex gap-2 md:gap-3 min-w-max px-2">
                    {months.map((month, index) => (
                      <motion.button
                        key={index}
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => setSelectedMonth(index)}
                        className={`px-5 py-2 md:px-6 md:py-3 rounded-xl font-cairo font-bold transition-all text-sm md:text-base ${selectedMonth === index
                            ? 'bg-[var(--green-mid)] text-white shadow-md'
                            : 'bg-card text-muted-foreground hover:bg-muted border border-border'
                          }`}
                      >
                        {month}
                      </motion.button>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Results Header */}
            <div className="mb-6 flex items-center justify-between">
              <h2 className="text-xl md:text-2xl font-bold font-cairo text-[var(--green-deep)]">
                {searchActive
                  ? `${t('home.search_results_for')} "${searchQuery}"`
                  : `${t('home.crops_for_month')} ${months[selectedMonth]}`
                }
              </h2>
              <span className="bg-[var(--green-pale)] text-[var(--green-deep)] px-3 py-1 rounded-full text-sm font-cairo font-bold">
                {currentCrops.length} {t('home.num_crops')}
              </span>
            </div>

            {/* Crop Cards Grid */}
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 md:gap-6">
              {currentCrops.map((crop, index) => (
                <motion.div
                  key={crop.id}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: index * 0.05 }}
                  onClick={() => handleCropClick(crop)}
                  className="bg-card rounded-xl shadow-sm hover:shadow-md border border-border p-4 cursor-pointer transition-all hover:-translate-y-1 flex flex-col items-center text-center"
                >
                  <span className="text-5xl md:text-7xl mb-3 drop-shadow-sm">{crop.emoji}</span>
                  <h3 className="text-lg md:text-xl font-bold font-cairo text-card-foreground mb-1">
                    {crop.nameAr}
                  </h3>
                  <div className="flex items-center gap-1 text-xs md:text-sm text-muted-foreground font-cairo mt-auto pt-2">
                    <CalendarIcon className="w-3 h-3 md:w-4 md:h-4" />
                    <span>{crop.growthDays} {t('home.harvest_days')}</span>
                  </div>
                </motion.div>
              ))}
            </div>

            {currentCrops.length === 0 && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="text-center py-12 bg-card rounded-xl border border-border"
              >
                <Info className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
                {searchActive ? (
                  <>
                    <p className="font-cairo text-foreground text-lg mb-4">
                      {t('home.no_crops_found')}
                    </p>
                    <div className="space-y-3">
                      <p className="font-cairo text-muted-foreground text-sm">
                        {t('home.try_searching_for')}
                      </p>
                      <div className="flex flex-wrap gap-2 justify-center">
                        {cropsData.slice(0, 5).map(crop => (
                          <motion.button
                            key={crop.id}
                            whileHover={{ scale: 1.05 }}
                            onClick={() => {
                              setSearchQuery(crop.nameAr);
                              setSearchActive(true);
                            }}
                            className="px-3 py-1 bg-[var(--green-pale)] text-[var(--green-mid)] rounded-lg text-sm font-cairo hover:bg-[var(--green-mid)] hover:text-white transition-colors"
                          >
                            {crop.nameAr}
                          </motion.button>
                        ))}
                      </div>
                    </div>
                  </>
                ) : (
                  <p className="font-cairo text-muted-foreground text-lg">
                    {t('home.no_crops_this_month')}
                  </p>
                )}
              </motion.div>
            )}
          </div>
        </section>

        {/* Crop Detail Modal */}
        <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
          <DialogContent className="sm:max-w-lg w-[95vw] p-0 overflow-hidden rounded-2xl" dir={language === 'ar' ? 'rtl' : 'ltr'}>
            {selectedCrop && (
              <>
                <div className="bg-gradient-to-br from-[var(--green-pale)] to-card p-6 text-center relative">
                  <span className="text-7xl drop-shadow-md block mb-2">{selectedCrop.emoji}</span>
                  <h2 className="text-3xl font-bold font-cairo text-[var(--green-deep)] dark:text-green-300">{selectedCrop.nameAr}</h2>
                  <p className="text-sm font-cairo text-muted-foreground italic mt-1">{selectedCrop.nameLa}</p>
                  <span className="absolute top-4 right-4 bg-card/80 backdrop-blur-sm px-3 py-1 rounded-full text-xs font-cairo font-bold text-[var(--green-mid)] dark:text-green-400">
                    {selectedCrop.season}
                  </span>
                </div>

                <div className="p-6 grid grid-cols-2 gap-4 bg-card">
                  <div className="bg-muted p-3 rounded-xl border border-border">
                    <div className="flex items-center gap-2 text-[var(--green-mid)] mb-1">
                      <Droplets className="w-4 h-4" />
                      <span className="font-cairo font-bold text-sm">{t('home.crop_details.water_needs')}</span>
                    </div>
                    <p className="font-cairo text-foreground text-sm">{selectedCrop.waterNeeds}</p>
                  </div>

                  <div className="bg-muted p-3 rounded-xl border border-border">
                    <div className="flex items-center gap-2 text-orange-500 mb-1">
                      <ThermometerSun className="w-4 h-4" />
                      <span className="font-cairo font-bold text-sm">{t('home.crop_details.difficulty')}</span>
                    </div>
                    <p className="font-cairo text-foreground text-sm">{selectedCrop.difficulty}</p>
                  </div>

                  <div className="bg-muted p-3 rounded-xl border border-border">
                    <div className="flex items-center gap-2 text-blue-500 mb-1">
                      <Sprout className="w-4 h-4" />
                      <span className="font-cairo font-bold text-sm">{t('home.crop_details.planting_method')}</span>
                    </div>
                    <p className="font-cairo text-foreground text-sm">{selectedCrop.plantingMethod}</p>
                  </div>

                  <div className="bg-muted p-3 rounded-xl border border-border">
                    <div className="flex items-center gap-2 text-purple-500 mb-1">
                      <Ruler className="w-4 h-4" />
                      <span className="font-cairo font-bold text-sm">{t('home.crop_details.spacing_depth')}</span>
                    </div>
                    <p className="font-cairo text-foreground text-sm text-xs">{t('home.crop_details.depth')}: {selectedCrop.depth}<br />{t('home.crop_details.spacing')}: {selectedCrop.spacing}</p>
                  </div>

                  <div className="col-span-2 bg-secondary p-4 rounded-xl border border-[var(--gold)]/30">
                    <h4 className="font-cairo font-bold text-[var(--green-deep)] dark:text-green-300 mb-2 flex items-center gap-2">
                      <Droplets className="w-4 h-4 text-[var(--gold)]" />
                      {t('home.crop_details.irrigation_schedule')}
                    </h4>
                    <p className="font-cairo text-foreground text-sm">{selectedCrop.irrigationSchedule}</p>
                  </div>
                </div>
              </>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </>
  );
};

export default HomePage;