import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Camera, Heart, KeyRound, Lock, Mail, ShieldCheck, Sparkles, UserPlus } from 'lucide-react';
import { apiRequest } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { Couple, CoupleEntitlements, User } from '../types';
import { FloatingHearts } from '../components/FloatingHearts';

function AuthShell({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  const { branding } = useAuth();
  return (
    <div className="min-h-screen relative flex flex-col justify-center py-10 px-4 sm:px-6">
      <FloatingHearts count={10} />
      <div className="relative z-10 max-w-xl w-full mx-auto">
        <div className="flex items-center justify-between mb-6">
          <Link to="/" className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-800 hover:text-rose-950">
            <ArrowLeft className="w-4 h-4" /> Voltar ao início
          </Link>
          <Link to="/" className="inline-flex items-center gap-2 font-serif-romantic text-xl font-bold text-rose-950">
            <span>{branding.logoEmoji}</span>
            <span>{branding.siteName}</span>
          </Link>
        </div>
        <div className="glass-romantic rounded-[2rem] p-6 sm:p-10 shadow-2xl shadow-rose-200/50">
          <h1 className="font-serif-romantic text-3xl sm:text-4xl font-bold text-rose-950 mb-1.5">{title}</h1>
          <p className="text-sm text-rose-800/80 mb-6">{subtitle}</p>
          {children}
        </div>
      </div>
    </div>
  );
}

export function LoginPage() {
  const { setSession } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await apiRequest<{
        token: string;
        user: User;
        couple: Couple | null;
        entitlements: CoupleEntitlements | null;
      }>('/api/auth/login', {
        method: 'POST',
        body: { email, password },
        token: null,
      });
      setSession(res);
      navigate(res.user.role === 'ADMIN' && !res.couple ? '/admin' : '/app');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao entrar.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell title="Entrar no nosso cantinho" subtitle="Que bom ter vocês de volta. Acesse suas memórias e cartas.">
      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
        {error && <div className="rounded-2xl bg-red-50 border border-red-200 p-3 text-xs text-red-700">{error}</div>}

        <div>
          <label className="block text-xs font-semibold text-rose-900 mb-1.5">E-mail</label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="voce@exemplo.com"
            className="w-full rounded-2xl border border-rose-200 bg-white/90 px-4 py-3 text-sm focus:border-rose-500 focus:outline-none"
          />
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="block text-xs font-semibold text-rose-900">Senha</label>
            <Link to="/esqueci-senha" className="text-xs font-medium text-rose-600 hover:underline">
              Esqueci minha senha
            </Link>
          </div>
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••"
            className="w-full rounded-2xl border border-rose-200 bg-white/90 px-4 py-3 text-sm focus:border-rose-500 focus:outline-none"
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-full bg-gradient-to-r from-rose-600 to-purple-600 py-3.5 text-sm font-semibold text-white shadow-md hover:opacity-95 transition disabled:opacity-60"
        >
          {submitting ? 'Entrando...' : 'Entrar no Espaço do Casal'}
        </button>

        <div className="rounded-2xl bg-rose-50/80 border border-rose-200/70 p-3.5 text-xs text-rose-900/80 space-y-1">
          <p className="font-semibold text-rose-950">Quer explorar o casal demonstração?</p>
          <p>E-mail: <code>ana@nossocantinho.com.br</code> · Senha: <code>Amor@2026</code></p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 text-xs text-rose-800">
          <Link to="/cadastro" className="font-semibold text-rose-600 hover:underline">
            Criar novo espaço do casal
          </Link>
          <Link to="/convite" className="font-semibold text-purple-700 hover:underline">
            Entrar com código de convite
          </Link>
        </div>
      </form>
    </AuthShell>
  );
}

