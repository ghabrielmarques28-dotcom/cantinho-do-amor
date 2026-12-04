import React, { useCallback, useEffect, useState } from 'react';
import { Clock, Gift, HeartHandshake, Lock, Plus, Sparkles, Unlock, X } from 'lucide-react';
import { apiRequest } from '../lib/api';
import { Letter, SurpriseType } from '../types';
import { CoupleLayout } from '../components/CoupleLayout';
import { EnvelopeModal } from '../components/EnvelopeModal';

const SURPRISE_OPTIONS: Array<{ type: SurpriseType; label: string; desc: string; defaultPrompt: string }> = [
  {
    type: 'TIME_CAPSULE',
    label: 'Cápsula do Tempo (Nosso Futuro)',
    desc: 'Carta escrita hoje para abrir daqui a 1, 2 ou 5 anos.',
    defaultPrompt: 'Nosso futuro juntos',
  },
  {
    type: 'SCHEDULED',
    label: 'Mensagem Surpresa Programada',
    desc: 'Fica lacrada até a data escolhida por você.',
    defaultPrompt: 'Surpresa programada',
  },
  {
    type: 'OPEN_WHEN_SAD',
    label: 'Abra quando estiver triste',
    desc: 'Um abraço em forma de palavras para dias difíceis.',
    defaultPrompt: 'Para quando estiver triste',
  },
  {
    type: 'OPEN_WHEN_MISS',
    label: 'Abra quando sentir saudade',
    desc: 'Para encurtar qualquer distância entre vocês.',
    defaultPrompt: 'Para quando sentir saudade',
  },
  {
    type: 'NEXT_ANNIVERSARY',
    label: 'Para o próximo aniversário',
    desc: 'Surpresa especial para celebrar mais um ano juntos.',
    defaultPrompt: 'Para o nosso próximo aniversário',
  },
  {
    type: 'MEMORY_BOX',
    label: 'Caixa de Memórias',
    desc: 'Recordações preciosas guardadas com carinho.',
    defaultPrompt: 'Dentro da nossa caixa de memórias',
  },
];

