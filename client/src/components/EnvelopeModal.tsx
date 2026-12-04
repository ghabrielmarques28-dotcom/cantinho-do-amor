import React, { useState } from 'react';
import { Calendar, Heart, Lock, Sparkles, X } from 'lucide-react';
import { Letter } from '../types';

interface EnvelopeModalProps {
  letter: Letter;
  onClose: () => void;
  onToggleFavorite?: (letter: Letter) => void;
  onEdit?: (letter: Letter) => void;
}

export function EnvelopeModal({ letter, onClose, onToggleFavorite, onEdit }: EnvelopeModalProps) {
  const [opened, setOpened] = useState(false);

  const paperClass = `paper-${letter.paperStyle || 'classic-parchment'}`;
  const isDarkPaper = letter.paperStyle === 'midnight-wine';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-rose-950/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="relative w-full max-w-2xl my-8">
        <button
          type="button"
          onClick={onClose}
          className="absolute -top-3 -right-3 z-20 rounded-full bg-white p-2 text-rose-900 shadow-lg hover:bg-rose-50 transition"
          aria-label="Fechar carta"
        >
          <X className="w-5 h-5" />
        </button>

        {letter.isLocked ? (
          <div className="rounded-3xl bg-white p-8 sm:p-10 text-center shadow-2xl border border-rose-200">
            <div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-full bg-rose-100 text-rose-700 shadow-inner">
              <Lock className="w-9 h-9" />
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-3 py-1 text-xs font-semibold text-rose-700 mb-3">
              Cápsula Selada
            </span>
            <h3 className="font-serif-romantic text-3xl font-bold text-rose-950 mb-2">{letter.title}</h3>
            <p className="text-rose-800/80 text-sm max-w-md mx-auto mb-6">
              Esta carta foi lacrada especialmente para o futuro e só poderá ser aberta a partir de{' '}
              <strong>
                {letter.unlockAt ? new Date(letter.unlockAt).toLocaleDateString('pt-BR', { dateStyle: 'long' }) : 'data futura'}
              </strong>
              .
            </p>
            <button
              type="button"
              onClick={onClose}
              className="rounded-full bg-rose-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-rose-700 transition"
            >
              Guardar com Carinho
            </button>
          </div>
        ) : !opened ? (
          <div
            onClick={() => setOpened(true)}
            className="cursor-pointer group rounded-3xl bg-gradient-to-br from-rose-100 via-pink-50 to-purple-100 p-8 sm:p-12 shadow-2xl border-2 border-rose-200 text-center transition-transform hover:scale-[1.01]"
          >
            <div className="relative mx-auto max-w-md rounded-2xl bg-white/90 p-8 shadow-lg border border-rose-200/90">
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-rose-600 to-rose-800 text-white shadow-lg ring-4 ring-rose-200 group-hover:scale-110 transition-transform">
                <Heart className="w-7 h-7 fill-current" />
              </div>
              <p className="text-xs uppercase tracking-[0.2em] text-rose-500 font-semibold mb-2">
                {letter.category}
              </p>
              <h3 className="font-serif-romantic text-3xl font-bold text-rose-950 mb-2">{letter.title}</h3>
              <p className="text-xs text-rose-700/75 mb-6">
                Escrita por {letter.author?.name || 'Seu amor'} em{' '}
                {new Date(letter.letterDate).toLocaleDateString('pt-BR')}
              </p>
              <span className="inline-flex items-center gap-2 rounded-full bg-rose-600 px-6 py-2.5 text-sm font-semibold text-white shadow-md group-hover:bg-rose-700 transition">
                Quebrar o selo e abrir carta
              </span>
            </div>
          </div>
        ) : (
          <div className={`animate-letter-unfold rounded-3xl p-7 sm:p-11 shadow-2xl ${paperClass}`}>
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-current/15 pb-4 mb-6">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold ${
                    isDarkPaper ? 'bg-white/15 text-rose-100' : 'bg-rose-100 text-rose-800'
                  }`}
                >
                  {letter.category}
                </span>
                {letter.generatedByAi && (
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium ${
                      isDarkPaper ? 'bg-purple-500/30 text-purple-100' : 'bg-purple-100 text-purple-800'
                    }`}
                  >
                    <Sparkles className="w-3 h-3" /> Co-criada com IA
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2 text-xs opacity-75">
                <Calendar className="w-3.5 h-3.5" />
                {new Date(letter.letterDate).toLocaleDateString('pt-BR', {
                  day: '2-digit',
                  month: 'long',
                  year: 'numeric',
                })}
              </div>
            </div>

            <h2 className="font-serif-romantic text-3xl sm:text-4xl font-bold mb-6 leading-tight">{letter.title}</h2>

            {letter.photoUrl && (
              <div className="mb-6 overflow-hidden rounded-2xl border border-current/15 shadow-md">
                <img src={letter.photoUrl} alt={letter.title} className="w-full max-h-80 object-cover" />
              </div>
            )}

            <div className="whitespace-pre-line text-base sm:text-lg leading-relaxed font-normal tracking-wide opacity-95">
              {letter.content}
            </div>

            <div className="mt-8 pt-5 border-t border-current/15 flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-xs uppercase tracking-wider opacity-65">Com amor,</p>
                <p className="font-handwriting text-2xl">{letter.author?.name || 'Seu Amor'}</p>
              </div>

              <div className="flex items-center gap-2">
                {onToggleFavorite && (
                  <button
                    type="button"
                    onClick={() => onToggleFavorite(letter)}
                    className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition ${
                      letter.isFavorite
                        ? 'bg-rose-600 text-white'
                        : isDarkPaper
                        ? 'bg-white/15 text-white hover:bg-white/25'
                        : 'bg-rose-100 text-rose-800 hover:bg-rose-200'
                    }`}
                  >
                    <Heart className={`w-3.5 h-3.5 ${letter.isFavorite ? 'fill-current' : ''}`} />
                    {letter.isFavorite ? 'Favoritada' : 'Favoritar'}
                  </button>
                )}
                {onEdit && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onEdit(letter);
                    }}
                    className={`rounded-full px-4 py-2 text-xs font-semibold transition ${
                      isDarkPaper
                        ? 'bg-white/15 text-white hover:bg-white/25'
                        : 'bg-white border border-rose-200 text-rose-900 hover:bg-rose-50'
                    }`}
                  >
                    Editar Carta
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
