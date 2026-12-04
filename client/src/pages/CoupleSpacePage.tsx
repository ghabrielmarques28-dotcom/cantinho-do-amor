import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CalendarHeart, Heart, Lock, MailOpen, Sparkles } from 'lucide-react';
import { apiRequest } from '../lib/api';
import { calculateRelationshipDuration } from '../lib/relationship';
import { Couple, ImportantDate, Letter, Photo, TimelineEvent } from '../types';
import { FloatingHearts } from '../components/FloatingHearts';
import { AmbientMusicPlayer } from '../components/AmbientMusicPlayer';
import { EnvelopeModal } from '../components/EnvelopeModal';

interface PublicSpaceResponse {
  isMember: boolean;
  couple: Couple;
  letters: Letter[];
  photos: Photo[];
  importantDates: ImportantDate[];
  timelineEvents: TimelineEvent[];
}

export function CoupleSpacePage() {
  const { slug } = useParams();
  const [data, setData] = useState<PublicSpaceResponse | null>(null);
  const [error, setError] = useState('');
  const [now, setNow] = useState(() => new Date());
  const [selectedLetter, setSelectedLetter] = useState<Letter | null>(null);

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (!slug) return;
    apiRequest<PublicSpaceResponse>(`/api/couple/space/${encodeURIComponent(slug)}`)
      .then((res) => setData(res))
      .catch((err) => setError(err instanceof Error ? err.message : 'Espaço privado.'));
  }, [slug]);

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <FloatingHearts count={8} />
        <div className="relative z-10 glass-romantic rounded-3xl p-8 max-w-md text-center space-y-4">
          <div className="mx-auto h-16 w-16 rounded-full bg-rose-100 text-rose-700 flex items-center justify-center">
            <Lock className="w-7 h-7" />
          </div>
          <h1 className="font-serif-romantic text-3xl font-bold text-rose-950">Espaço Privado</h1>
          <p className="text-sm text-rose-800/80">{error}</p>
          <div className="flex justify-center gap-3 pt-2">
            <Link to="/entrar" className="rounded-full bg-rose-600 px-5 py-2.5 text-xs font-semibold text-white">
              Entrar como casal
            </Link>
            <Link to="/" className="rounded-full border border-rose-200 px-5 py-2.5 text-xs font-semibold text-rose-900">
              Início
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-screen flex items-center justify-center text-rose-800 font-serif-romantic text-2xl">
        Abrindo o universo do casal...
      </div>
    );
  }

  const { couple, letters, photos, timelineEvents, isMember } = data;
  const duration = calculateRelationshipDuration(couple.relationshipStartDate, now);

  return (
    <div
      className="min-h-screen relative pb-16"
      style={{
        background: `radial-gradient(circle at top, ${couple.secondaryColor || '#fdf2f8'} 0%, #fff 60%, #faf5ff 100%)`,
      }}
    >
      <FloatingHearts count={12} />

      <header className="relative z-20 max-w-6xl mx-auto px-4 sm:px-6 py-5 flex items-center justify-between">
        <Link
          to={isMember ? '/app' : '/'}
          className="inline-flex items-center gap-1.5 rounded-full bg-white/85 px-4 py-2 text-xs font-semibold text-rose-900 border border-rose-200 shadow-sm hover:bg-rose-50"
        >
          <ArrowLeft className="w-4 h-4" /> {isMember ? 'Voltar ao Painel' : 'Nosso Cantinho'}
        </Link>
        <div className="flex items-center gap-2">
          <AmbientMusicPlayer musicUrl={couple.backgroundMusicUrl} musicTitle={couple.backgroundMusicTitle} />
        </div>
      </header>

      <main className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 space-y-10">
        <section className="relative overflow-hidden rounded-[2.2rem] p-8 sm:p-14 text-white shadow-2xl">
          {couple.coverPhotoUrl ? (
            <img src={couple.coverPhotoUrl} alt={couple.slug} className="absolute inset-0 w-full h-full object-cover" />
          ) : (
            <div
              className="absolute inset-0"
              style={{
                background: `linear-gradient(135deg, ${couple.primaryColor} 0%, ${couple.accentColor} 100%)`,
              }}
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-rose-950/90 via-rose-950/55 to-rose-950/35" />

          <div className="relative z-10 text-center max-w-3xl mx-auto space-y-5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 backdrop-blur-md px-4 py-1 text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5" /> /casal/{couple.slug}
            </span>

            <h1 className="font-serif-romantic text-4xl sm:text-6xl font-bold">
              {couple.partner1Nickname || couple.partner1Name} &{' '}
              {couple.partner2Nickname || couple.partner2Name}
            </h1>

            <p className="font-serif-romantic text-xl sm:text-2xl italic text-rose-100">
              “{couple.romanticQuote}”
            </p>

            <p className="text-sm text-rose-100/90 leading-relaxed max-w-2xl mx-auto">{couple.storyDescription}</p>

            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5 max-w-2xl mx-auto pt-3">
              {[
                { label: 'Anos', val: duration.years },
                { label: 'Meses', val: duration.months },
                { label: 'Dias', val: duration.days },
                { label: 'Horas', val: duration.hours },
                { label: 'Min', val: duration.minutes },
                { label: 'Seg', val: duration.seconds },
              ].map((u) => (
                <div key={u.label} className="rounded-2xl bg-white/15 backdrop-blur-md py-3 px-2">
                  <div className="font-serif-romantic text-2xl sm:text-3xl font-bold">
                    {String(u.val).padStart(2, '0')}
                  </div>
                  <div className="text-[10px] uppercase tracking-wider text-rose-100">{u.label}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {letters.length > 0 && (
          <section className="space-y-4">
            <h2 className="font-serif-romantic text-3xl font-bold text-rose-950 flex items-center gap-2">
              <MailOpen className="w-6 h-6 text-rose-600" /> Cartas de Amor
            </h2>
            <div className="grid md:grid-cols-3 gap-4">
              {letters.map((l) => (
                <button
                  key={l.id}
                  type="button"
                  onClick={() => setSelectedLetter(l)}
                  className={`text-left rounded-3xl p-6 shadow-sm hover:-translate-y-1 transition paper-${l.paperStyle}`}
                >
                  <span className="text-[11px] font-semibold opacity-75">{l.category}</span>
                  <h3 className="font-serif-romantic text-2xl font-bold mt-1 mb-2">{l.title}</h3>
                  <p className="text-xs line-clamp-3 opacity-85">{l.content}</p>
                </button>
              ))}
            </div>
          </section>
        )}

        {timelineEvents.length > 0 && (
          <section className="space-y-4">
            <h2 className="font-serif-romantic text-3xl font-bold text-rose-950 flex items-center gap-2">
              <CalendarHeart className="w-6 h-6 text-purple-600" /> Nossa História
            </h2>
            <div className="grid md:grid-cols-2 gap-4">
              {timelineEvents.map((ev) => (
                <div key={ev.id} className="glass-romantic rounded-3xl p-6">
                  <span className="text-xs font-semibold text-rose-600">
                    {new Date(ev.eventDate).toLocaleDateString('pt-BR')}
                  </span>
                  <h3 className="font-serif-romantic text-2xl font-bold text-rose-950 mt-1">{ev.title}</h3>
                  <p className="text-sm text-rose-900/80 mt-2">{ev.description}</p>
                  {ev.shortMessage && (
                    <p className="font-handwriting text-xl text-rose-700 mt-3 flex items-center gap-1">
                      <Heart className="w-3.5 h-3.5 fill-rose-500 text-rose-500" /> {ev.shortMessage}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        {photos.length > 0 && (
          <section className="space-y-4">
            <h2 className="font-serif-romantic text-3xl font-bold text-rose-950">Momentos em Fotos</h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {photos.map((p) => (
                <div key={p.id} className="overflow-hidden rounded-2xl aspect-square border border-rose-100 shadow-sm">
                  <img src={p.imageUrl} alt={p.caption || 'Recordação'} className="w-full h-full object-cover" />
                </div>
              ))}
            </div>
          </section>
        )}
      </main>

      {selectedLetter && <EnvelopeModal letter={selectedLetter} onClose={() => setSelectedLetter(null)} />}
    </div>
  );
}