export function RegisterPage() {
  const { setSession } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    partner1Name: '',
    partner2Name: '',
    email: '',
    password: '',
    relationshipStartDate: '',
    storyDescription: '',
    lgpdConsent: false,
  });
  const [partner1Avatar, setPartner1Avatar] = useState<File | null>(null);
  const [partner2Avatar, setPartner2Avatar] = useState<File | null>(null);
  const [coverPhoto, setCoverPhoto] = useState<File | null>(null);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append('partner1Name', form.partner1Name);
      fd.append('partner2Name', form.partner2Name);
      fd.append('email', form.email);
      fd.append('password', form.password);
      fd.append('relationshipStartDate', form.relationshipStartDate);
      fd.append('storyDescription', form.storyDescription);
      fd.append('lgpdConsent', String(form.lgpdConsent));
      if (partner1Avatar) fd.append('partner1Avatar', partner1Avatar);
      if (partner2Avatar) fd.append('partner2Avatar', partner2Avatar);
      if (coverPhoto) fd.append('coverPhoto', coverPhoto);

      const res = await apiRequest<{
        token: string;
        user: User;
        couple: Couple;
        entitlements: CoupleEntitlements;
      }>('/api/auth/register', {
        method: 'POST',
        formData: fd,
        token: null,
      });

      setSession(res);
      navigate('/app');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao criar espaço.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      title="Criar o espaço de vocês"
      subtitle="Em menos de dois minutos o cantinho particular do casal estará pronto com contador ao vivo e convite exclusivo."
    >
      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
        {error && <div className="rounded-2xl bg-red-50 border border-red-200 p-3 text-xs text-red-700">{error}</div>}

        <div className="grid sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-rose-900 mb-1">Nome da primeira pessoa</label>
            <input
              type="text"
              required
              value={form.partner1Name}
              onChange={(e) => setForm({ ...form, partner1Name: e.target.value })}
              placeholder="Ex: Ana Clara"
              className="w-full rounded-2xl border border-rose-200 bg-white/90 px-4 py-2.5 text-sm focus:border-rose-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-rose-900 mb-1">Nome da segunda pessoa</label>
            <input
              type="text"
              required
              value={form.partner2Name}
              onChange={(e) => setForm({ ...form, partner2Name: e.target.value })}
              placeholder="Ex: Pedro Henrique"
              className="w-full rounded-2xl border border-rose-200 bg-white/90 px-4 py-2.5 text-sm focus:border-rose-500 focus:outline-none"
            />
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-rose-900 mb-1">Seu e-mail</label>
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="ana@exemplo.com"
              className="w-full rounded-2xl border border-rose-200 bg-white/90 px-4 py-2.5 text-sm focus:border-rose-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-rose-900 mb-1">Senha</label>
            <input
              type="password"
              required
              minLength={6}
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              placeholder="Mínimo 6 caracteres"
              className="w-full rounded-2xl border border-rose-200 bg-white/90 px-4 py-2.5 text-sm focus:border-rose-500 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-rose-900 mb-1">Data em que começaram a namorar</label>
          <input
            type="date"
            required
            value={form.relationshipStartDate}
            onChange={(e) => setForm({ ...form, relationshipStartDate: e.target.value })}
            className="w-full rounded-2xl border border-rose-200 bg-white/90 px-4 py-2.5 text-sm focus:border-rose-500 focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-rose-900 mb-1">Pequena descrição da história de vocês</label>
          <textarea
            required
            rows={3}
            value={form.storyDescription}
            onChange={(e) => setForm({ ...form, storyDescription: e.target.value })}
            placeholder="Como vocês se conheceram e o que torna a história dos dois única..."
            className="w-full rounded-2xl border border-rose-200 bg-white/90 px-4 py-2.5 text-sm focus:border-rose-500 focus:outline-none"
          />
        </div>

        <div className="grid sm:grid-cols-3 gap-3">
          <label className="cursor-pointer rounded-2xl border border-dashed border-rose-300 bg-rose-50/50 p-3 text-center hover:bg-rose-50 transition">
            <Camera className="w-4 h-4 mx-auto text-rose-600 mb-1" />
            <span className="block text-[11px] font-semibold text-rose-900">Foto Perfil 1</span>
            <span className="block text-[10px] text-rose-600 truncate">
              {partner1Avatar ? partner1Avatar.name : 'Opcional'}
            </span>
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => setPartner1Avatar(e.target.files?.[0] || null)}
            />
          </label>

          <label className="cursor-pointer rounded-2xl border border-dashed border-rose-300 bg-rose-50/50 p-3 text-center hover:bg-rose-50 transition">
            <Camera className="w-4 h-4 mx-auto text-purple-600 mb-1" />
            <span className="block text-[11px] font-semibold text-rose-900">Foto Perfil 2</span>
            <span className="block text-[10px] text-rose-600 truncate">
              {partner2Avatar ? partner2Avatar.name : 'Opcional'}
            </span>
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => setPartner2Avatar(e.target.files?.[0] || null)}
            />
          </label>

          <label className="cursor-pointer rounded-2xl border border-dashed border-rose-300 bg-rose-50/50 p-3 text-center hover:bg-rose-50 transition">
            <Heart className="w-4 h-4 mx-auto text-rose-600 mb-1" />
            <span className="block text-[11px] font-semibold text-rose-900">Foto do Casal</span>
            <span className="block text-[10px] text-rose-600 truncate">
              {coverPhoto ? coverPhoto.name : 'Principal'}
            </span>
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => setCoverPhoto(e.target.files?.[0] || null)}
            />
          </label>
        </div>

        <label className="flex items-start gap-2.5 text-xs text-rose-900/80 cursor-pointer pt-1">
          <input
            type="checkbox"
            checked={form.lgpdConsent}
            onChange={(e) => setForm({ ...form, lgpdConsent: e.target.checked })}
            className="mt-0.5 rounded border-rose-300 text-rose-600 focus:ring-rose-500"
          />
          <span>
            Concordo com a{' '}
            <Link to="/privacidade" className="font-semibold text-rose-700 underline">
              Política de Privacidade e LGPD
            </Link>
            , sabendo que nossas cartas e fotografias são privadas do nosso casal.
          </span>
        </label>

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-full bg-gradient-to-r from-rose-600 to-purple-600 py-3.5 text-sm font-semibold text-white shadow-md hover:opacity-95 transition disabled:opacity-60"
        >
          {submitting ? 'Preparando nosso cantinho...' : 'Criar Nosso Espaço Romântico'}
        </button>

        <p className="text-center text-xs text-rose-800">
          Já tem conta?{' '}
          <Link to="/entrar" className="font-semibold text-rose-600 hover:underline">
            Entrar
          </Link>
        </p>
      </form>
    </AuthShell>
  );
}

