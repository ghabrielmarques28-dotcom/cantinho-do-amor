import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Camera,
  Check,
  Copy,
  Crown,
  Download,
  Music,
  Palette,
  QrCode,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  apiRequest,
  formatBytes,
  formatMoneyBrl,
  PAPER_STYLES,
  THEME_PRESETS,
} from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { Couple, Plan } from '../types';
import { CoupleLayout } from '../components/CoupleLayout';

interface CheckoutSession {
  provider: 'PIX' | 'MERCADOPAGO';
  externalId: string;
  amountCents: number;
  pixCopyPaste: string;
  checkoutUrl?: string;
  sandboxMode: boolean;
}

export function SettingsPage() {
  const { couple, entitlements, refreshMe, logout } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    partner1Name: couple?.partner1Name || '',
    partner2Name: couple?.partner2Name || '',
    partner1Nickname: couple?.partner1Nickname || '',
    partner2Nickname: couple?.partner2Nickname || '',
    relationshipStartDate: couple?.relationshipStartDate.slice(0, 10) || '',
    storyDescription: couple?.storyDescription || '',
    romanticQuote: couple?.romanticQuote || '',
    themePreset: couple?.themePreset || 'rosa-classico',
    primaryColor: couple?.primaryColor || '#be123c',
    secondaryColor: couple?.secondaryColor || '#fdf2f8',
    accentColor: couple?.accentColor || '#9333ea',
    defaultLetterStyle: couple?.defaultLetterStyle || 'classic-parchment',
    homeLayout: couple?.homeLayout || 'romantic-hero',
    isPublicPreview: couple?.isPublicPreview || false,
  });

  const [plans, setPlans] = useState<Plan[]>([]);
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>('monthly');
  const [checkout, setCheckout] = useState<CheckoutSession | null>(null);
  const [copiedPix, setCopiedPix] = useState(false);

  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (couple) {
      setForm({
        partner1Name: couple.partner1Name,
        partner2Name: couple.partner2Name,
        partner1Nickname: couple.partner1Nickname || '',
        partner2Nickname: couple.partner2Nickname || '',
        relationshipStartDate: couple.relationshipStartDate.slice(0, 10),
        storyDescription: couple.storyDescription,
        romanticQuote: couple.romanticQuote,
        themePreset: couple.themePreset,
        primaryColor: couple.primaryColor,
        secondaryColor: couple.secondaryColor,
        accentColor: couple.accentColor,
        defaultLetterStyle: couple.defaultLetterStyle,
        homeLayout: couple.homeLayout,
        isPublicPreview: couple.isPublicPreview,
      });
    }
  }, [couple]);

  useEffect(() => {
    apiRequest<{ plans: Plan[] }>('/api/billing/plans', { token: null })
      .then((res) => setPlans(res.plans))
      .catch(() => {});
  }, []);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setFeedback('');
    setSaving(true);
    try {
      await apiRequest<{ couple: Couple }>('/api/couple/settings', {
        method: 'PATCH',
        body: {
          ...form,
          partner1Nickname: form.partner1Nickname || null,
          partner2Nickname: form.partner2Nickname || null,
        },
      });
      await refreshMe();
      setFeedback('Personalização salva com sucesso!');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar configurações.');
    } finally {
      setSaving(false);
    }
  };

  const handleUploadImage = async (target: 'coverPhoto' | 'partner1Avatar' | 'partner2Avatar', file: File) => {
    setError('');
    const fd = new FormData();
    fd.append('target', target);
    fd.append('file', file);
    try {
      await apiRequest('/api/couple/media/image', { method: 'POST', formData: fd });
      await refreshMe();
      setFeedback('Imagem atualizada com sucesso!');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao enviar imagem.');
    }
  };

  const handleUploadMusic = async (file: File) => {
    setError('');
    const fd = new FormData();
    fd.append('file', file);
    fd.append('title', file.name.replace(/\.[^.]+$/, ''));
    try {
      await apiRequest('/api/couple/media/audio', { method: 'POST', formData: fd });
      await refreshMe();
      setFeedback('Música de fundo atualizada!');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao enviar música.');
    }
  };

  const handleRegenerateInvite = async () => {
    await apiRequest('/api/couple/regenerate-invite', { method: 'POST' });
    await refreshMe();
    setFeedback('Novo código de convite gerado!');
  };

  const startCheckout = async (provider: 'PIX' | 'MERCADOPAGO') => {
    setError('');
    try {
      const res = await apiRequest<{ checkout: CheckoutSession }>('/api/billing/checkout', {
        method: 'POST',
        body: { planCode: 'PREMIUM', billingCycle, provider },
      });
      setCheckout(res.checkout);
      if (res.checkout.checkoutUrl) {
        window.open(res.checkout.checkoutUrl, '_blank', 'noopener');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao iniciar pagamento.');
    }
  };

  const confirmSandboxPayment = async () => {
    if (!checkout) return;
    await apiRequest('/api/billing/confirm-sandbox', {
      method: 'POST',
      body: { externalId: checkout.externalId, billingCycle },
    });
    setCheckout(null);
    await refreshMe();
    setFeedback('Plano Nosso Universo Premium ativado com sucesso!');
  };

  const handleExportLgpd = async () => {
    const res = await apiRequest<Record<string, unknown>>('/api/couple/export');
    const blob = new Blob([JSON.stringify(res, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nosso-cantinho-${couple?.slug || 'dados'}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDeleteAccount = async () => {
    if (
      !window.confirm(
        'Atenção: isso excluirá definitivamente todo o espaço, cartas, fotos e contas deste casal conforme a LGPD. Deseja continuar?'
      )
    ) {
      return;
    }
    await apiRequest('/api/couple/account', { method: 'DELETE' });
    logout();
    navigate('/');
  };

  const premiumPlan = plans.find((p) => p.code === 'PREMIUM');

  return (
    <CoupleLayout>
      <div className="space-y-8 max-w-5xl mx-auto">
        <div>
          <h1 className="font-serif-romantic text-4xl font-bold text-rose-950">Personalização & Planos</h1>
          <p className="text-sm text-rose-800/80">
            Deixem o espaço com a cara de vocês, gerenciem o plano e os direitos de privacidade (LGPD).
          </p>
        </div>

        {feedback && (
          <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 text-xs font-semibold text-emerald-800">
            {feedback}
          </div>
        )}
        {error && (
          <div className="rounded-2xl bg-red-50 border border-red-200 p-4 text-xs font-semibold text-red-700">
            {error}
          </div>
        )}

        {/* Mídias do Casal */}
        <section className="glass-romantic rounded-3xl p-6 sm:p-8 space-y-5">
          <h2 className="font-serif-romantic text-2xl font-bold text-rose-950 flex items-center gap-2">
            <Camera className="w-5 h-5 text-rose-600" /> Fotos de Capa e Perfis
          </h2>
          <div className="grid sm:grid-cols-3 gap-4">
            <label className="cursor-pointer rounded-2xl border border-dashed border-rose-300 bg-white/80 p-4 text-center hover:bg-rose-50 transition">
              <span className="text-xs font-semibold text-rose-900 block mb-1">Foto de Capa do Casal</span>
              <span className="text-[11px] text-rose-600">Clique para alterar</span>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => e.target.files?.[0] && void handleUploadImage('coverPhoto', e.target.files[0])}
              />
            </label>
            <label className="cursor-pointer rounded-2xl border border-dashed border-rose-300 bg-white/80 p-4 text-center hover:bg-rose-50 transition">
              <span className="text-xs font-semibold text-rose-900 block mb-1">
                Avatar {couple?.partner1Name.split(' ')[0]}
              </span>
              <span className="text-[11px] text-rose-600">Clique para alterar</span>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => e.target.files?.[0] && void handleUploadImage('partner1Avatar', e.target.files[0])}
              />
            </label>
            <label className="cursor-pointer rounded-2xl border border-dashed border-rose-300 bg-white/80 p-4 text-center hover:bg-rose-50 transition">
              <span className="text-xs font-semibold text-rose-900 block mb-1">
                Avatar {couple?.partner2Name.split(' ')[0]}
              </span>
              <span className="text-[11px] text-rose-600">Clique para alterar</span>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => e.target.files?.[0] && void handleUploadImage('partner2Avatar', e.target.files[0])}
              />
            </label>
          </div>
        </section>

        {/* Formulário de Identidade e Tema */}
        <form onSubmit={(e) => void handleSaveSettings(e)} className="glass-romantic rounded-3xl p-6 sm:p-8 space-y-6">
          <h2 className="font-serif-romantic text-2xl font-bold text-rose-950 flex items-center gap-2">
            <Palette className="w-5 h-5 text-purple-600" /> História, Apelidos e Visual
          </h2>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-rose-900 mb-1">Nome Parceiro 1</label>
              <input
                type="text"
                value={form.partner1Name}
                onChange={(e) => setForm({ ...form, partner1Name: e.target.value })}
                className="w-full rounded-2xl border border-rose-200 bg-white px-4 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-rose-900 mb-1">Apelido carinhoso 1</label>
              <input
                type="text"
                value={form.partner1Nickname}
                onChange={(e) => setForm({ ...form, partner1Nickname: e.target.value })}
                placeholder="Ex: Meu bem"
                className="w-full rounded-2xl border border-rose-200 bg-white px-4 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-rose-900 mb-1">Nome Parceiro 2</label>
              <input
                type="text"
                value={form.partner2Name}
                onChange={(e) => setForm({ ...form, partner2Name: e.target.value })}
                className="w-full rounded-2xl border border-rose-200 bg-white px-4 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-rose-900 mb-1">Apelido carinhoso 2</label>
              <input
                type="text"
                value={form.partner2Nickname}
                onChange={(e) => setForm({ ...form, partner2Nickname: e.target.value })}
                placeholder="Ex: Vida"
                className="w-full rounded-2xl border border-rose-200 bg-white px-4 py-2.5 text-sm"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-rose-900 mb-1">Frase de destaque</label>
              <input
                type="text"
                value={form.romanticQuote}
                onChange={(e) => setForm({ ...form, romanticQuote: e.target.value })}
                className="w-full rounded-2xl border border-rose-200 bg-white px-4 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-rose-900 mb-1">Início do relacionamento</label>
              <input
                type="date"
                value={form.relationshipStartDate}
                onChange={(e) => setForm({ ...form, relationshipStartDate: e.target.value })}
                className="w-full rounded-2xl border border-rose-200 bg-white px-4 py-2.5 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-rose-900 mb-1">Nossa história resumida</label>
            <textarea
              rows={3}
              value={form.storyDescription}
              onChange={(e) => setForm({ ...form, storyDescription: e.target.value })}
              className="w-full rounded-2xl border border-rose-200 bg-white px-4 py-2.5 text-sm"
            />
          </div>

          {/* Temas */}
          <div>
            <label className="block text-xs font-semibold text-rose-900 mb-2">
              Tema Visual {!entitlements?.allowCustomThemes && '(Temas extras disponíveis no Premium)'}
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {THEME_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() =>
                    setForm({
                      ...form,
                      themePreset: preset.id,
                      primaryColor: preset.primaryColor,
                      secondaryColor: preset.secondaryColor,
                      accentColor: preset.accentColor,
                    })
                  }
                  className={`rounded-2xl p-3 text-left border transition ${
                    form.themePreset === preset.id
                      ? 'border-rose-600 bg-white shadow-md'
                      : 'border-rose-100 bg-white/60'
                  }`}
                >
                  <div className="flex gap-1.5 mb-2">
                    <span className="h-4 w-4 rounded-full" style={{ background: preset.primaryColor }} />
                    <span className="h-4 w-4 rounded-full" style={{ background: preset.accentColor }} />
                  </div>
                  <span className="text-xs font-semibold text-rose-950">{preset.name}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="grid sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-rose-900 mb-1">Cor Principal</label>
              <input
                type="color"
                value={form.primaryColor}
                onChange={(e) => setForm({ ...form, primaryColor: e.target.value })}
                className="h-10 w-full rounded-xl border border-rose-200 bg-white p-1"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-rose-900 mb-1">Estilo padrão das cartas</label>
              <select
                value={form.defaultLetterStyle}
                onChange={(e) => setForm({ ...form, defaultLetterStyle: e.target.value })}
                className="w-full rounded-2xl border border-rose-200 bg-white px-3 py-2.5 text-xs"
              >
                {PAPER_STYLES.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-rose-900 mb-1">Aparência da página inicial</label>
              <select
                value={form.homeLayout}
                onChange={(e) =>
                  setForm({
                    ...form,
                    homeLayout: e.target.value as 'romantic-hero' | 'polaroid-album' | 'minimal-editorial',
                  })
                }
                className="w-full rounded-2xl border border-rose-200 bg-white px-3 py-2.5 text-xs"
              >
                <option value="romantic-hero">Capa Romântica em Destaque</option>
                <option value="polaroid-album">Álbum Polaroid</option>
                <option value="minimal-editorial">Editorial Minimalista</option>
              </select>
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs font-medium text-rose-900">
            <input
              type="checkbox"
              checked={form.isPublicPreview}
              onChange={(e) => setForm({ ...form, isPublicPreview: e.target.checked })}
              className="rounded border-rose-300 text-rose-600"
            />
            Permitir visualização pública no link /casal/{couple?.slug} (rascunhos e cápsulas continuam privados)
          </label>

          <button
            type="submit"
            disabled={saving}
            className="rounded-full bg-rose-600 px-7 py-3 text-sm font-semibold text-white shadow-md hover:bg-rose-700 disabled:opacity-60"
          >
            {saving ? 'Salvando...' : 'Salvar Personalização'}
          </button>
        </form>

        {/* Música & Convite */}
        <section className="grid md:grid-cols-2 gap-6">
          <div className="glass-romantic rounded-3xl p-6 space-y-4">
            <h3 className="font-serif-romantic text-2xl font-bold text-rose-950 flex items-center gap-2">
              <Music className="w-5 h-5 text-purple-600" /> Música de Fundo
            </h3>
            <p className="text-xs text-rose-800/80">
              {couple?.backgroundMusicTitle
                ? `Tocando atualmente: ${couple.backgroundMusicTitle}`
                : 'O player possui uma melodia romântica nativa, ou você pode enviar a música do casal (Premium).'}
            </p>
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-purple-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-purple-700">
              <Music className="w-4 h-4" /> Enviar MP3 do Casal
              <input
                type="file"
                accept="audio/*"
                className="hidden"
                onChange={(e) => e.target.files?.[0] && void handleUploadMusic(e.target.files[0])}
              />
            </label>
          </div>

          <div className="glass-romantic rounded-3xl p-6 space-y-4">
            <h3 className="font-serif-romantic text-2xl font-bold text-rose-950 flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-rose-600" /> Convite & Endereço Exclusivo
            </h3>
            <p className="text-xs text-rose-800/80">
              Link exclusivo: <strong>/casal/{couple?.slug}</strong> · Código de convite:{' '}
              <strong>{couple?.inviteCode}</strong>
            </p>
            <button
              type="button"
              onClick={() => void handleRegenerateInvite()}
              className="inline-flex items-center gap-2 rounded-full border border-rose-200 bg-white px-4 py-2 text-xs font-semibold text-rose-800 hover:bg-rose-50"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Gerar novo código de convite
            </button>
          </div>
        </section>

        {/* Planos & Checkout Brasileiro (Pix / Mercado Pago) */}
        <section id="planos" className="glass-romantic rounded-3xl p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-serif-romantic text-3xl font-bold text-rose-950 flex items-center gap-2">
                <Crown className="w-6 h-6 text-amber-500" /> Plano Atual: {entitlements?.planName}
              </h2>
              <p className="text-xs text-rose-800/80 mt-1">
                Uso atual: {entitlements?.photosCount}/{entitlements?.maxPhotos} fotos ·{' '}
                {formatBytes(entitlements?.storageUsedBytes || 0)} armazenados ·{' '}
                {entitlements?.aiLettersUsedMonth}/{entitlements?.maxAiLettersMonth} cartas com IA neste mês.
              </p>
            </div>

            {entitlements?.planCode === 'FREE' && (
              <div className="inline-flex rounded-full bg-rose-100 p-1 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setBillingCycle('monthly')}
                  className={`rounded-full px-4 py-1.5 ${
                    billingCycle === 'monthly' ? 'bg-white text-rose-900 shadow-sm' : 'text-rose-700'
                  }`}
                >
                  Mensal
                </button>
                <button
                  type="button"
                  onClick={() => setBillingCycle('yearly')}
                  className={`rounded-full px-4 py-1.5 ${
                    billingCycle === 'yearly' ? 'bg-white text-rose-900 shadow-sm' : 'text-rose-700'
                  }`}
                >
                  Anual (Economize)
                </button>
              </div>
            )}
          </div>

          {entitlements?.planCode === 'FREE' && premiumPlan && (
            <div className="rounded-3xl bg-gradient-to-br from-rose-900 to-purple-900 text-white p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
              <div className="space-y-1.5">
                <span className="text-xs uppercase tracking-wider text-amber-300 font-semibold">
                  {premiumPlan.name}
                </span>
                <p className="font-serif-romantic text-3xl font-bold">
                  {formatMoneyBrl(
                    billingCycle === 'yearly' ? premiumPlan.priceYearlyCents : premiumPlan.priceMonthlyCents
                  )}{' '}
                  <span className="text-sm font-normal text-rose-200">
                    /{billingCycle === 'yearly' ? 'ano' : 'mês'}
                  </span>
                </p>
                <p className="text-xs text-rose-100/85 max-w-md">{premiumPlan.description}</p>
              </div>

              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={() => void startCheckout('PIX')}
                  className="inline-flex items-center gap-2 rounded-full bg-emerald-500 px-5 py-3 text-xs font-bold text-white hover:bg-emerald-600 transition"
                >
                  <QrCode className="w-4 h-4" /> Assinar com Pix
                </button>
                <button
                  type="button"
                  onClick={() => void startCheckout('MERCADOPAGO')}
                  className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-3 text-xs font-bold text-rose-950 hover:bg-rose-50 transition"
                >
                  Mercado Pago
                </button>
              </div>
            </div>
          )}

          {checkout && (
            <div className="rounded-3xl bg-white border-2 border-emerald-200 p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-serif-romantic text-2xl font-bold text-emerald-900">
                  Pagamento via {checkout.provider} — {formatMoneyBrl(checkout.amountCents)}
                </h3>
                <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800">
                  {checkout.sandboxMode ? 'Modo Sandbox Pronto' : 'Produção'}
                </span>
              </div>
              <p className="text-xs text-slate-600">Código Pix Copia e Cola gerado no padrão EMV:</p>
              <div className="flex gap-2">
                <input
                  readOnly
                  value={checkout.pixCopyPaste}
                  className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-mono"
                />
                <button
                  type="button"
                  onClick={async () => {
                    await navigator.clipboard.writeText(checkout.pixCopyPaste);
                    setCopiedPix(true);
                    setTimeout(() => setCopiedPix(false), 2000);
                  }}
                  className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white inline-flex items-center gap-1"
                >
                  {copiedPix ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedPix ? 'Copiado' : 'Copiar Pix'}
                </button>
              </div>
              {checkout.sandboxMode && (
                <button
                  type="button"
                  onClick={() => void confirmSandboxPayment()}
                  className="rounded-full bg-emerald-600 px-6 py-2.5 text-xs font-semibold text-white hover:bg-emerald-700"
                >
                  Simular Confirmação do Pagamento (Sandbox)
                </button>
              )}
            </div>
          )}
        </section>

        {/* Privacidade & LGPD */}
        <section className="glass-romantic rounded-3xl p-6 sm:p-8 space-y-4 border-rose-200">
          <h2 className="font-serif-romantic text-2xl font-bold text-rose-950 flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-rose-600" /> Privacidade e Direitos LGPD
          </h2>
          <p className="text-xs text-rose-800/80">
            Vocês têm controle total sobre as memórias do casal: exporte uma cópia completa a qualquer momento ou exclua
            definitivamente a conta.
          </p>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => void handleExportLgpd()}
              className="inline-flex items-center gap-2 rounded-full border border-rose-200 bg-white px-5 py-2.5 text-xs font-semibold text-rose-900 hover:bg-rose-50"
            >
              <Download className="w-4 h-4" /> Exportar Nossos Dados (JSON)
            </button>
            <button
              type="button"
              onClick={() => void handleDeleteAccount()}
              className="inline-flex items-center gap-2 rounded-full border border-red-200 bg-red-50 px-5 py-2.5 text-xs font-semibold text-red-700 hover:bg-red-100"
            >
              <Trash2 className="w-4 h-4" /> Excluir Espaço Definitivamente
            </button>
          </div>
        </section>
      </div>
    </CoupleLayout>
  );
}
