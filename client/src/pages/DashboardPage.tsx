import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CalendarHeart,
  Clock,
  Copy,
  Check,
  Heart,
  Image as ImageIcon,
  MailOpen,
  PenLine,
  Sparkles,
  UserPlus,
} from 'lucide-react';
import { apiRequest } from '../lib/api';
import { calculateRelationshipDuration, getDateCountdownInfo } from '../lib/relationship';
import { Couple, ImportantDate, Letter, Photo } from '../types';
import { CoupleLayout } from '../components/CoupleLayout';
import { EnvelopeModal } from '../components/EnvelopeModal';

interface DashboardData {
  couple: Couple;
  dailyDeclaration: { title: string; message: string; mood: string; dateKey: string };
  recentLetters: Letter[];
  recentPhotos: Photo[];
  importantDates: ImportantDate[];
  timelineCount: number;
}

export function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [now, setNow] = useState(() => new Date());
  const [activeLetter, setActiveLetter] = useState<Letter | null>(null);
  const [copiedInvite, setCopiedInvite] = useState(false);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    apiRequest<DashboardData>('/api/couple/dashboard')
      .then((res) => setData(res))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <CoupleLayout>
        <div className="py-20 text-center text-rose-700 font-serif-romantic text-2xl">
          Preparando o cantinho de vocês...
        </div>
      </CoupleLayout>
    );
  }

  if (!data) {
    return (
      <CoupleLayout>
        <div className="py-16 text-center text-rose-800">Não foi possível carregar o painel do casal.</div>
      </CoupleLayout>
    );
  }

  const { couple, dailyDeclaration, recentLetters, recentPhotos, importantDates } = data;
  const duration = calculateRelationshipDuration(couple.relationshipStartDate, now);

  const nextDateInfo = importantDates
    .map((d) => ({ date: d, info: getDateCountdownInfo(d.eventDate, d.isRecurring, now) }))
    .filter((x) => x.info.isFuture || x.info.isToday)
    .sort((a, b) => a.info.daysUntil - b.info.daysUntil)[0];

  const inviteUrl = `${window.location.origin}/convite/${couple.inviteCode}`;
  const partnerCount = couple.members?.length || 1;

  const copyInvite = async () => {
    await navigator.clipboard.writeText(inviteUrl);
    setCopiedInvite(true);
    setTimeout(() => setCopiedInvite(false), 2000);
  };

  return (
    <CoupleLayout>
      <div className="space-y-8">
        {/* Hero do Casal */}
        <section className="relative overflow-hidden rounded-[2rem] shadow-2xl shadow-rose-200/60 border border-rose-200/80">
          {couple.coverPhotoUrl ? (
            <img
              src={couple.coverPhotoUrl}
              alt={`${couple.partner1Name} e ${couple.partner2Name}`}
              className="absolute inset-0 w-full h-full object-cover"
            />
          ) : (
            <div
              className="absolute inset-0"
              style={{
                background: `linear-gradient(135deg, ${couple.primaryColor || '#be123c'} 0%, #9d174d 50%, ${couple.accentColor || '#7e22ce'} 100%)`,
              }}
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-rose-950/90 via-rose-950/55 to-rose-950/30" />

          <div className="relative z-10 p-6 sm:p-10 lg:p-12 text-white">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8">
              <div className="space-y-4 max-w-2xl">
                <div className="flex items-center gap-3">
                  <div className="flex -space-x-3">
                    {couple.partner1AvatarUrl ? (
                      <img
                        src={couple.partner1AvatarUrl}
                        alt={couple.partner1Name}
                        className="h-14 w-14 rounded-full object-cover ring-2 ring-white shadow-md"
                      />
                    ) : (
                      <div className="h-14 w-14 rounded-full bg-rose-500/90 flex items-center justify-center font-serif-romantic text-xl font-bold ring-2 ring-white">
                        {couple.partner1Name.charAt(0)}
                      </div>
                    )}
                    {couple.partner2AvatarUrl ? (
                      <img
                        src={couple.partner2AvatarUrl}
                        alt={couple.partner2Name}
                        className="h-14 w-14 rounded-full object-cover ring-2 ring-white shadow-md"
                      />
                    ) : (
                      <div className="h-14 w-14 rounded-full bg-purple-500/90 flex items-center justify-center font-serif-romantic text-xl font-bold ring-2 ring-white">
                        {couple.partner2Name.charAt(0)}
                      </div>
                    )}
                  </div>

                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 backdrop-blur-md px-3.5 py-1 text-xs font-medium text-rose-100">
                    <Heart className="w-3.5 h-3.5 fill-rose-300 text-rose-300" />
                    Desde{' '}
                    {new Date(couple.relationshipStartDate).toLocaleDateString('pt-BR', {
                      day: '2-digit',
                      month: 'long',
                      year: 'numeric',
                    })}
                  </span>
                </div>

                <h1 className="font-serif-romantic text-4xl sm:text-6xl font-bold leading-tight">
                  {couple.partner1Nickname || couple.partner1Name} &{' '}
                  {couple.partner2Nickname || couple.partner2Name}
                </h1>

                <p className="font-serif-romantic text-xl sm:text-2xl italic text-rose-100/95">
                  “{couple.romanticQuote}”
                </p>

                <div className="flex flex-wrap gap-3 pt-2">
                  <Link
                    to="/cartas?nova=1"
                    className="inline-flex items-center gap-2 rounded-full bg-white text-rose-900 px-5 py-2.5 text-xs sm:text-sm font-semibold shadow-lg hover:bg-rose-50 transition"
                  >
                    <PenLine className="w-4 h-4 text-rose-600" /> Escrever Nova Carta
                  </Link>
                  <Link
                    to="/galeria?upload=1"
                    className="inline-flex items-center gap-2 rounded-full bg-white/20 backdrop-blur-md border border-white/30 text-white px-5 py-2.5 text-xs sm:text-sm font-semibold hover:bg-white/30 transition"
                  >
                    <ImageIcon className="w-4 h-4" /> Adicionar Fotos
                  </Link>
                  <Link
                    to="/historia"
                    className="inline-flex items-center gap-2 rounded-full bg-white/20 backdrop-blur-md border border-white/30 text-white px-5 py-2.5 text-xs sm:text-sm font-semibold hover:bg-white/30 transition"
                  >
                    <Clock className="w-4 h-4" /> Ver Nossa História
                  </Link>
                </div>
              </div>

              {/* Contador em tempo real */}
              <div className="glass-romantic bg-white/15 border-white/25 text-white rounded-3xl p-5 sm:p-6 min-w-[290px]">
                <p className="text-[11px] uppercase tracking-[0.2em] text-rose-100 font-semibold mb-3">
                  Nosso Tempo Juntos ({duration.totalDays} dias)
                </p>
                <div className="grid grid-cols-3 gap-2.5 text-center">
                  {[
                    { label: 'Anos', val: duration.years },
                    { label: 'Meses', val: duration.months },
                    { label: 'Dias', val: duration.days },
                    { label: 'Horas', val: duration.hours },
                    { label: 'Minutos', val: duration.minutes },
                    { label: 'Segundos', val: duration.seconds },
                  ].map((unit) => (
                    <div key={unit.label} className="rounded-2xl bg-black/25 backdrop-blur-sm py-2.5 px-2">
                      <div className="font-serif-romantic text-2xl sm:text-3xl font-bold leading-none">
                        {String(unit.val).padStart(2, '0')}
                      </div>
                      <div className="text-[10px] uppercase tracking-wider text-rose-100/85 mt-1">{unit.label}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Convite do Parceiro (quando slot 2 ainda não entrou) + Carta do Dia */}
        <section className="grid lg:grid-cols-12 gap-6">
          <div className={partnerCount < 2 ? 'lg:col-span-7' : 'lg:col-span-8'}>
            <div className="paper-classic-parchment rounded-3xl p-6 sm:p-8 shadow-md h-full flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-100 px-3 py-1 text-xs font-semibold text-rose-800">
                    <Sparkles className="w-3.5 h-3.5" /> Uma carta diferente todos os dias
                  </span>
                  <span className="text-xs text-rose-800/65 capitalize">Tom: {dailyDeclaration.mood}</span>
                </div>
                <h2 className="font-serif-romantic text-2xl sm:text-3xl font-bold text-rose-950 mb-2">
                  {dailyDeclaration.title}
                </h2>
                <p className="text-rose-950/85 leading-relaxed text-base">{dailyDeclaration.message}</p>
              </div>
              <div className="mt-5 pt-4 border-t border-amber-200/70 flex items-center justify-between text-xs text-rose-800/70">
                <span>Atualizada automaticamente para vocês hoje</span>
                <Link to="/cartas" className="font-semibold text-rose-700 hover:underline">
                  Abrir Nossas Cartas →
                </Link>
              </div>
            </div>
          </div>

          <div className={partnerCount < 2 ? 'lg:col-span-5' : 'lg:col-span-4'}>
            {partnerCount < 2 ? (
              <div className="glass-romantic rounded-3xl p-6 shadow-md h-full flex flex-col justify-between border-purple-200">
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-purple-100 px-3 py-1 text-xs font-semibold text-purple-800 mb-3">
                    <UserPlus className="w-3.5 h-3.5" /> Convide {couple.partner2Name}
                  </span>
                  <h3 className="font-serif-romantic text-2xl font-bold text-rose-950 mb-2">
                    Traga seu amor para este espaço
                  </h3>
                  <p className="text-xs text-rose-900/75 leading-relaxed mb-4">
                    Envie o código ou link exclusivo abaixo para que {couple.partner2Name} entre e também escreva
                    cartas e adicione fotos.
                  </p>
                </div>

                <div className="space-y-2.5">
                  <div className="rounded-2xl bg-white border border-rose-200 px-4 py-2.5 flex items-center justify-between">
                    <span className="text-xs text-rose-700">Código:</span>
                    <strong className="tracking-widest text-rose-950">{couple.inviteCode}</strong>
                  </div>
                  <button
                    type="button"
                    onClick={() => void copyInvite()}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-purple-600 py-2.5 text-xs font-semibold text-white hover:bg-purple-700 transition"
                  >
                    {copiedInvite ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                    {copiedInvite ? 'Link de convite copiado!' : 'Copiar link de convite'}
                  </button>
                </div>
              </div>
            ) : (
              <div className="glass-romantic rounded-3xl p-6 shadow-md h-full flex flex-col justify-between">
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-100 px-3 py-1 text-xs font-semibold text-rose-800 mb-3">
                    <CalendarHeart className="w-3.5 h-3.5" /> Próxima Data Especial
                  </span>
                  {nextDateInfo ? (
                    <>
                      <h3 className="font-serif-romantic text-2xl font-bold text-rose-950 mb-1">
                        {nextDateInfo.date.title}
                      </h3>
                      <p className="text-xs text-rose-700 mb-4">{nextDateInfo.date.dateType}</p>
                      <div className="rounded-2xl bg-gradient-to-r from-rose-50 to-purple-50 p-4 text-center border border-rose-200">
                        <span className="font-serif-romantic text-4xl font-bold text-rose-700">
                          {nextDateInfo.info.isToday ? 'Hoje!' : `${nextDateInfo.info.daysUntil} dias`}
                        </span>
                        <span className="block text-xs text-rose-800/75 mt-1">
                          {nextDateInfo.info.nextOccurrence.toLocaleDateString('pt-BR', {
                            day: '2-digit',
                            month: 'long',
                          })}
                        </span>
                      </div>
                    </>
                  ) : (
                    <p className="text-sm text-rose-800/80">
                      Cadastre datas marcantes como primeiro encontro, viagens e aniversários.
                    </p>
                  )}
                </div>
                <Link to="/datas" className="text-xs font-semibold text-rose-700 hover:underline mt-4 inline-block">
                  Gerenciar Nossas Datas →
                </Link>
              </div>
            )}
          </div>
        </section>

        {/* Cartas recentes & Fotos recentes */}
        <section className="grid lg:grid-cols-2 gap-6">
          <div className="glass-romantic rounded-3xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-serif-romantic text-2xl font-bold text-rose-950 flex items-center gap-2">
                <MailOpen className="w-5 h-5 text-rose-600" /> Cartas Recentes
              </h2>
              <Link to="/cartas" className="text-xs font-semibold text-rose-600 hover:underline">
                Ver todas
              </Link>
            </div>

            {recentLetters.length === 0 ? (
              <div className="rounded-2xl bg-rose-50/70 p-6 text-center text-sm text-rose-800">
                Nenhuma carta publicada ainda. Que tal escrever a primeira agora?
              </div>
            ) : (
              <div className="space-y-3">
                {recentLetters.map((letter) => (
                  <button
                    key={letter.id}
                    type="button"
                    onClick={() => setActiveLetter(letter)}
                    className="w-full text-left rounded-2xl bg-white/90 border border-rose-100 p-4 hover:border-rose-300 hover:shadow-sm transition flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <span className="text-[11px] font-semibold text-rose-600">{letter.category}</span>
                      <p className="font-serif-romantic text-xl font-bold text-rose-950 truncate">{letter.title}</p>
                      <p className="text-xs text-rose-800/70 truncate">{letter.content}</p>
                    </div>
                    <span className="shrink-0 rounded-full bg-rose-100 px-3 py-1 text-xs font-semibold text-rose-700">
                      Abrir
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="glass-romantic rounded-3xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-serif-romantic text-2xl font-bold text-rose-950 flex items-center gap-2">
                <ImageIcon className="w-5 h-5 text-purple-600" /> Nossa Galeria
              </h2>
              <Link to="/galeria" className="text-xs font-semibold text-rose-600 hover:underline">
                Abrir álbum
              </Link>
            </div>

            {recentPhotos.length === 0 ? (
              <div className="rounded-2xl bg-purple-50/70 p-6 text-center text-sm text-rose-800">
                Adicione as primeiras fotos favoritas de vocês na galeria!
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-3">
                {recentPhotos.map((photo) => (
                  <Link
                    key={photo.id}
                    to="/galeria"
                    className="group relative aspect-square overflow-hidden rounded-2xl border border-rose-100 shadow-sm"
                  >
                    <img
                      src={photo.imageUrl}
                      alt={photo.caption || 'Foto do casal'}
                      className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                    />
                  </Link>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>

      {activeLetter && <EnvelopeModal letter={activeLetter} onClose={() => setActiveLetter(null)} />}
    </CoupleLayout>
  );
}
