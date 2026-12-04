import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Activity,
  BarChart3,
  Crown,
  Heart,
  LogOut,
  Palette,
  Settings,
  Shield,
  Users,
} from 'lucide-react';
import { apiRequest, formatBytes, formatMoneyBrl } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { Plan, PlatformBranding } from '../types';

interface AdminOverview {
  stats: {
    totalUsers: number;
    totalCouples: number;
    totalLetters: number;
    totalPhotos: number;
    totalTimelineEvents: number;
    activePremiumCount: number;
    estimatedMrrCents: number;
    totalStorageBytes: number;
  };
  recentLogs: Array<{
    id: string;
    level: string;
    category: string;
    message: string;
    createdAt: string;
  }>;
}

interface AdminCoupleRow {
  id: string;
  slug: string;
  partner1Name: string;
  partner2Name: string;
  storageUsedBytes: number;
  createdAt: string;
  members: Array<{ id: string; name: string; email: string }>;
  subscription: { status: string; plan: { code: 'FREE' | 'PREMIUM'; name: string } } | null;
  _count: { letters: number; photos: number; timelineEvents: number };
}

interface AdminUserRow {
  id: string;
  name: string;
  email: string;
  role: string;
  lastLoginAt: string | null;
  createdAt: string;
  couple: { slug: string } | null;
}

export function AdminLoginPage() {
  const { setSession } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      const res = await apiRequest<{
        token: string;
        user: { id: string; name: string; email: string; role: 'USER' | 'ADMIN'; coupleId: string | null; partnerSlot: number | null; avatarUrl: string | null };
      }>('/api/auth/login', {
        method: 'POST',
        body: { email, password },
        token: null,
      });

      if (res.user.role !== 'ADMIN') {
        setError('Esta área é restrita a administradores autorizados.');
        return;
      }

      setSession({ token: res.token, user: res.user, couple: null, entitlements: null });
      navigate('/admin');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Credenciais inválidas.');
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center p-4">
      <form
        onSubmit={(e) => void handleLogin(e)}
        className="w-full max-w-md rounded-3xl bg-slate-900 border border-slate-800 p-8 space-y-5 shadow-2xl"
      >
        <div className="flex items-center gap-3">
          <div className="h-11 w-11 rounded-2xl bg-rose-600 flex items-center justify-center">
            <Shield className="w-6 h-6" />
          </div>
          <div>
            <h1 className="font-serif-romantic text-2xl font-bold">Administração</h1>
            <p className="text-xs text-slate-400">Acesso independente do proprietário</p>
          </div>
        </div>

        {error && <div className="rounded-2xl bg-red-950 border border-red-700 p-3 text-xs text-red-200">{error}</div>}

        <div>
          <label className="block text-xs font-semibold text-slate-300 mb-1">E-mail Administrativo</label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white focus:border-rose-500 focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-300 mb-1">Senha</label>
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white focus:border-rose-500 focus:outline-none"
          />
        </div>

        <button
          type="submit"
          className="w-full rounded-full bg-rose-600 py-3 text-sm font-semibold text-white hover:bg-rose-700 transition"
        >
          Acessar Painel Administrativo
        </button>

        <div className="text-center text-xs text-slate-400">
          <Link to="/" className="hover:text-white underline">
            Voltar para a página inicial
          </Link>
        </div>
      </form>
    </div>
  );
}

