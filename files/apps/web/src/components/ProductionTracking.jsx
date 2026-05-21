import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Plus, Trash2, BarChart3, Table as TableIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext.jsx';
import { useSettings } from '@/contexts/SettingsContext.jsx';
import { db } from '@/lib/firebaseClient';
import { getDir, textAlignStart, borderAccent, isRtl } from '@/lib/i18nUtils.js';
import {
  collection,
  addDoc,
  deleteDoc,
  doc,
  getDocs,
  query,
  where,
  serverTimestamp
} from 'firebase/firestore';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

const dateLocale = { ar: 'ar-MA', en: 'en-US', fr: 'fr-FR' };

const ProductionTracking = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const { t, language } = useSettings();
  const dir = getDir(language);
  const align = textAlignStart(language);
  const thAlign = isRtl(language) ? 'text-right' : 'text-left';
  const accent = borderAccent(language);

  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [formData, setFormData] = useState({
    crop_name: '',
    quantity: '',
    price_per_unit: '',
    date: new Date().toISOString().split('T')[0],
  });

  const fetchRecords = async () => {
    if (!user) return;
    try {
      setLoading(true);
      const q = query(
        collection(db, 'production_records'),
        where('user_id', '==', user.uid)
      );
      const snapshot = await getDocs(q);
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

      data.sort((a, b) => {
        if (a.date < b.date) return 1;
        if (a.date > b.date) return -1;
        return 0;
      });

      setRecords(data);
    } catch (error) {
      console.error('Error fetching production records:', error);
      toast({ title: t('common.error'), description: t('production_tracking.fetch_error'), variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRecords();
  }, [user]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.crop_name || !formData.quantity || !formData.price_per_unit) {
      toast({ title: t('common.error'), description: t('production_tracking.fill_required'), variant: 'destructive' });
      return;
    }

    try {
      await addDoc(collection(db, 'production_records'), {
        crop_name: formData.crop_name,
        quantity: Number(formData.quantity),
        price_per_unit: Number(formData.price_per_unit),
        date: formData.date,
        user_id: user.uid,
        created: serverTimestamp()
      });

      toast({ title: '✅', description: t('production_tracking.record_added') });
      setIsDialogOpen(false);
      setFormData({ crop_name: '', quantity: '', price_per_unit: '', date: new Date().toISOString().split('T')[0] });
      fetchRecords();
    } catch (error) {
      console.error('Error creating record:', error);
      toast({ title: t('common.error'), description: t('production_tracking.add_error'), variant: 'destructive' });
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm(t('production_tracking.delete_confirm'))) return;
    try {
      await deleteDoc(doc(db, 'production_records', id));
      toast({ title: '✅', description: t('production_tracking.delete_success') });
      fetchRecords();
    } catch (error) {
      console.error('Error deleting record:', error);
      toast({ title: t('common.error'), description: t('production_tracking.delete_error'), variant: 'destructive' });
    }
  };

  const totalRevenue = records.reduce((sum, record) => sum + (record.quantity * record.price_per_unit), 0);

  const chartDataMap = records.reduce((acc, record) => {
    if (!acc[record.crop_name]) {
      acc[record.crop_name] = { name: record.crop_name, quantity: 0, revenue: 0 };
    }
    acc[record.crop_name].quantity += record.quantity;
    acc[record.crop_name].revenue += (record.quantity * record.price_per_unit);
    return acc;
  }, {});
  const chartData = Object.values(chartDataMap);

  const locale = dateLocale[language] || 'en-US';

  return (
    <div className="space-y-8" dir={dir}>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className={`bg-white rounded-xl shadow p-6 ${accent} border-[var(--gold)]`}>
          <p className={`font-cairo text-gray-500 mb-1 ${align}`}>{t('production_tracking.total_revenue')}</p>
          <h4 className={`text-3xl font-bold font-cairo text-[var(--green-deep)] ${align}`}>
            {totalRevenue.toLocaleString(locale)} {t('production_tracking.mad')}
          </h4>
        </div>
        <div className={`bg-white rounded-xl shadow p-6 ${accent} border-[var(--green-mid)]`}>
          <p className={`font-cairo text-gray-500 mb-1 ${align}`}>{t('production_tracking.total_records')}</p>
          <h4 className={`text-3xl font-bold font-cairo text-[var(--green-deep)] ${align}`}>
            {records.length} {t('production_tracking.record_unit')}
          </h4>
        </div>
        <div className={`bg-white rounded-xl shadow p-6 ${accent} border-[var(--green-light)] flex items-center justify-center`}>
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button className="w-full h-full bg-[var(--green-mid)] hover:bg-[var(--green-deep)] text-white font-cairo text-lg">
                <Plus className={`h-5 w-5 ${isRtl(language) ? 'ml-2' : 'mr-2'}`} />
                {t('production_tracking.add_record')}
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md" dir={dir}>
              <DialogHeader>
                <DialogTitle className={`font-cairo text-xl text-[var(--green-deep)] ${align}`}>
                  {t('production_tracking.add_record_title')}
                </DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4 mt-4">
                <div>
                  <Label className={`font-cairo ${align} block`}>{t('production_tracking.crop_label')}</Label>
                  <Input
                    value={formData.crop_name}
                    onChange={e => setFormData({ ...formData, crop_name: e.target.value })}
                    placeholder={t('production_tracking.crop_placeholder')}
                    className="font-cairo mt-1"
                    dir={dir}
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className={`font-cairo ${align} block`}>{t('production_tracking.quantity_kg')}</Label>
                    <Input
                      type="number"
                      value={formData.quantity}
                      onChange={e => setFormData({ ...formData, quantity: e.target.value })}
                      className="font-cairo mt-1"
                    />
                  </div>
                  <div>
                    <Label className={`font-cairo ${align} block`}>{t('production_tracking.price_unit')}</Label>
                    <Input
                      type="number"
                      step="0.01"
                      value={formData.price_per_unit}
                      onChange={e => setFormData({ ...formData, price_per_unit: e.target.value })}
                      className="font-cairo mt-1"
                    />
                  </div>
                </div>
                <div>
                  <Label className={`font-cairo ${align} block`}>{t('production_tracking.date_label')}</Label>
                  <Input
                    type="date"
                    value={formData.date}
                    onChange={e => setFormData({ ...formData, date: e.target.value })}
                    className="font-cairo mt-1"
                  />
                </div>
                <Button type="submit" className="w-full bg-[var(--gold)] hover:bg-[var(--gold-light)] text-white font-cairo mt-4">
                  {t('production_tracking.save_record')}
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-white rounded-xl shadow-lg p-6">
          <h3 className={`text-xl font-bold font-cairo text-[var(--green-deep)] mb-6 flex items-center gap-2 ${align}`}>
            <BarChart3 className="w-5 h-5" />
            {t('production_tracking.chart_by_crop')}
          </h3>
          <div className="h-64 w-full" dir="ltr">
            {chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 5, right: 0, bottom: 5, left: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                  <XAxis dataKey="name" tick={{ fontFamily: 'Cairo', fontSize: 12 }} />
                  <YAxis tick={{ fontFamily: 'Cairo', fontSize: 12 }} />
                  <Tooltip contentStyle={{ fontFamily: 'Cairo', borderRadius: '8px' }} />
                  <Bar dataKey="quantity" fill="var(--green-mid)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className={`h-full flex items-center justify-center text-gray-400 font-cairo ${align}`}>
                {t('production_tracking.no_chart_data')}
              </div>
            )}
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-lg p-6">
          <h3 className={`text-xl font-bold font-cairo text-[var(--green-deep)] mb-6 flex items-center gap-2 ${align}`}>
            <TableIcon className="w-5 h-5" />
            {t('production_tracking.records_table')}
          </h3>
          <div className="overflow-x-auto max-h-64">
            <table className="w-full">
              <thead className="sticky top-0 bg-white shadow-sm">
                <tr className="bg-[var(--sand)]">
                  <th className={`px-4 py-2 ${thAlign} font-cairo text-[var(--green-deep)]`}>{t('production_tracking.table_crop')}</th>
                  <th className={`px-4 py-2 ${thAlign} font-cairo text-[var(--green-deep)]`}>{t('production_tracking.table_quantity')}</th>
                  <th className={`px-4 py-2 ${thAlign} font-cairo text-[var(--green-deep)]`}>{t('production_tracking.table_revenue')}</th>
                  <th className={`px-4 py-2 ${thAlign} font-cairo text-[var(--green-deep)]`}>{t('production_tracking.table_date')}</th>
                  <th className="px-4 py-2 text-center font-cairo text-[var(--green-deep)]">{t('production_tracking.table_action')}</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan="5" className={`text-center py-4 font-cairo`}>{t('common.loading')}</td></tr>
                ) : records.length === 0 ? (
                  <tr><td colSpan="5" className={`text-center py-4 font-cairo text-gray-500`}>{t('production_tracking.no_records')}</td></tr>
                ) : (
                  records.map((record) => (
                    <tr key={record.id} className="border-b border-gray-100 hover:bg-gray-50">
                      <td className={`px-4 py-3 font-cairo font-bold ${align}`}>{record.crop_name}</td>
                      <td className={`px-4 py-3 font-cairo ${align}`}>{record.quantity} {t('production_tracking.kg')}</td>
                      <td className={`px-4 py-3 font-cairo text-[var(--green-mid)] ${align}`}>
                        {(record.quantity * record.price_per_unit).toLocaleString(locale)} {t('production_tracking.mad_short')}
                      </td>
                      <td className={`px-4 py-3 font-cairo text-sm text-gray-500 ${align}`}>
                        {new Date(record.date).toLocaleDateString(locale)}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <Button variant="ghost" size="sm" onClick={() => handleDelete(record.id)} className="text-red-500 hover:text-red-700 hover:bg-red-50">
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProductionTracking;
