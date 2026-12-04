import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CalendarHeart,
  Check,
  Crown,
  Gift,
  Heart,
  Image as ImageIcon,
  Lock,
  MailOpen,
  ShieldCheck,
  Sparkles,
  Clock,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { FloatingHearts } from '../components/FloatingHearts';
import { calculateRelationshipDuration } from '../lib/relationship';
import { apiRequest, formatMoneyBrl } from '../lib/api';
import { Plan } from '../types';

export function LandingPage() {
  const { user, branding } = useAuth();
  const [plans, setPlans] = useState<Plan[]>([]);
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    apiRequest<{ plans: Plan[] }>('/api/billing/plans', { token: null })
      .then((res) => setPlans(res.plans))
      .catch(() => {});
  }, []);

  const demoDuration = calculateRelationshipDuration('2023-06-12T19:30:00.000Z', now);

  const features = [
    {
      icon: MailOpen,
      title: 'Cartas de Amor & IA Afetiva',
      desc: 'Escreva à mão ou co-crie cartas únicas com IA usando suas memórias, sentimentos e datas reais — em papéis de pergaminho, pétala ou selo de cera.',
    },
    {
      icon: ImageIcon,
      title: 'Nossa Galeria & Álbuns',
      desc: 'Guarde fotografias com legendas, datas e favoritos em grade ou linha do tempo, com visualização em tela cheia.',
    },
    {
      icon: Clock,
      title: 'Nossa História Interativa',
      desc: 'Uma linha do tempo encantadora para eternizar do primeiro encontro às viagens e conquistas a dois.',
    },
    {
      icon: Gift,
      title: 'Cápsula do Tempo & Surpresas',
      desc: 'Cartas para abrir em 1, 2 ou 5 anos, mensagens programadas e envelopes "Abra quando sentir saudade".',
    },
    {
      icon: CalendarHeart,
      title: 'Nossas Datas & Contagens',
      desc: 'Contagem regressiva para aniversários de namoro, casamento, primeiro beijo e datas personalizadas.',
    },
    {
      icon: ShieldCheck,
      title: 'Privacidade Absoluta & LGPD',
      desc: 'Cada casal vive em seu próprio universo isolado, com link exclusivo como /casal/ana-e-pedro.',
    },
  ];

  return (
    <div className="min-h-screen relative overflow-hidden">
      <FloatingHearts count={14} />

      {/* Navbar */}
      <header className="relative z-20 glass-romantic border-b border-rose-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-18 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-rose-500 to-purple-600 text-white text-xl shadow-md">
              {branding.logoEmoji || '💌'}
            </span>
            <span className="font-serif-romantic text-2xl font-bold text-rose-950">{branding.siteName}</span>
          </Link>

          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              to="/convite"
              className="hidden sm:inline-flex rounded-full px-4 py-2 text-xs font-semibold text-rose-800 hover:bg-rose-100/70 transition"
            >
              Tenho um convite
            </Link>
            {user ? (
              <Link
                to={user.role === 'ADMIN' && !user.coupleId ? '/admin' : '/app'}
                className="inline-flex items-center gap-1.5 rounded-full bg-rose-600 px-5 py-2.5 text-xs sm:text-sm font-semibold text-white shadow-md hover:bg-rose-700 transition"
              >
                Abrir Nosso Espaço <ArrowRight className="w-4 h-4" />
              </Link>
            ) : (
              <>
                <Link
                  to="/entrar"
                  className="rounded-full px-4 py-2 text-xs sm:text-sm font-semibold text-rose-900 hover:bg-rose-100/70 transition"
                >
                  Entrar
                </Link>
                <Link
                  to="/cadastro"
                  className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-rose-600 to-pink-600 px-5 py-2.5 text-xs sm:text-sm font-semibold text-white shadow-md hover:shadow-lg transition"
                >
                  Criar Nosso Cantinho
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 pt-12 sm:pt-20 pb-16">
        <div className="grid lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-6">
            <span className="inline-flex items-center gap-2 rounded-full bg-rose-100/90 border border-rose-200 px-4 py-1.5 text-xs font-semibold text-rose-800">
              <Heart className="w-3.5 h-3.5 fill-rose-600 text-rose-600" />
              Um presente digital feito para duas pessoas
            </span>

            <h1 className="font-serif-romantic text-4xl sm:text-6xl font-bold text-rose-950 leading-[1.08]">
              Um pequeno mundo particular para guardar{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-rose-600 via-pink-600 to-purple-600">
                a história de vocês.
              </span>
            </h1>

            <p className="text-base sm:text-lg text-rose-900/80 leading-relaxed max-w-xl">
              {branding.tagline} Reúna cartas de amor, fotografias, datas inesquecíveis, linha do tempo e cápsulas para o
              futuro em um espaço exclusivo com o endereço só de vocês.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                to="/cadastro"
                className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-rose-600 to-purple-600 px-7 py-3.5 text-sm font-semibold text-white shadow-lg shadow-rose-200 hover:scale-[1.02] transition"
              >
                Começar gratuitamente <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/casal/ana-e-pedro"
                className="inline-flex items-center gap-2 rounded-full bg-white/90 border border-rose-200 px-6 py-3.5 text-sm font-semibold text-rose-900 hover:bg-rose-50 transition"
              >
                <Sparkles className="w-4 h-4 text-purple-600" />
                Ver exemplo ao vivo
              </Link>
            </div>

            <div className="flex flex-wrap items-center gap-5 pt-2 text-xs text-rose-800/75">
              <span className="inline-flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-rose-600" /> Espaço 100% privado
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-purple-600" /> Carta diária personalizada
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Heart className="w-3.5 h-3.5 text-rose-600" /> Convite exclusivo para o par
              </span>
            </div>
          </div>

          {/* Interactive preview card */}
          <div className="lg:col-span-6">
            <div className="glass-romantic rounded-[2rem] p-6 sm:p-8 shadow-2xl shadow-rose-200/60 border border-rose-200/80 relative">
              <div className="flex items-center justify-between mb-5">
                <div className="flex items-center gap-3">
                  <div className="flex -space-x-3">
                    <div className="h-12 w-12 rounded-full bg-gradient-to-br from-rose-400 to-rose-600 text-white flex items-center justify-center font-serif-romantic text-lg font-bold ring-2 ring-white">
                      A
                    </div>
                    <div className="h-12 w-12 rounded-full bg-gradient-to-br from-purple-500 to-pink-600 text-white flex items-center justify-center font-serif-romantic text-lg font-bold ring-2 ring-white">
                      P
                    </div>
                  </div>
                  <div>
                    <p className="font-serif-romantic text-2xl font-bold text-rose-950">Ana & Pedro</p>
                    <p className="text-xs text-rose-700/80">nossocantinho.com/casal/ana-e-pedro</p>
                  </div>
                </div>
                <span className="rounded-full bg-rose-100 px-3 py-1 text-[11px] font-semibold text-rose-700">
                  Ao vivo
                </span>
              </div>

              <div className="rounded-2xl bg-gradient-to-br from-rose-600 via-pink-600 to-purple-700 p-5 text-white shadow-lg mb-5">
                <p className="text-xs uppercase tracking-widest text-rose-100 mb-3">Juntos há exatamente</p>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 text-center">
                  {[
                    { label: 'Anos', val: demoDuration.years },
                    { label: 'Meses', val: demoDuration.months },
                    { label: 'Dias', val: demoDuration.days },
                    { label: 'Horas', val: demoDuration.hours },
                    { label: 'Min', val: demoDuration.minutes },
                    { label: 'Seg', val: demoDuration.seconds },
                  ].map((item) => (
                    <div key={item.label} className="rounded-xl bg-white/15 backdrop-blur-sm py-2.5 px-1">
                      <div className="font-serif-romantic text-2xl font-bold leading-none">
                        {String(item.val).padStart(2, '0')}
                      </div>
                      <div className="text-[10px] uppercase tracking-wider text-rose-100 mt-1">{item.label}</div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="paper-classic-parchment rounded-2xl p-5 shadow-sm">
                <div className="flex items-center justify-between text-xs text-rose-700 mb-2">
                  <span className="font-semibold">💌 Carta do Dia</span>
                  <span>Pergaminho Clássico</span>
                </div>
                <p className="font-serif-romantic text-lg italic text-rose-950 leading-relaxed">
                  “Em qualquer lugar do mundo, meu lar sempre será o seu abraço. Obrigado por transformar cada segundo
                  comum no nosso capítulo favorito.”
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 py-16">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <h2 className="font-serif-romantic text-3xl sm:text-5xl font-bold text-rose-950 mb-3">
            Cada detalhe pensado para emocionar
          </h2>
          <p className="text-rose-800/80">
            Mais que um álbum ou diário: um refúgio íntimo para celebrar o presente e preparar surpresas para o futuro.
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((f) => {
            const Icon = f.icon;
            return (
              <div
                key={f.title}
                className="glass-romantic rounded-3xl p-6 hover:-translate-y-1 transition duration-300 shadow-sm hover:shadow-xl hover:shadow-rose-100/70"
              >
                <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-rose-100 to-purple-100 text-rose-700 flex items-center justify-center mb-4">
                  <Icon className="w-6 h-6" />
                </div>
                <h3 className="font-serif-romantic text-2xl font-bold text-rose-950 mb-2">{f.title}</h3>
                <p className="text-sm text-rose-900/75 leading-relaxed">{f.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Plans */}
      <section className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 py-16">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <h2 className="font-serif-romantic text-3xl sm:text-5xl font-bold text-rose-950 mb-3">
            Planos transparentes para cada casal
          </h2>
          <p className="text-rose-800/80">Comece gratuitamente e desbloqueie recursos exclusivos quando quiser.</p>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          {(plans.length > 0
            ? plans
            : [
                {
                  id: 'free',
                  code: 'FREE' as const,
                  name: 'Cantinho Essencial',
                  description: 'Ideal para começar o universo do casal.',
                  priceMonthlyCents: 0,
                  priceYearlyCents: 0,
                  maxPhotos: 30,
                  maxStorageMb: 100,
                  maxAiLettersMonth: 3,
                  allowAi: true,
                  allowScheduledLetters: true,
                  allowCustomThemes: false,
                  allowMusic: false,
                  allowFullTimeline: true,
                  isActive: true,
                },
                {
                  id: 'premium',
                  code: 'PREMIUM' as const,
                  name: 'Nosso Universo Premium',
                  description: 'Experiência completa com IA, cápsula do tempo, temas e música.',
                  priceMonthlyCents: 1990,
                  priceYearlyCents: 18900,
                  maxPhotos: 2000,
                  maxStorageMb: 5120,
                  maxAiLettersMonth: 200,
                  allowAi: true,
                  allowScheduledLetters: true,
                  allowCustomThemes: true,
                  allowMusic: true,
                  allowFullTimeline: true,
                  isActive: true,
                },
              ]
          ).map((plan) => {
            const isPremium = plan.code === 'PREMIUM';
            return (
              <div
                key={plan.id}
                className={`rounded-3xl p-8 flex flex-col justify-between ${
                  isPremium
                    ? 'bg-gradient-to-br from-rose-900 via-rose-800 to-purple-900 text-white shadow-2xl shadow-rose-300/50'
                    : 'glass-romantic text-rose-950'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="font-serif-romantic text-3xl font-bold">{plan.name}</span>
                    {isPremium && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/20 border border-amber-300/40 px-3 py-1 text-xs font-semibold text-amber-200">
                        <Crown className="w-3.5 h-3.5" /> Mais amado
                      </span>
                    )}
                  </div>
                  <p className={`text-sm mb-5 ${isPremium ? 'text-rose-100/85' : 'text-rose-800/80'}`}>
                    {plan.description}
                  </p>
                  <div className="mb-6">
                    <span className="font-serif-romantic text-4xl font-bold">
                      {plan.priceMonthlyCents === 0 ? 'Grátis' : `${formatMoneyBrl(plan.priceMonthlyCents)}/mês`}
                    </span>
                    {isPremium && plan.priceYearlyCents > 0 && (
                      <span className="block text-xs text-rose-200 mt-1">
                        ou {formatMoneyBrl(plan.priceYearlyCents)}/ano via Pix ou Mercado Pago
                      </span>
                    )}
                  </div>

                  <ul className="space-y-2.5 text-sm mb-8">
                    <li className="flex items-center gap-2">
                      <Check className="w-4 h-4 shrink-0" /> Espaço privado com link /casal/voces
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="w-4 h-4 shrink-0" /> Até {plan.maxPhotos} fotografias ({plan.maxStorageMb} MB)
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="w-4 h-4 shrink-0" /> {plan.maxAiLettersMonth} cartas personalizadas com IA/mês
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="w-4 h-4 shrink-0" />{' '}
                      {plan.allowCustomThemes ? 'Temas exclusivos e cores personalizadas' : 'Tema clássico elegante'}
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="w-4 h-4 shrink-0" />{' '}
                      {plan.allowMusic ? 'Música de fundo personalizada (MP3)' : 'Linha do tempo e datas importantes'}
                    </li>
                  </ul>
                </div>

                <Link
                  to="/cadastro"
                  className={`w-full text-center rounded-full py-3.5 text-sm font-semibold transition ${
                    isPremium
                      ? 'bg-white text-rose-900 hover:bg-rose-50'
                      : 'bg-rose-600 text-white hover:bg-rose-700'
                  }`}
                >
                  {isPremium ? 'Criar espaço e assinar' : 'Criar nosso cantinho grátis'}
                </Link>
              </div>
            );
          })}
        </div>
      </section>

      {/* Footer */}
      <footer className="relative z-10 border-t border-rose-200/70 bg-white/70 backdrop-blur-sm py-8 mt-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-rose-800/80">
          <p>
            {branding.logoEmoji} <strong>{branding.siteName}</strong> — Feito para eternizar histórias reais de amor.
          </p>
          <div className="flex items-center gap-4">
            <Link to="/privacidade" className="hover:text-rose-950 underline">
              Privacidade & LGPD
            </Link>
            <Link to="/entrar" className="hover:text-rose-950">
              Entrar
            </Link>
            <Link to="/admin/login" className="hover:text-rose-950">
              Administração
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
