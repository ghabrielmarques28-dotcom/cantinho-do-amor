import React, { useCallback, useEffect, useState } from 'react';
import { CalendarHeart, Edit3, Plus, Trash2, X } from 'lucide-react';
import { apiRequest, IMPORTANT_DATE_TYPES } from '../lib/api';
import { getDateCountdownInfo } from '../lib/relationship';
import { ImportantDate } from '../types';
import { CoupleLayout } from '../components/CoupleLayout';

export function DatesPage() {
  const [dates, setDates] = useState<ImportantDate[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ImportantDate | null>(null);

  const [title, setTitle] = useState('');
  const [dateType, setDateType] = useState<string>(IMPORTANT_DATE_TYPES[0]);
  const [eventDate, setEventDate] = useState('');
  const [isRecurring, setIsRecurring] = useState(true);
  const [notes, setNotes] = useState('');

  const fetchDates = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiRequest<{ dates: ImportantDate[] }>('/api/dates');
      setDates(res.dates);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchDates();
  }, [fetchDates]);

  const openModal = (item?: ImportantDate) => {
    if (item) {
      setEditing(item);
      setTitle(item.title);
      setDateType(item.dateType);
      setEventDate(item.eventDate.slice(0, 10));
      setIsRecurring(item.isRecurring);
      setNotes(item.notes || '');
    } else {
      setEditing(null);
      setTitle('');
      setDateType(IMPORTANT_DATE_TYPES[0]);
      setEventDate('');
      setIsRecurring(true);
      setNotes('');
    }
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = { title, dateType, eventDate, isRecurring, notes };
    if (editing) {
      await apiRequest(`/api/dates/${editing.id}`, { method: 'PATCH', body: payload });
    } else {
      await apiRequest('/api/dates', { method: 'POST', body: payload });
    }
    setModalOpen(false);
    await fetchDates();
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Remover esta data importante?')) return;
    await apiRequest(`/api/dates/${id}`, { method: 'DELETE' });
    await fetchDates();
  };

  const now = new Date();
  const enriched = dates.map((d) => ({ item: d, info: getDateCountdownInfo(d.eventDate, d.isRecurring, now) }));
  const upcoming = enriched.filter((e) => e.info.isFuture || e.info.isToday).sort((a, b) => a.info.daysUntil - b.info.daysUntil);
  const pastHistory = enriched.filter((e) => e.info.elapsedDays >= 0).sort((a, b) => b.info.original.getTime() - a.info.original.getTime());

  return (
    <CoupleLayout>
      <div className="space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="font-serif-romantic text-4xl font-bold text-rose-950">Nossas Datas</h1>
            <p className="text-sm text-rose-800/80">
              Contagem regressiva para os próximos marcos e histórico das datas que mudaram a vida de vocês.
            </p>
          </div>
          <button
            type="button"
            onClick={() => openModal()}
            className="inline-flex items-center gap-2 rounded-full bg-rose-600 px-5 py-2.5 text-xs sm:text-sm font-semibold text-white shadow-md hover:bg-rose-700"
          >
            <Plus className="w-4 h-4" /> Nova Data Especial
          </button>
        </div>

        {loading ? (
          <div className="py-12 text-center text-rose-700">Carregando calendário do casal...</div>
        ) : (
          <>
            <section className="space-y-4">
              <h2 className="font-serif-romantic text-2xl font-bold text-rose-950">Contagens Regressivas</h2>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {upcoming.map(({ item, info }) => (
                  <div
                    key={item.id}
                    className="glass-romantic rounded-3xl p-6 flex flex-col justify-between shadow-sm hover:shadow-lg transition"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span className="rounded-full bg-rose-100 px-3 py-1 text-[11px] font-semibold text-rose-700">
                          {item.dateType}
                        </span>
                        <div className="flex gap-1">
                          <button type="button" onClick={() => openModal(item)} className="p-1 text-rose-700 hover:bg-rose-50 rounded-full">
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button type="button" onClick={() => void handleDelete(item.id)} className="p-1 text-rose-700 hover:bg-rose-50 rounded-full">
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                      <h3 className="font-serif-romantic text-2xl font-bold text-rose-950">{item.title}</h3>
                      {item.notes && <p className="text-xs text-rose-800/75 mt-1">{item.notes}</p>}
                    </div>

                    <div className="mt-5 rounded-2xl bg-gradient-to-r from-rose-50 to-purple-50 p-4 border border-rose-200/70 flex items-center justify-between">
                      <div>
                        <span className="text-[11px] text-rose-700 block">Faltam</span>
                        <strong className="font-serif-romantic text-2xl text-rose-900">
                          {info.isToday ? 'É Hoje! 🎉' : `${info.daysUntil} ${info.daysUntil === 1 ? 'dia' : 'dias'}`}
                        </strong>
                      </div>
                      <span className="text-xs font-semibold text-purple-800">
                        {info.nextOccurrence.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section className="space-y-4">
              <h2 className="font-serif-romantic text-2xl font-bold text-rose-950">Histórico de Datas Vividas</h2>
              <div className="glass-romantic rounded-3xl divide-y divide-rose-100">
                {pastHistory.map(({ item, info }) => (
                  <div key={item.id} className="p-5 flex flex-wrap items-center justify-between gap-4">
                    <div className="flex items-center gap-3.5">
                      <div className="h-11 w-11 rounded-2xl bg-rose-100 text-rose-700 flex items-center justify-center">
                        <CalendarHeart className="w-5 h-5" />
                      </div>
                      <div>
                        <p className="font-serif-romantic text-xl font-bold text-rose-950">{item.title}</p>
                        <p className="text-xs text-rose-800/75">
                          {item.dateType} · {info.original.toLocaleDateString('pt-BR', { dateStyle: 'long' })}
                        </p>
                      </div>
                    </div>
                    <span className="rounded-full bg-purple-50 border border-purple-200 px-3.5 py-1 text-xs font-semibold text-purple-800">
                      há {info.elapsedDays} dias
                    </span>
                  </div>
                ))}
              </div>
            </section>
          </>
        )}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-rose-950/60 backdrop-blur-sm p-4">
          <form onSubmit={(e) => void handleSave(e)} className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-serif-romantic text-2xl font-bold text-rose-950">
                {editing ? 'Editar Data' : 'Nova Data Importante'}
              </h2>
              <button type="button" onClick={() => setModalOpen(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-rose-900 mb-1">Título</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ex: Nosso primeiro beijo"
                className="w-full rounded-2xl border border-rose-200 px-4 py-2.5 text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-rose-900 mb-1">Tipo</label>
                <select
                  value={dateType}
                  onChange={(e) => setDateType(e.target.value)}
                  className="w-full rounded-2xl border border-rose-200 px-3 py-2.5 text-xs"
                >
                  {IMPORTANT_DATE_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-rose-900 mb-1">Data</label>
                <input
                  type="date"
                  required
                  value={eventDate}
                  onChange={(e) => setEventDate(e.target.value)}
                  className="w-full rounded-2xl border border-rose-200 px-3 py-2 text-xs"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-rose-900 mb-1">Lembrança / Observação</label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full rounded-2xl border border-rose-200 px-3.5 py-2 text-sm"
              />
            </div>

            <label className="flex items-center gap-2 text-xs font-medium text-rose-900">
              <input
                type="checkbox"
                checked={isRecurring}
                onChange={(e) => setIsRecurring(e.target.checked)}
                className="rounded border-rose-300 text-rose-600"
              />
              Repetir contagem regressiva todos os anos
            </label>

            <button type="submit" className="w-full rounded-full bg-rose-600 py-3 text-sm font-semibold text-white">
              Salvar Data
            </button>
          </form>
        </div>
      )}
    </CoupleLayout>
  );
}