export function SurprisesPage() {
  const [surprises, setSurprises] = useState<Letter[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Letter | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  const [surpriseType, setSurpriseType] = useState<SurpriseType>('TIME_CAPSULE');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [surprisePrompt, setSurprisePrompt] = useState('Abrir em 1 ano');
  const [unlockAt, setUnlockAt] = useState(() => {
    const d = new Date();
    d.setFullYear(d.getFullYear() + 1);
    return d.toISOString().slice(0, 10);
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const fetchSurprises = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiRequest<{ letters: Letter[] }>('/api/letters?surpriseOnly=true');
      setSurprises(res.letters);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchSurprises();
  }, [fetchSurprises]);

  const setYearsPreset = (years: number) => {
    const d = new Date();
    d.setFullYear(d.getFullYear() + years);
    setUnlockAt(d.toISOString().slice(0, 10));
    setSurprisePrompt(`Abrir daqui a ${years} ${years === 1 ? 'ano' : 'anos'}`);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const needsDate = surpriseType === 'TIME_CAPSULE' || surpriseType === 'SCHEDULED';
      await apiRequest('/api/letters', {
        method: 'POST',
        body: {
          title,
          content,
          category: surpriseType === 'TIME_CAPSULE' ? 'Cartas para o futuro' : 'Surpresas românticas',
          paperStyle: 'wax-seal',
          status: needsDate ? 'SCHEDULED' : 'PUBLISHED',
          surpriseType,
          surprisePrompt,
          unlockAt: needsDate && unlockAt ? new Date(`${unlockAt}T09:00:00`).toISOString() : null,
        },
      });
      setModalOpen(false);
      setTitle('');
      setContent('');
      await fetchSurprises();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao criar surpresa.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <CoupleLayout>
      <div className="space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="font-serif-romantic text-4xl font-bold text-rose-950">
              Surpresas & Cápsula do Tempo
            </h1>
            <p className="text-sm text-rose-800/80">
              Cartas lacradas para o futuro (1, 2 ou 5 anos), caixa de memórias e envelopes “Abra quando...”.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-rose-600 to-purple-600 px-5 py-2.5 text-xs sm:text-sm font-semibold text-white shadow-md hover:opacity-95"
          >
            <Plus className="w-4 h-4" /> Criar Surpresa / Cápsula
          </button>
        </div>

        {/* Destaque Nosso Futuro */}
        <section className="rounded-3xl bg-gradient-to-r from-rose-900 via-rose-800 to-purple-900 text-white p-6 sm:p-8 shadow-xl flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5" /> Nosso Futuro
            </span>
            <h2 className="font-serif-romantic text-3xl font-bold">Escrevam hoje para o casal que vocês serão amanhã</h2>
            <p className="text-xs sm:text-sm text-rose-100/85">
              Mensagens programadas ficam protegidas no servidor e só revelam seu conteúdo quando a data marcada chegar.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {[1, 2, 5].map((yr) => (
              <button
                key={yr}
                type="button"
                onClick={() => {
                  setSurpriseType('TIME_CAPSULE');
                  setYearsPreset(yr);
                  setModalOpen(true);
                }}
                className="rounded-2xl bg-white/15 hover:bg-white/25 border border-white/25 px-4 py-3 text-xs font-semibold transition"
              >
                Cápsula de {yr} {yr === 1 ? 'ano' : 'anos'}
              </button>
            ))}
          </div>
        </section>

        {loading ? (
          <div className="py-12 text-center text-rose-700">Carregando caixa de surpresas...</div>
        ) : surprises.length === 0 ? (
          <div className="glass-romantic rounded-3xl p-12 text-center space-y-2">
            <Gift className="w-10 h-10 mx-auto text-rose-400" />
            <p className="font-serif-romantic text-2xl font-bold text-rose-950">Nenhuma surpresa criada ainda</p>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {surprises.map((item) => {
              const locked = Boolean(item.isLocked);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelected(item)}
                  className="text-left glass-romantic rounded-3xl p-6 hover:shadow-xl transition flex flex-col justify-between border-rose-200"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <span className="inline-flex items-center gap-1 rounded-full bg-purple-100 px-3 py-1 text-[11px] font-semibold text-purple-800">
                        <HeartHandshake className="w-3 h-3" /> {item.surprisePrompt || item.category}
                      </span>
                      {locked ? (
                        <Lock className="w-4 h-4 text-rose-600" />
                      ) : (
                        <Unlock className="w-4 h-4 text-emerald-600" />
                      )}
                    </div>
                    <h3 className="font-serif-romantic text-2xl font-bold text-rose-950 mb-2">{item.title}</h3>
                    <p className="text-xs text-rose-800/75">
                      {locked && item.unlockAt
                        ? `Abre em ${new Date(item.unlockAt).toLocaleDateString('pt-BR', { dateStyle: 'long' })}`
                        : 'Pronta para ser aberta quando sentir vontade'}
                    </p>
                  </div>

                  <div className="mt-5 pt-3 border-t border-rose-100 flex items-center justify-between text-xs font-semibold text-rose-700">
                    <span>Por {item.author?.name.split(' ')[0]}</span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" /> {locked ? 'Selada' : 'Abrir envelope'}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {selected && <EnvelopeModal letter={selected} onClose={() => setSelected(null)} />}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-rose-950/60 backdrop-blur-sm p-4 overflow-y-auto">
          <form
            onSubmit={(e) => void handleCreate(e)}
            className="w-full max-w-lg rounded-3xl bg-white p-6 sm:p-8 shadow-2xl space-y-4 my-8"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-serif-romantic text-2xl font-bold text-rose-950">Nova Surpresa Virtual</h2>
              <button type="button" onClick={() => setModalOpen(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>

            {error && <div className="rounded-2xl bg-red-50 border border-red-200 p-3 text-xs text-red-700">{error}</div>}

            <div>
              <label className="block text-xs font-semibold text-rose-900 mb-1">Tipo de surpresa</label>
              <select
                value={surpriseType}
                onChange={(e) => {
                  const t = e.target.value as SurpriseType;
                  setSurpriseType(t);
                  const found = SURPRISE_OPTIONS.find((o) => o.type === t);
                  if (found) setSurprisePrompt(found.defaultPrompt);
                }}
                className="w-full rounded-2xl border border-rose-200 px-3.5 py-2.5 text-sm"
              >
                {SURPRISE_OPTIONS.map((opt) => (
                  <option key={opt.type} value={opt.type}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            {(surpriseType === 'TIME_CAPSULE' || surpriseType === 'SCHEDULED') && (
              <div className="rounded-2xl bg-rose-50/70 p-3.5 space-y-2">
                <div className="flex flex-wrap gap-2">
                  {[1, 2, 5].map((yr) => (
                    <button
                      key={yr}
                      type="button"
                      onClick={() => setYearsPreset(yr)}
                      className="rounded-full bg-white border border-rose-200 px-3 py-1 text-xs font-semibold text-rose-800 hover:bg-rose-100"
                    >
                      +{yr} {yr === 1 ? 'ano' : 'anos'}
                    </button>
                  ))}
                </div>
                <div>
                  <label className="block text-xs font-semibold text-rose-900 mb-1">Data de abertura</label>
                  <input
                    type="date"
                    required
                    value={unlockAt}
                    onChange={(e) => setUnlockAt(e.target.value)}
                    className="w-full rounded-2xl border border-rose-200 bg-white px-3.5 py-2 text-xs"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-rose-900 mb-1">Etiqueta do envelope</label>
              <input
                type="text"
                value={surprisePrompt}
                onChange={(e) => setSurprisePrompt(e.target.value)}
                placeholder="Ex: Abra quando sentir saudade"
                className="w-full rounded-2xl border border-rose-200 px-3.5 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-rose-900 mb-1">Título</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ex: Para nós dois em 2028"
                className="w-full rounded-2xl border border-rose-200 px-3.5 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-rose-900 mb-1">Mensagem secreta</label>
              <textarea
                required
                rows={6}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Escreva algo emocionante..."
                className="w-full rounded-2xl border border-rose-200 px-4 py-3 text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full rounded-full bg-rose-600 py-3 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
            >
              {saving ? 'Lacrado...' : 'Lacrar Surpresa'}
            </button>
          </form>
        </div>
      )}
    </CoupleLayout>
  );
}
