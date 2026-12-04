import React, { useCallback, useEffect, useState } from 'react';
import { Edit3, Heart, ImagePlus, Plus, Trash2, X } from 'lucide-react';
import { apiRequest } from '../lib/api';
import { TimelineEvent } from '../types';
import { CoupleLayout } from '../components/CoupleLayout';

export function TimelinePage() {
  const [events, setEvents] = useState<TimelineEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<TimelineEvent | null>(null);

  const [title, setTitle] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [description, setDescription] = useState('');
  const [shortMessage, setShortMessage] = useState('');
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);

  const fetchTimeline = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiRequest<{ events: TimelineEvent[] }>('/api/timeline');
      setEvents(res.events);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchTimeline();
  }, [fetchTimeline]);

  const openModal = (ev?: TimelineEvent) => {
    if (ev) {
      setEditing(ev);
      setTitle(ev.title);
      setEventDate(ev.eventDate.slice(0, 10));
      setDescription(ev.description);
      setShortMessage(ev.shortMessage || '');
    } else {
      setEditing(null);
      setTitle('');
      setEventDate('');
      setDescription('');
      setShortMessage('');
    }
    setPhotoFile(null);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const fd = new FormData();
      fd.append('title', title);
      fd.append('eventDate', eventDate);
      fd.append('description', description);
      fd.append('shortMessage', shortMessage);
      if (photoFile) fd.append('photo', photoFile);

      if (editing) {
        await apiRequest(`/api/timeline/${editing.id}`, { method: 'PATCH', formData: fd });
      } else {
        await apiRequest('/api/timeline', { method: 'POST', formData: fd });
      }
      setModalOpen(false);
      await fetchTimeline();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Remover este acontecimento da linha do tempo?')) return;
    await apiRequest(`/api/timeline/${id}`, { method: 'DELETE' });
    await fetchTimeline();
  };

  return (
    <CoupleLayout>
      <div className="space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="font-serif-romantic text-4xl font-bold text-rose-950">Nossa História</h1>
            <p className="text-sm text-rose-800/80">
              Uma linha do tempo interativa dos capítulos mais bonitos do relacionamento de vocês.
            </p>
          </div>
          <button
            type="button"
            onClick={() => openModal()}
            className="inline-flex items-center gap-2 rounded-full bg-rose-600 px-5 py-2.5 text-xs sm:text-sm font-semibold text-white shadow-md hover:bg-rose-700"
          >
            <Plus className="w-4 h-4" /> Adicionar Momento
          </button>
        </div>

        {loading ? (
          <div className="py-12 text-center text-rose-700">Desenhando a linha do tempo...</div>
        ) : events.length === 0 ? (
          <div className="glass-romantic rounded-3xl p-12 text-center">
            <p className="font-serif-romantic text-2xl text-rose-950">
              Adicionem o primeiro marco da história de vocês!
            </p>
          </div>
        ) : (
          <div className="relative pl-6 sm:pl-0">
            <div className="absolute left-3 sm:left-1/2 top-0 bottom-0 w-0.5 bg-gradient-to-b from-rose-300 via-pink-400 to-purple-300" />

            <div className="space-y-10">
              {events.map((ev, idx) => {
                const isLeft = idx % 2 === 0;
                return (
                  <div
                    key={ev.id}
                    className={`relative flex flex-col sm:flex-row items-start ${
                      isLeft ? 'sm:flex-row' : 'sm:flex-row-reverse'
                    }`}
                  >
                    <div className="absolute -left-6 sm:left-1/2 sm:-translate-x-1/2 top-4 h-7 w-7 rounded-full bg-gradient-to-br from-rose-500 to-purple-600 text-white flex items-center justify-center shadow-md ring-4 ring-white z-10">
                      <Heart className="w-3.5 h-3.5 fill-current" />
                    </div>

                    <div className={`w-full sm:w-[46%] ${isLeft ? 'sm:pr-8' : 'sm:pl-8'}`}>
                      <div className="glass-romantic rounded-3xl p-6 shadow-sm hover:shadow-xl transition space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <span className="rounded-full bg-rose-100 px-3 py-1 text-xs font-semibold text-rose-700">
                            {new Date(ev.eventDate).toLocaleDateString('pt-BR')}
                          </span>
                          <div className="flex gap-1">
                            <button
                              type="button"
                              onClick={() => openModal(ev)}
                              className="p-1.5 rounded-full text-rose-700 hover:bg-rose-50"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleDelete(ev.id)}
                              className="p-1.5 rounded-full text-rose-700 hover:bg-rose-50"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        <h3 className="font-serif-romantic text-2xl font-bold text-rose-950">{ev.title}</h3>

                        {ev.photoUrl && (
                          <img
                            src={ev.photoUrl}
                            alt={ev.title}
                            className="w-full h-52 object-cover rounded-2xl border border-rose-100"
                          />
                        )}

                        <p className="text-sm text-rose-900/80 leading-relaxed">{ev.description}</p>

                        {ev.shortMessage && (
                          <p className="font-handwriting text-2xl text-rose-700 pt-1">“{ev.shortMessage}”</p>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-rose-950/60 backdrop-blur-sm p-4">
          <form onSubmit={(e) => void handleSave(e)} className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-serif-romantic text-2xl font-bold text-rose-950">
                {editing ? 'Editar Momento' : 'Novo Capítulo da História'}
              </h2>
              <button type="button" onClick={() => setModalOpen(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-rose-900 mb-1">Título</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ex: Nosso primeiro encontro"
                  className="w-full rounded-2xl border border-rose-200 px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-rose-900 mb-1">Data</label>
                <input
                  type="date"
                  required
                  value={eventDate}
                  onChange={(e) => setEventDate(e.target.value)}
                  className="w-full rounded-2xl border border-rose-200 px-3.5 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-rose-900 mb-1">Descrição do momento</label>
              <textarea
                required
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full rounded-2xl border border-rose-200 px-3.5 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-rose-900 mb-1">Pequena mensagem afetiva</label>
              <input
                type="text"
                value={shortMessage}
                onChange={(e) => setShortMessage(e.target.value)}
                placeholder="Ex: O dia em que tudo mudou."
                className="w-full rounded-2xl border border-rose-200 px-3.5 py-2.5 text-sm"
              />
            </div>

            <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-semibold text-rose-800">
              <ImagePlus className="w-4 h-4" />
              {photoFile ? photoFile.name : 'Adicionar foto deste dia'}
              <input type="file" accept="image/*" className="hidden" onChange={(e) => setPhotoFile(e.target.files?.[0] || null)} />
            </label>

            <button
              type="submit"
              disabled={saving}
              className="w-full rounded-full bg-rose-600 py-3 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
            >
              {saving ? 'Salvando...' : 'Eternizar na Linha do Tempo'}
            </button>
          </form>
        </div>
      )}
    </CoupleLayout>
  );
}