export function AdminPage() {
  const { user, logout, refreshBranding } = useAuth();
  const navigate = useNavigate();

  const [tab, setTab] = useState<'overview' | 'couples' | 'users' | 'plans' | 'settings' | 'logs'>('overview');
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [couples, setCouples] = useState<AdminCoupleRow[]>([]);
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [settings, setSettings] = useState<PlatformBranding | null>(null);
  const [logs, setLogs] = useState<AdminOverview['recentLogs']>([]);
  const [logLevel, setLogLevel] = useState('ALL');
  const [notice, setNotice] = useState('');

  const loadAll = useCallback(async () => {
    const [ov, cp, us, pl, st, lg] = await Promise.all([
      apiRequest<AdminOverview>('/api/admin/overview'),
      apiRequest<{ couples: AdminCoupleRow[] }>('/api/admin/couples'),
      apiRequest<{ users: AdminUserRow[] }>('/api/admin/users'),
      apiRequest<{ plans: Plan[] }>('/api/admin/plans'),
      apiRequest<{ settings: PlatformBranding }>('/api/admin/settings'),
      apiRequest<{ logs: AdminOverview['recentLogs'] }>(`/api/admin/logs?level=${logLevel}`),
    ]);
    setOverview(ov);
    setCouples(cp.couples);
    setUsers(us.users);
    setPlans(pl.plans);
    setSettings(st.settings);
    setLogs(lg.logs);
  }, [logLevel]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleToggleCouplePlan = async (coupleId: string, nextPlan: 'FREE' | 'PREMIUM') => {
    await apiRequest(`/api/admin/couples/${coupleId}/subscription`, {
      method: 'PATCH',
      body: { planCode: nextPlan, status: 'ACTIVE' },
    });
    setNotice(`Plano do casal atualizado para ${nextPlan}.`);
    await loadAll();
  };

  const handleSavePlan = async (plan: Plan) => {
    await apiRequest(`/api/admin/plans/${plan.id}`, {
      method: 'PATCH',
      body: {
        name: plan.name,
        priceMonthlyCents: Number(plan.priceMonthlyCents),
        priceYearlyCents: Number(plan.priceYearlyCents),
        maxPhotos: Number(plan.maxPhotos),
        maxStorageMb: Number(plan.maxStorageMb),
        maxAiLettersMonth: Number(plan.maxAiLettersMonth),
        allowAi: plan.allowAi,
        allowCustomThemes: plan.allowCustomThemes,
        allowMusic: plan.allowMusic,
      },
    });
    setNotice(`Plano ${plan.name} atualizado!`);
    await loadAll();
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    await apiRequest('/api/admin/settings', {
      method: 'PATCH',
      body: settings,
    });
    await refreshBranding();
    setNotice('Identidade visual e configurações gerais atualizadas em toda a plataforma!');
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="border-b border-slate-800 bg-slate-900/80 backdrop-blur-md sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="h-9 w-9 rounded-xl bg-rose-600 flex items-center justify-center">
              <Shield className="w-5 h-5 text-white" />
            </span>
            <div>
              <span className="font-serif-romantic text-xl font-bold text-white">Painel do Proprietário</span>
              <span className="block text-[11px] text-slate-400">{user?.email}</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link to="/" className="text-xs text-slate-300 hover:text-white">
              Ver Site Público
            </Link>
            <button
              type="button"
              onClick={() => {
                logout();
                navigate('/admin/login');
              }}
              className="inline-flex items-center gap-1.5 rounded-full bg-slate-800 px-3.5 py-1.5 text-xs font-semibold hover:bg-slate-700"
            >
              <LogOut className="w-3.5 h-3.5" /> Sair
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        {/* Navegação */}
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'overview', label: 'Visão Geral', icon: BarChart3 },
            { id: 'couples', label: 'Casais & Assinaturas', icon: Heart },
            { id: 'users', label: 'Usuários', icon: Users },
            { id: 'plans', label: 'Planos & Limites', icon: Crown },
            { id: 'settings', label: 'Identidade & Configs', icon: Palette },
            { id: 'logs', label: 'Logs & Erros', icon: Activity },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id as typeof tab)}
                className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition ${
                  tab === item.id ? 'bg-rose-600 text-white' : 'bg-slate-900 border border-slate-800 text-slate-300'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {item.label}
              </button>
            );
          })}
        </div>

        {notice && (
          <div className="rounded-2xl bg-emerald-950 border border-emerald-700 p-3 text-xs text-emerald-200">
            {notice}
          </div>
        )}

        {tab === 'overview' && overview && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { label: 'Casais Cadastrados', value: overview.stats.totalCouples },
                { label: 'Usuários Totais', value: overview.stats.totalUsers },
                { label: 'Assinaturas Premium', value: overview.stats.activePremiumCount },
                { label: 'MRR Estimado', value: formatMoneyBrl(overview.stats.estimatedMrrCents) },
                { label: 'Cartas Escritas', value: overview.stats.totalLetters },
                { label: 'Fotos na Galeria', value: overview.stats.totalPhotos },
                { label: 'Marcos na História', value: overview.stats.totalTimelineEvents },
                { label: 'Armazenamento Total', value: formatBytes(overview.stats.totalStorageBytes) },
              ].map((kpi) => (
                <div key={kpi.label} className="rounded-3xl bg-slate-900 border border-slate-800 p-5">
                  <span className="text-xs text-slate-400">{kpi.label}</span>
                  <p className="font-serif-romantic text-3xl font-bold text-white mt-1">{kpi.value}</p>
                </div>
              ))}
            </div>

            <div className="rounded-3xl bg-slate-900 border border-slate-800 p-6">
              <h2 className="font-serif-romantic text-2xl font-bold mb-4">Atividade Recente do Sistema</h2>
              <div className="space-y-2 text-xs">
                {overview.recentLogs.map((l) => (
                  <div key={l.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-950 px-4 py-2.5">
                    <span>
                      <strong className={l.level === 'ERROR' ? 'text-red-400' : 'text-rose-400'}>[{l.category}]</strong>{' '}
                      {l.message}
                    </span>
                    <span className="text-slate-500">{new Date(l.createdAt).toLocaleString('pt-BR')}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {tab === 'couples' && (
          <div className="rounded-3xl bg-slate-900 border border-slate-800 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-800 text-slate-400">
                <tr>
                  <th className="p-4">Casal / URL</th>
                  <th className="p-4">Membros</th>
                  <th className="p-4">Conteúdo</th>
                  <th className="p-4">Armazenamento</th>
                  <th className="p-4">Plano</th>
                  <th className="p-4">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {couples.map((c) => {
                  const code = c.subscription?.plan.code || 'FREE';
                  return (
                    <tr key={c.id}>
                      <td className="p-4">
                        <strong className="text-sm text-white block">
                          {c.partner1Name} & {c.partner2Name}
                        </strong>
                        <span className="text-slate-400">/casal/{c.slug}</span>
                      </td>
                      <td className="p-4 text-slate-300">
                        {c.members.map((m) => m.email).join(', ') || 'Sem membros'}
                      </td>
                      <td className="p-4 text-slate-300">
                        {c._count.letters} cartas · {c._count.photos} fotos
                      </td>
                      <td className="p-4 text-slate-300">{formatBytes(c.storageUsedBytes)}</td>
                      <td className="p-4">
                        <span
                          className={`rounded-full px-2.5 py-1 font-bold ${
                            code === 'PREMIUM' ? 'bg-amber-500/20 text-amber-300' : 'bg-slate-800 text-slate-300'
                          }`}
                        >
                          {code}
                        </span>
                      </td>
                      <td className="p-4">
                        <button
                          type="button"
                          onClick={() => void handleToggleCouplePlan(c.id, code === 'PREMIUM' ? 'FREE' : 'PREMIUM')}
                          className="rounded-full bg-rose-600 px-3 py-1.5 font-semibold text-white hover:bg-rose-700"
                        >
                          Mudar para {code === 'PREMIUM' ? 'FREE' : 'PREMIUM'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'users' && (
          <div className="rounded-3xl bg-slate-900 border border-slate-800 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-800 text-slate-400">
                <tr>
                  <th className="p-4">Nome</th>
                  <th className="p-4">E-mail</th>
                  <th className="p-4">Papel</th>
                  <th className="p-4">Espaço</th>
                  <th className="p-4">Último Acesso</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {users.map((u) => (
                  <tr key={u.id}>
                    <td className="p-4 font-semibold text-white">{u.name}</td>
                    <td className="p-4 text-slate-300">{u.email}</td>
                    <td className="p-4">{u.role}</td>
                    <td className="p-4 text-slate-400">{u.couple ? `/casal/${u.couple.slug}` : '—'}</td>
                    <td className="p-4 text-slate-400">
                      {u.lastLoginAt ? new Date(u.lastLoginAt).toLocaleString('pt-BR') : 'Nunca'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'plans' && (
          <div className="grid md:grid-cols-2 gap-6">
            {plans.map((p) => (
              <div key={p.id} className="rounded-3xl bg-slate-900 border border-slate-800 p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-serif-romantic text-2xl font-bold text-white">{p.name}</h3>
                  <span className="rounded-full bg-slate-800 px-3 py-1 text-xs font-bold">{p.code}</span>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <label>
                    <span className="text-slate-400 block mb-1">Mensal (centavos)</span>
                    <input
                      type="number"
                      value={p.priceMonthlyCents}
                      onChange={(e) =>
                        setPlans((prev) =>
                          prev.map((x) => (x.id === p.id ? { ...x, priceMonthlyCents: Number(e.target.value) } : x))
                        )
                      }
                      className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2"
                    />
                  </label>
                  <label>
                    <span className="text-slate-400 block mb-1">Limite Fotos</span>
                    <input
                      type="number"
                      value={p.maxPhotos}
                      onChange={(e) =>
                        setPlans((prev) =>
                          prev.map((x) => (x.id === p.id ? { ...x, maxPhotos: Number(e.target.value) } : x))
                        )
                      }
                      className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2"
                    />
                  </label>
                  <label>
                    <span className="text-slate-400 block mb-1">Armazenamento (MB)</span>
                    <input
                      type="number"
                      value={p.maxStorageMb}
                      onChange={(e) =>
                        setPlans((prev) =>
                          prev.map((x) => (x.id === p.id ? { ...x, maxStorageMb: Number(e.target.value) } : x))
                        )
                      }
                      className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2"
                    />
                  </label>
                  <label>
                    <span className="text-slate-400 block mb-1">Cartas IA / mês</span>
                    <input
                      type="number"
                      value={p.maxAiLettersMonth}
                      onChange={(e) =>
                        setPlans((prev) =>
                          prev.map((x) => (x.id === p.id ? { ...x, maxAiLettersMonth: Number(e.target.value) } : x))
                        )
                      }
                      className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2"
                    />
                  </label>
                </div>

                <div className="flex flex-wrap gap-4 text-xs">
                  <label className="flex items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={p.allowAi}
                      onChange={(e) =>
                        setPlans((prev) => prev.map((x) => (x.id === p.id ? { ...x, allowAi: e.target.checked } : x)))
                      }
                    />
                    IA Liberada
                  </label>
                  <label className="flex items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={p.allowCustomThemes}
                      onChange={(e) =>
                        setPlans((prev) =>
                          prev.map((x) => (x.id === p.id ? { ...x, allowCustomThemes: e.target.checked } : x))
                        )
                      }
                    />
                    Temas Exclusivos
                  </label>
                  <label className="flex items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={p.allowMusic}
                      onChange={(e) =>
                        setPlans((prev) =>
                          prev.map((x) => (x.id === p.id ? { ...x, allowMusic: e.target.checked } : x))
                        )
                      }
                    />
                    Música MP3
                  </label>
                </div>

                <button
                  type="button"
                  onClick={() => void handleSavePlan(p)}
                  className="rounded-full bg-rose-600 px-5 py-2 text-xs font-semibold text-white hover:bg-rose-700"
                >
                  Salvar Limites do Plano
                </button>
              </div>
            ))}
          </div>
        )}

        {tab === 'settings' && settings && (
          <form
            onSubmit={(e) => void handleSaveSettings(e)}
            className="rounded-3xl bg-slate-900 border border-slate-800 p-6 sm:p-8 space-y-5 max-w-2xl"
          >
            <h2 className="font-serif-romantic text-2xl font-bold flex items-center gap-2">
              <Settings className="w-5 h-5 text-rose-400" /> Identidade Visual White-Label & Configurações Gerais
            </h2>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-slate-400 mb-1">Nome da Plataforma</label>
                <input
                  type="text"
                  value={settings.siteName}
                  onChange={(e) => setSettings({ ...settings, siteName: e.target.value })}
                  className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Ícone / Emoji da Marca</label>
                <input
                  type="text"
                  value={settings.logoEmoji}
                  onChange={(e) => setSettings({ ...settings, logoEmoji: e.target.value })}
                  className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3.5 py-2.5 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs text-slate-400 mb-1">Slogan / Subtítulo Público</label>
              <input
                type="text"
                value={settings.tagline}
                onChange={(e) => setSettings({ ...settings, tagline: e.target.value })}
                className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3.5 py-2.5 text-sm"
              />
            </div>

            <div className="flex flex-wrap gap-6 text-xs">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={settings.allowRegistrations}
                  onChange={(e) => setSettings({ ...settings, allowRegistrations: e.target.checked })}
                />
                Permitir novos cadastros de casais
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={settings.maintenanceMode}
                  onChange={(e) => setSettings({ ...settings, maintenanceMode: e.target.checked })}
                />
                Modo manutenção
              </label>
            </div>

            <button
              type="submit"
              className="rounded-full bg-rose-600 px-6 py-2.5 text-xs font-semibold text-white hover:bg-rose-700"
            >
              Salvar Identidade da Plataforma
            </button>
          </form>
        )}

        {tab === 'logs' && (
          <div className="rounded-3xl bg-slate-900 border border-slate-800 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-serif-romantic text-2xl font-bold">Erros & Auditoria</h2>
              <select
                value={logLevel}
                onChange={(e) => setLogLevel(e.target.value)}
                className="rounded-xl bg-slate-950 border border-slate-700 px-3 py-1.5 text-xs"
              >
                <option value="ALL">Todos os níveis</option>
                <option value="INFO">INFO</option>
                <option value="WARN">WARN</option>
                <option value="ERROR">ERROR</option>
              </select>
            </div>
            <div className="space-y-2 text-xs">
              {logs.map((l) => (
                <div key={l.id} className="rounded-xl bg-slate-950 p-3 flex items-center justify-between gap-4">
                  <span>
                    <strong className={l.level === 'ERROR' ? 'text-red-400' : 'text-emerald-400'}>
                      [{l.level}] {l.category}:
                    </strong>{' '}
                    {l.message}
                  </span>
                  <span className="text-slate-500 shrink-0">{new Date(l.createdAt).toLocaleString('pt-BR')}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