export function InviteJoinPage() {
  const { code: routeCode } = useParams();
  const { setSession, refreshMe } = useAuth();
  const navigate = useNavigate();

  const [inviteCode, setInviteCode] = useState(routeCode || '');
  const [preview, setPreview] = useState<{
    partner1Name: string;
    partner2Name: string;
    slot2Taken: boolean;
  } | null>(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [avatar, setAvatar] = useState<File | null>(null);
  const [lgpdConsent, setLgpdConsent] = useState(false);
  const [error, setError] = useState('');
  const [loadingInvite, setLoadingInvite] = useState(false);

  const lookupCode = async (codeToLookup: string) => {
    if (!codeToLookup.trim()) return;
    setError('');
    setLoadingInvite(true);
    try {
      const res = await apiRequest<{
        couple: { partner1Name: string; partner2Name: string; slot2Taken: boolean };
      }>(`/api/auth/invite/${encodeURIComponent(codeToLookup.trim())}`, { token: null });
      setPreview(res.couple);
      setName((prev) => prev || res.couple.partner2Name);
    } catch (err) {
      setPreview(null);
      setError(err instanceof Error ? err.message : 'Código não encontrado.');
    } finally {
      setLoadingInvite(false);
    }
  };

  useEffect(() => {
    if (routeCode) {
      void lookupCode(routeCode);
    }
  }, [routeCode]);

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      const fd = new FormData();
      fd.append('inviteCode', inviteCode.trim().toUpperCase());
      fd.append('name', name);
      fd.append('email', email);
      fd.append('password', password);
      fd.append('lgpdConsent', String(lgpdConsent));
      if (avatar) fd.append('avatar', avatar);

      const res = await apiRequest<{
        token: string;
        user: User;
        entitlements: CoupleEntitlements;
      }>('/api/auth/join-invite', {
        method: 'POST',
        formData: fd,
        token: null,
      });

      setSession(res);
      await refreshMe();
      navigate('/app');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao entrar pelo convite.');
    }
  };

  return (
    <AuthShell
      title="Aceitar convite do seu amor"
      subtitle="Digite o código exclusivo recebido para entrar no espaço privado de vocês dois."
    >
      <div className="space-y-4">
        {error && <div className="rounded-2xl bg-red-50 border border-red-200 p-3 text-xs text-red-700">{error}</div>}

        <div className="flex gap-2">
          <input
            type="text"
            value={inviteCode}
            onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
            placeholder="Ex: AMOR2025"
            className="flex-1 rounded-2xl border border-rose-200 bg-white px-4 py-3 text-sm font-semibold tracking-widest uppercase focus:border-rose-500 focus:outline-none"
          />
          <button
            type="button"
            onClick={() => void lookupCode(inviteCode)}
            disabled={loadingInvite}
            className="rounded-2xl bg-rose-100 px-4 py-3 text-xs font-semibold text-rose-800 hover:bg-rose-200 transition"
          >
            {loadingInvite ? 'Buscando...' : 'Verificar'}
          </button>
        </div>

        {preview && (
          <div className="rounded-2xl bg-gradient-to-r from-rose-50 to-purple-50 border border-rose-200 p-4">
            <p className="text-xs font-semibold text-rose-700 mb-1 inline-flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5" /> Convite encontrado!
            </p>
            <p className="font-serif-romantic text-xl font-bold text-rose-950">
              {preview.partner1Name} está esperando por {preview.partner2Name}
            </p>
            {preview.slot2Taken && (
              <p className="text-xs text-amber-700 mt-1">Os dois parceiros já estão vinculados a este espaço.</p>
            )}
          </div>
        )}

        <form onSubmit={(e) => void handleJoin(e)} className="space-y-3 pt-2">
          <div>
            <label className="block text-xs font-semibold text-rose-900 mb-1">Seu nome</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-2xl border border-rose-200 bg-white px-4 py-2.5 text-sm focus:border-rose-500 focus:outline-none"
            />
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-rose-900 mb-1">Seu e-mail</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-2xl border border-rose-200 bg-white px-4 py-2.5 text-sm focus:border-rose-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-rose-900 mb-1">Crie sua senha</label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-2xl border border-rose-200 bg-white px-4 py-2.5 text-sm focus:border-rose-500 focus:outline-none"
              />
            </div>
          </div>

          <label className="block cursor-pointer rounded-2xl border border-dashed border-rose-300 bg-rose-50/40 p-3 text-center text-xs text-rose-800">
            <UserPlus className="w-4 h-4 mx-auto mb-1 text-rose-600" />
            {avatar ? avatar.name : 'Enviar sua foto de perfil (opcional)'}
            <input type="file" accept="image/*" className="hidden" onChange={(e) => setAvatar(e.target.files?.[0] || null)} />
          </label>

          <label className="flex items-start gap-2 text-xs text-rose-900/80 cursor-pointer">
            <input
              type="checkbox"
              checked={lgpdConsent}
              onChange={(e) => setLgpdConsent(e.target.checked)}
              className="mt-0.5 rounded border-rose-300 text-rose-600"
            />
            <span>Concordo com a Política de Privacidade (LGPD).</span>
          </label>

          <button
            type="submit"
            disabled={preview?.slot2Taken}
            className="w-full rounded-full bg-gradient-to-r from-rose-600 to-purple-600 py-3.5 text-sm font-semibold text-white shadow-md hover:opacity-95 transition disabled:opacity-50"
          >
            Entrar no Nosso Espaço
          </button>
        </form>
      </div>
    </AuthShell>
  );
}

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [devLink, setDevLink] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      const res = await apiRequest<{ message: string; devResetLink?: string }>('/api/auth/forgot-password', {
        method: 'POST',
        body: { email },
        token: null,
      });
      setMessage(res.message);
      if (res.devResetLink) setDevLink(res.devResetLink);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao solicitar redefinição.');
    }
  };

  return (
    <AuthShell title="Recuperar senha" subtitle="Informe seu e-mail para receber o link de redefinição segura.">
      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
        {error && <div className="rounded-2xl bg-red-50 border border-red-200 p-3 text-xs text-red-700">{error}</div>}
        {message && (
          <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 text-xs text-emerald-800 space-y-2">
            <p>{message}</p>
            {devLink && (
              <p>
                Link de ambiente local:{' '}
                <a href={devLink} className="font-bold underline break-all">
                  {devLink}
                </a>
              </p>
            )}
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold text-rose-900 mb-1.5">E-mail cadastrado</label>
          <div className="relative">
            <Mail className="w-4 h-4 text-rose-400 absolute left-3.5 top-3.5" />
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-2xl border border-rose-200 bg-white pl-10 pr-4 py-3 text-sm focus:border-rose-500 focus:outline-none"
            />
          </div>
        </div>

        <button
          type="submit"
          className="w-full rounded-full bg-rose-600 py-3.5 text-sm font-semibold text-white hover:bg-rose-700 transition"
        >
          Enviar instruções
        </button>
      </form>
    </AuthShell>
  );
}

export function ResetPasswordPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const token = params.get('token') || '';
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      const res = await apiRequest<{ message: string }>('/api/auth/reset-password', {
        method: 'POST',
        body: { token, password },
        token: null,
      });
      setMessage(res.message);
      setTimeout(() => navigate('/entrar'), 1600);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao redefinir senha.');
    }
  };

  return (
    <AuthShell title="Definir nova senha" subtitle="Escolha uma senha forte para proteger as memórias de vocês.">
      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
        {error && <div className="rounded-2xl bg-red-50 border border-red-200 p-3 text-xs text-red-700">{error}</div>}
        {message && <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-3 text-xs text-emerald-800">{message}</div>}

        <div>
          <label className="block text-xs font-semibold text-rose-900 mb-1.5">Nova senha</label>
          <div className="relative">
            <KeyRound className="w-4 h-4 text-rose-400 absolute left-3.5 top-3.5" />
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-2xl border border-rose-200 bg-white pl-10 pr-4 py-3 text-sm focus:border-rose-500 focus:outline-none"
            />
          </div>
        </div>

        <button
          type="submit"
          className="w-full rounded-full bg-rose-600 py-3.5 text-sm font-semibold text-white hover:bg-rose-700 transition"
        >
          Atualizar Senha
        </button>
      </form>
    </AuthShell>
  );
}

