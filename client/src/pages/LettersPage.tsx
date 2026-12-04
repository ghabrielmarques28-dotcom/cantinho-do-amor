import React, { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Edit3,
  Heart,
  ImagePlus,
  MailOpen,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
  Wand2,
  X,
} from 'lucide-react';
import { apiRequest, LETTER_CATEGORIES, PAPER_STYLES } from '../lib/api';
import { calculateRelationshipDuration } from '../lib/relationship';
import { useAuth } from '../context/AuthContext';
import { Letter, LetterStatus } from '../types';
import { CoupleLayout } from '../components/CoupleLayout';
import { EnvelopeModal } from '../components/EnvelopeModal';

type AiTone = 'romântico' | 'emocionante' | 'profundo' | 'divertido' | 'apaixonado';
type AiLength = 'short' | 'medium' | 'long';
type RefineAction = 'regenerate' | 'more_emotional' | 'more_romantic' | 'longer' | 'shorter' | 'more_natural';

export function LettersPage() {
  const { couple, user, entitlements, refreshMe } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const [letters, setLetters] = useState<Letter[]>([]);
  const [loading, setLoading] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState('Todas');
  const [statusFilter, setStatusFilter] = useState<'ALL' | LetterStatus>('ALL');
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [search, setSearch] = useState('');

  const [readingLetter, setReadingLetter] = useState<Letter | null>(null);
  const [composerOpen, setComposerOpen] = useState(searchParams.get('nova') === '1');
  const [composerTab, setComposerTab] = useState<'manual' | 'ai'>('manual');
  const [editingId, setEditingId] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState<string>(LETTER_CATEGORIES[0]);
  const [paperStyle, setPaperStyle] = useState<string>(couple?.defaultLetterStyle || 'classic-parchment');
  const [letterDate, setLetterDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [generatedByAi, setGeneratedByAi] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  // Questionário da IA
  const partnerNameDefault =
    user?.partnerSlot === 1 ? couple?.partner2Name || '' : couple?.partner1Name || '';
  const durationObj = couple ? calculateRelationshipDuration(couple.relationshipStartDate) : null;
  const durationDefault = durationObj
    ? `${durationObj.years} anos, ${durationObj.months} meses e ${durationObj.days} dias`
    : '';

  const [aiForm, setAiForm] = useState({
    recipientName: partnerNameDefault,
    durationText: durationDefault,
    occasion: 'Declaração de amor espontânea',
    feelings: '',
    messageGoal: '',
    specialMemory: '',
    length: 'medium' as AiLength,
    tone: 'romântico' as AiTone,
  });
  const [aiPreview, setAiPreview] = useState<{ title: string; content: string; provider: string } | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState('');

  const fetchLetters = useCallback(async () => {
    setLoading(true);
    try {
      const q = new URLSearchParams();
      if (categoryFilter !== 'Todas') q.set('category', categoryFilter);
      if (statusFilter !== 'ALL') q.set('status', statusFilter);
      if (onlyFavorites) q.set('favorite', 'true');
      if (search.trim()) q.set('search', search.trim());

      const res = await apiRequest<{ letters: Letter[] }>(`/api/letters?${q.toString()}`);
      setLetters(res.letters.filter((l) => l.surpriseType === 'NONE'));
    } catch {
      // erro silencioso tratado na listagem
    } finally {
      setLoading(false);
    }
  }, [categoryFilter, statusFilter, onlyFavorites, search]);

  useEffect(() => {
    void fetchLetters();
  }, [fetchLetters]);

  const resetComposer = () => {
    setEditingId(null);
    setTitle('');
    setContent('');
    setCategory(LETTER_CATEGORIES[0]);
    setPaperStyle(couple?.defaultLetterStyle || 'classic-parchment');
    setLetterDate(new Date().toISOString().slice(0, 10));
    setPhotoFile(null);
    setGeneratedByAi(false);
    setAiPreview(null);
    setFormError('');
    setAiError('');
    setComposerTab('manual');
  };

  const openNewComposer = (tab: 'manual' | 'ai' = 'manual') => {
    resetComposer();
    setAiForm((prev) => ({
      ...prev,
      recipientName: prev.recipientName || partnerNameDefault,
      durationText: prev.durationText || durationDefault,
    }));
    setComposerTab(tab);
    setComposerOpen(true);
  };

  const openEditComposer = (letter: Letter) => {
    resetComposer();
    setEditingId(letter.id);
    setTitle(letter.title);
    setContent(letter.content);
    setCategory(letter.category);
    setPaperStyle(letter.paperStyle);
    setLetterDate(letter.letterDate.slice(0, 10));
    setGeneratedByAi(letter.generatedByAi);
    setComposerOpen(true);
  };

  const handleSaveLetter = async (targetStatus: LetterStatus) => {
    setFormError('');
    setSaving(true);
    try {
      const fd = new FormData();
      fd.append('title', title);
      fd.append('content', content);
      fd.append('category', category);
      fd.append('paperStyle', paperStyle);
      fd.append('letterDate', letterDate);
      fd.append('status', targetStatus);
      fd.append('generatedByAi', String(generatedByAi));
      if (photoFile) fd.append('photo', photoFile);

      if (editingId) {
        await apiRequest(`/api/letters/${editingId}`, { method: 'PATCH', formData: fd });
      } else {
        await apiRequest('/api/letters', { method: 'POST', formData: fd });
      }

      setComposerOpen(false);
      setSearchParams({});
      await fetchLetters();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Erro ao salvar carta.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleFavorite = async (letter: Letter) => {
    const res = await apiRequest<{ letter: Letter }>(`/api/letters/${letter.id}`, {
      method: 'PATCH',
      body: { isFavorite: !letter.isFavorite },
    });
    setLetters((prev) => prev.map((item) => (item.id === letter.id ? res.letter : item)));
    if (readingLetter?.id === letter.id) {
      setReadingLetter(res.letter);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Deseja remover esta carta?')) return;
    await apiRequest(`/api/letters/${id}`, { method: 'DELETE' });
    setLetters((prev) => prev.filter((item) => item.id !== id));
  };

  const handleGenerateAi = async (e: React.FormEvent) => {
    e.preventDefault();
    setAiError('');
    setAiLoading(true);
    try {
      const res = await apiRequest<{ title: string; content: string; provider: string }>('/api/ai/generate-letter', {
        method: 'POST',
        body: aiForm,
      });
      setAiPreview(res);
      await refreshMe();
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Não foi possível gerar a carta.');
    } finally {
      setAiLoading(false);
    }
  };

  const handleRefineAi = async (action: RefineAction) => {
    if (!aiPreview) return;
    setAiError('');
    setAiLoading(true);
    try {
      const res = await apiRequest<{ title: string; content: string; provider: string }>('/api/ai/refine-letter', {
        method: 'POST',
        body: {
          currentTitle: aiPreview.title,
          currentContent: aiPreview.content,
          action,
          context: aiForm,
        },
      });
      setAiPreview(res);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Erro ao refinar carta.');
    } finally {
      setAiLoading(false);
    }
  };

  const transferAiToEditor = () => {
    if (!aiPreview) return;
    setTitle(aiPreview.title);
    setContent(aiPreview.content);
    setGeneratedByAi(true);
    setComposerTab('manual');
  };

  return (
    <CoupleLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="font-serif-romantic text-4xl font-bold text-rose-950">Nossas Cartas</h1>
            <p className="text-sm text-rose-800/80">
              Palavras guardadas em papéis especiais, escritas à mão ou com auxílio da nossa IA romântica.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => openNewComposer('ai')}
              className="inline-flex items-center gap-2 rounded-full bg-purple-600 px-5 py-2.5 text-xs sm:text-sm font-semibold text-white shadow-md hover:bg-purple-700 transition"
            >
              <Sparkles className="w-4 h-4" /> Criar com IA
            </button>
            <button
              type="button"
              onClick={() => openNewComposer('manual')}
              className="inline-flex items-center gap-2 rounded-full bg-rose-600 px-5 py-2.5 text-xs sm:text-sm font-semibold text-white shadow-md hover:bg-rose-700 transition"
            >
              <Plus className="w-4 h-4" /> Escrever Carta
            </button>
          </div>
        </div>

        {/* Filtros */}
        <div className="glass-romantic rounded-3xl p-4 space-y-3">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-4 h-4 text-rose-400 absolute left-3.5 top-3" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar por título ou trecho..."
                className="w-full rounded-full border border-rose-200 bg-white pl-10 pr-4 py-2 text-xs sm:text-sm focus:border-rose-500 focus:outline-none"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'ALL' | LetterStatus)}
              className="rounded-full border border-rose-200 bg-white px-4 py-2 text-xs font-semibold text-rose-900 focus:outline-none"
            >
              <option value="ALL">Todas (Publicadas e Rascunhos)</option>
              <option value="PUBLISHED">Publicadas</option>
              <option value="DRAFT">Rascunhos</option>
            </select>

            <button
              type="button"
              onClick={() => setOnlyFavorites((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition ${
                onlyFavorites ? 'bg-rose-600 text-white' : 'bg-white border border-rose-200 text-rose-800'
              }`}
            >
              <Heart className={`w-3.5 h-3.5 ${onlyFavorites ? 'fill-current' : ''}`} /> Favoritas
            </button>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {['Todas', ...LETTER_CATEGORIES].map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                  categoryFilter === cat
                    ? 'bg-rose-900 text-white'
                    : 'bg-white/80 border border-rose-100 text-rose-900 hover:bg-rose-50'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Grade de Cartas */}
        {loading ? (
          <div className="py-12 text-center text-rose-700">Carregando envelopes...</div>
        ) : letters.length === 0 ? (
          <div className="glass-romantic rounded-3xl p-12 text-center space-y-3">
            <MailOpen className="w-10 h-10 mx-auto text-rose-400" />
            <h3 className="font-serif-romantic text-2xl font-bold text-rose-950">Nenhuma carta encontrada</h3>
            <p className="text-sm text-rose-800/75 max-w-md mx-auto">
              Comece escrevendo uma carta com suas próprias palavras ou experimente o nosso assistente romântico com IA.
            </p>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {letters.map((letter) => (
              <div
                key={letter.id}
                className={`rounded-3xl p-6 shadow-sm hover:shadow-xl transition flex flex-col justify-between relative paper-${letter.paperStyle}`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="rounded-full bg-rose-500/15 px-3 py-1 text-[11px] font-semibold">
                      {letter.category}
                    </span>
                    <div className="flex items-center gap-1.5">
                      {letter.status === 'DRAFT' && (
                        <span className="rounded-full bg-amber-100 text-amber-800 px-2.5 py-0.5 text-[10px] font-bold">
                          Rascunho
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => void handleToggleFavorite(letter)}
                        className="p-1 rounded-full hover:bg-rose-500/10"
                        title="Favoritar"
                      >
                        <Heart
                          className={`w-4 h-4 ${letter.isFavorite ? 'fill-rose-600 text-rose-600' : 'opacity-60'}`}
                        />
                      </button>
                    </div>
                  </div>

                  <h3 className="font-serif-romantic text-2xl font-bold mb-2 line-clamp-2">{letter.title}</h3>
                  <p className="text-xs leading-relaxed opacity-80 line-clamp-4 whitespace-pre-line">
                    {letter.content}
                  </p>
                </div>

                <div className="mt-5 pt-4 border-t border-current/15 flex items-center justify-between gap-2">
                  <div className="text-[11px] opacity-70">
                    {new Date(letter.letterDate).toLocaleDateString('pt-BR')} · {letter.author?.name.split(' ')[0]}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openEditComposer(letter)}
                      className="rounded-full p-1.5 hover:bg-black/10"
                      title="Editar"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDelete(letter.id)}
                      className="rounded-full p-1.5 hover:bg-black/10"
                      title="Excluir"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setReadingLetter(letter)}
                      className="rounded-full bg-rose-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-rose-700 transition"
                    >
                      Abrir Envelope
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Leitor em Envelope Físico */}
      {readingLetter && (
        <EnvelopeModal
          letter={readingLetter}
          onClose={() => setReadingLetter(null)}
          onToggleFavorite={(l) => void handleToggleFavorite(l)}
          onEdit={(l) => openEditComposer(l)}
        />
      )}

      {/* Modal Compositor Manual + IA */}
      {composerOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-rose-950/60 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="relative w-full max-w-3xl rounded-[2rem] bg-white p-6 sm:p-8 shadow-2xl my-8 max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-5">
              <div>
                <h2 className="font-serif-romantic text-3xl font-bold text-rose-950">
                  {editingId ? 'Editar Carta' : 'Nova Carta de Amor'}
                </h2>
                <p className="text-xs text-rose-700/80">
                  {entitlements
                    ? `Cartas com IA usadas neste mês: ${entitlements.aiLettersUsedMonth}/${entitlements.maxAiLettersMonth}`
                    : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setComposerOpen(false);
                  setSearchParams({});
                }}
                className="rounded-full p-2 text-rose-700 hover:bg-rose-50"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {!editingId && (
              <div className="flex gap-2 mb-6 bg-rose-50 p-1.5 rounded-full">
                <button
                  type="button"
                  onClick={() => setComposerTab('manual')}
                  className={`flex-1 rounded-full py-2 text-xs font-semibold transition ${
                    composerTab === 'manual' ? 'bg-white text-rose-900 shadow-sm' : 'text-rose-700'
                  }`}
                >
                  ✍️ Escrever Manualmente
                </button>
                <button
                  type="button"
                  onClick={() => setComposerTab('ai')}
                  className={`flex-1 rounded-full py-2 text-xs font-semibold transition inline-flex items-center justify-center gap-1.5 ${
                    composerTab === 'ai' ? 'bg-purple-600 text-white shadow-sm' : 'text-purple-800'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" /> Criar com Inteligência Artificial
                </button>
              </div>
            )}

            {composerTab === 'ai' ? (
              <div className="space-y-5">
                <form onSubmit={(e) => void handleGenerateAi(e)} className="space-y-4">
                  {aiError && (
                    <div className="rounded-2xl bg-red-50 border border-red-200 p-3 text-xs text-red-700">
                      {aiError}
                    </div>
                  )}

                  <div className="grid sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-rose-900 mb-1">
                        Para quem é a carta?
                      </label>
                      <input
                        type="text"
                        required
                        value={aiForm.recipientName}
                        onChange={(e) => setAiForm({ ...aiForm, recipientName: e.target.value })}
                        placeholder="Nome do seu amor"
                        className="w-full rounded-2xl border border-rose-200 px-3.5 py-2.5 text-sm focus:border-purple-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-rose-900 mb-1">
                        Há quanto tempo estão juntos?
                      </label>
                      <input
                        type="text"
                        value={aiForm.durationText}
                        onChange={(e) => setAiForm({ ...aiForm, durationText: e.target.value })}
                        placeholder="Ex: 2 anos e 4 meses"
                        className="w-full rounded-2xl border border-rose-200 px-3.5 py-2.5 text-sm focus:border-purple-500 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-rose-900 mb-1">Qual é a ocasião?</label>
                      <input
                        type="text"
                        required
                        value={aiForm.occasion}
                        onChange={(e) => setAiForm({ ...aiForm, occasion: e.target.value })}
                        placeholder="Ex: Aniversário de namoro, dia difícil, surpresa"
                        className="w-full rounded-2xl border border-rose-200 px-3.5 py-2.5 text-sm focus:border-purple-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-rose-900 mb-1">Como está se sentindo?</label>
                      <input
                        type="text"
                        required
                        value={aiForm.feelings}
                        onChange={(e) => setAiForm({ ...aiForm, feelings: e.target.value })}
                        placeholder="Ex: Muito grato, com saudade, emocionado"
                        className="w-full rounded-2xl border border-rose-200 px-3.5 py-2.5 text-sm focus:border-purple-500 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-rose-900 mb-1">
                      O que gostaria de transmitir?
                    </label>
                    <textarea
                      required
                      rows={2}
                      value={aiForm.messageGoal}
                      onChange={(e) => setAiForm({ ...aiForm, messageGoal: e.target.value })}
                      placeholder="Ex: Que mesmo nos dias corridos, ela é minha paz e meu maior orgulho"
                      className="w-full rounded-2xl border border-rose-200 px-3.5 py-2 text-sm focus:border-purple-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-rose-900 mb-1">
                      Lembrança especial para mencionar
                    </label>
                    <input
                      type="text"
                      value={aiForm.specialMemory}
                      onChange={(e) => setAiForm({ ...aiForm, specialMemory: e.target.value })}
                      placeholder="Ex: Quando dividimos um guarda-chuva rindo na Paulista"
                      className="w-full rounded-2xl border border-rose-200 px-3.5 py-2.5 text-sm focus:border-purple-500 focus:outline-none"
                    />
                  </div>

                  <div className="grid sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-rose-900 mb-1">Tamanho do texto</label>
                      <select
                        value={aiForm.length}
                        onChange={(e) => setAiForm({ ...aiForm, length: e.target.value as AiLength })}
                        className="w-full rounded-2xl border border-rose-200 px-3.5 py-2.5 text-sm"
                      >
                        <option value="short">Curto e marcante</option>
                        <option value="medium">Médio e envolvente</option>
                        <option value="long">Longo e profundo</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-rose-900 mb-1">Tom da carta</label>
                      <select
                        value={aiForm.tone}
                        onChange={(e) => setAiForm({ ...aiForm, tone: e.target.value as AiTone })}
                        className="w-full rounded-2xl border border-rose-200 px-3.5 py-2.5 text-sm"
                      >
                        <option value="romântico">Romântico</option>
                        <option value="emocionante">Emocionante</option>
                        <option value="profundo">Profundo</option>
                        <option value="divertido">Divertido</option>
                        <option value="apaixonado">Apaixonado</option>
                      </select>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={aiLoading}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-purple-600 to-rose-600 py-3 text-sm font-semibold text-white shadow-md hover:opacity-95 transition disabled:opacity-60"
                  >
                    <Wand2 className="w-4 h-4" />
                    {aiLoading ? 'Escrevendo com carinho...' : 'Gerar Carta Personalizada'}
                  </button>
                </form>

                {aiPreview && (
                  <div className="paper-rose-petal rounded-3xl p-6 space-y-4">
                    <div className="flex items-center justify-between text-xs text-rose-700">
                      <span className="font-semibold">Prévia Personalizada</span>
                      <span className="opacity-75">Motor: {aiPreview.provider}</span>
                    </div>
                    <h3 className="font-serif-romantic text-2xl font-bold text-rose-950">{aiPreview.title}</h3>
                    <p className="whitespace-pre-line text-sm leading-relaxed text-rose-950/90">
                      {aiPreview.content}
                    </p>

                    <div className="pt-3 border-t border-rose-200 flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={aiLoading}
                        onClick={() => void handleRefineAi('regenerate')}
                        className="inline-flex items-center gap-1 rounded-full bg-white border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-900 hover:bg-rose-50"
                      >
                        <RefreshCw className="w-3 h-3" /> Gerar novamente
                      </button>
                      <button
                        type="button"
                        disabled={aiLoading}
                        onClick={() => void handleRefineAi('more_emotional')}
                        className="rounded-full bg-white border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-900 hover:bg-rose-50"
                      >
                        Tornar mais emocionante
                      </button>
                      <button
                        type="button"
                        disabled={aiLoading}
                        onClick={() => void handleRefineAi('more_romantic')}
                        className="rounded-full bg-white border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-900 hover:bg-rose-50"
                      >
                        Deixar mais romântico
                      </button>
                      <button
                        type="button"
                        disabled={aiLoading}
                        onClick={() => void handleRefineAi('longer')}
                        className="rounded-full bg-white border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-900 hover:bg-rose-50"
                      >
                        Aumentar o texto
                      </button>
                      <button
                        type="button"
                        disabled={aiLoading}
                        onClick={() => void handleRefineAi('shorter')}
                        className="rounded-full bg-white border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-900 hover:bg-rose-50"
                      >
                        Resumir
                      </button>
                      <button
                        type="button"
                        disabled={aiLoading}
                        onClick={() => void handleRefineAi('more_natural')}
                        className="rounded-full bg-white border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-900 hover:bg-rose-50"
                      >
                        Tornar mais natural e pessoal
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={transferAiToEditor}
                      className="w-full rounded-full bg-rose-600 py-3 text-sm font-semibold text-white hover:bg-rose-700 transition"
                    >
                      Editar antes de salvar e escolher papel →
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-4">
                {formError && (
                  <div className="rounded-2xl bg-red-50 border border-red-200 p-3 text-xs text-red-700">
                    {formError}
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-rose-900 mb-1">Título da carta</label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Ex: Tudo o que eu queria te dizer hoje"
                    className="w-full rounded-2xl border border-rose-200 px-4 py-2.5 text-sm focus:border-rose-500 focus:outline-none"
                  />
                </div>

                <div className="grid sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-rose-900 mb-1">Categoria</label>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="w-full rounded-2xl border border-rose-200 px-3 py-2.5 text-xs"
                    >
                      {LETTER_CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-rose-900 mb-1">Estilo do papel</label>
                    <select
                      value={paperStyle}
                      onChange={(e) => setPaperStyle(e.target.value)}
                      className="w-full rounded-2xl border border-rose-200 px-3 py-2.5 text-xs"
                    >
                      {PAPER_STYLES.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-rose-900 mb-1">Data</label>
                    <input
                      type="date"
                      value={letterDate}
                      onChange={(e) => setLetterDate(e.target.value)}
                      className="w-full rounded-2xl border border-rose-200 px-3 py-2.5 text-xs"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-rose-900 mb-1">Texto da carta</label>
                  <textarea
                    rows={9}
                    required
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    placeholder="Escreva com o coração..."
                    className={`w-full rounded-3xl p-5 text-sm leading-relaxed focus:outline-none paper-${paperStyle}`}
                  />
                </div>

                <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-rose-200 bg-rose-50/70 px-4 py-2 text-xs font-semibold text-rose-800 hover:bg-rose-100">
                  <ImagePlus className="w-4 h-4" />
                  {photoFile ? photoFile.name : 'Anexar foto especial (opcional)'}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => setPhotoFile(e.target.files?.[0] || null)}
                  />
                </label>

                <div className="flex flex-wrap justify-end gap-3 pt-2">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => void handleSaveLetter('DRAFT')}
                    className="rounded-full border border-rose-200 px-5 py-2.5 text-xs sm:text-sm font-semibold text-rose-800 hover:bg-rose-50"
                  >
                    Salvar como Rascunho
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => void handleSaveLetter('PUBLISHED')}
                    className="rounded-full bg-rose-600 px-6 py-2.5 text-xs sm:text-sm font-semibold text-white shadow-md hover:bg-rose-700 disabled:opacity-60"
                  >
                    {saving ? 'Salvando...' : 'Publicar Carta'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </CoupleLayout>
  );
}