export function PrivacyLgpdPage() {
  const { branding } = useAuth();
  return (
    <AuthShell title="Privacidade e LGPD" subtitle={`Como o ${branding.siteName} protege os dados e memórias de cada casal.`}>
      <div className="space-y-4 text-sm text-rose-900/85 leading-relaxed">
        <div className="flex items-start gap-3 rounded-2xl bg-rose-50 p-4">
          <ShieldCheck className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
          <p>
            <strong>Isolamento estrito entre casais:</strong> todas as cartas, fotos, datas e momentos pertencem
            exclusivamente ao identificador privado do casal. Nenhum outro usuário tem acesso às suas informações.
          </p>
        </div>
        <div className="flex items-start gap-3 rounded-2xl bg-purple-50 p-4">
          <Lock className="w-5 h-5 text-purple-600 shrink-0 mt-0.5" />
          <p>
            <strong>Direitos do titular (LGPD):</strong> a qualquer momento, dentro de <em>Personalizar &gt; Privacidade</em>,
            você pode exportar uma cópia completa dos seus dados em JSON ou excluir definitivamente sua conta e mídias.
          </p>
        </div>
        <p className="text-xs text-rose-700/75">
          Senhas são protegidas com hash criptográfico bcrypt e requisições autenticadas por tokens JWT assinados.
        </p>
      </div>
    </AuthShell>
  );
}
