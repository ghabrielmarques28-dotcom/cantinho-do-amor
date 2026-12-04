import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  FolderPlus,
  Grid,
  Heart,
  ImagePlus,
  List,
  Maximize2,
  Trash2,
  X,
} from 'lucide-react';
import { apiRequest, formatBytes } from '../lib/api';
import { Album, CoupleEntitlements, Photo } from '../types';
import { CoupleLayout } from '../components/CoupleLayout';

export function GalleryPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [albums, setAlbums] = useState<Album[]>([]);
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [entitlements, setEntitlements] = useState<CoupleEntitlements | null>(null);
  const [selectedAlbum, setSelectedAlbum] = useState<string>('all');
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [viewMode, setViewMode] = useState<'grid' | 'timeline'>('grid');
  const [loading, setLoading] = useState(true);

  const [uploadOpen, setUploadOpen] = useState(searchParams.get('upload') === '1');
  const [albumOpen, setAlbumOpen] = useState(false);
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);

  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [caption, setCaption] = useState('');
  const [takenAt, setTakenAt] = useState(() => new Date().toISOString().slice(0, 10));
  const [albumId, setAlbumId] = useState('');
  const [isFavorite, setIsFavorite] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [uploading, setUploading] = useState(false);

  const [newAlbumTitle, setNewAlbumTitle] = useState('');
  const [newAlbumDesc, setNewAlbumDesc] = useState('');

  const fetchGallery = useCallback(async () => {
    setLoading(true);
    try {
      const q = new URLSearchParams();
      if (selectedAlbum !== 'all') q.set('albumId', selectedAlbum);
      if (onlyFavorites) q.set('favorite', 'true');
      const res = await apiRequest<{
        albums: Album[];
        photos: Photo[];
        entitlements: CoupleEntitlements;
      }>(`/api/gallery?${q.toString()}`);
      setAlbums(res.albums);
      setPhotos(res.photos);
      setEntitlements(res.entitlements);
    } finally {
      setLoading(false);
    }
  }, [selectedAlbum, onlyFavorites]);

  useEffect(() => {
    void fetchGallery();
  }, [fetchGallery]);

  const groupedTimeline = useMemo(() => {
    const groups: Record<string, Photo[]> = {};
    photos.forEach((p) => {
      const label = new Date(p.takenAt).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
      if (!groups[label]) groups[label] = [];
      groups[label].push(p);
    });
    return Object.entries(groups);
  }, [photos]);

  const handleUploadPhoto = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!photoFile) {
      setUploadError('Escolha uma fotografia.');
      return;
    }
    setUploadError('');
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('photo', photoFile);
      fd.append('caption', caption);
      fd.append('takenAt', takenAt);
      if (albumId) fd.append('albumId', albumId);
      fd.append('isFavorite', String(isFavorite));

      await apiRequest('/api/gallery/photos', { method: 'POST', formData: fd });
      setUploadOpen(false);
      setSearchParams({});
      setPhotoFile(null);
      setCaption('');
      setIsFavorite(false);
      await fetchGallery();
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Erro ao enviar foto.');
    } finally {
      setUploading(false);
    }
  };

  const handleCreateAlbum = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiRequest('/api/gallery/albums', {
      method: 'POST',
      body: { title: newAlbumTitle, description: newAlbumDesc },
    });
    setAlbumOpen(false);
    setNewAlbumTitle('');
    setNewAlbumDesc('');
    await fetchGallery();
  };

  const togglePhotoFav = async (photo: Photo) => {
    const res = await apiRequest<{ photo: Photo }>(`/api/gallery/photos/${photo.id}`, {
      method: 'PATCH',
      body: { isFavorite: !photo.isFavorite },
    });
    setPhotos((prev) => prev.map((p) => (p.id === photo.id ? res.photo : p)));
  };

  const deletePhoto = async (photo: Photo) => {
    if (!window.confirm('Remover esta foto do álbum?')) return;
    await apiRequest(`/api/gallery/photos/${photo.id}`, { method: 'DELETE' });
    setLightboxIdx(null);
    await fetchGallery();
  };

  const activePhoto = lightboxIdx !== null ? photos[lightboxIdx] : null;

  return (
    <CoupleLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="font-serif-romantic text-4xl font-bold text-rose-950">Nossa Galeria</h1>
            <p className="text-sm text-rose-800/80">
              {entitlements
                ? `${entitlements.photosCount}/${entitlements.maxPhotos} fotos · ${formatBytes(
                    entitlements.storageUsedBytes
                  )} usados`
                : 'Álbum privado de recordações'}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setAlbumOpen(true)}
              className="inline-flex items-center gap-2 rounded-full bg-white border border-rose-200 px-4 py-2.5 text-xs font-semibold text-rose-900 hover:bg-rose-50"
            >
              <FolderPlus className="w-4 h-4 text-purple-600" /> Novo Álbum
            </button>
            <button
              type="button"
              onClick={() => setUploadOpen(true)}
              className="inline-flex items-center gap-2 rounded-full bg-rose-600 px-5 py-2.5 text-xs sm:text-sm font-semibold text-white shadow-md hover:bg-rose-700"
            >
              <ImagePlus className="w-4 h-4" /> Adicionar Foto
            </button>
          </div>
        </div>

        {/* Barra de álbuns e visualização */}
        <div className="glass-romantic rounded-3xl p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setSelectedAlbum('all')}
              className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                selectedAlbum === 'all' ? 'bg-rose-900 text-white' : 'bg-white border border-rose-200 text-rose-900'
              }`}
            >
              Todas ({photos.length})
            </button>
            {albums.map((alb) => (
              <button
                key={alb.id}
                type="button"
                onClick={() => setSelectedAlbum(alb.id)}
                className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                  selectedAlbum === alb.id
                    ? 'bg-rose-900 text-white'
                    : 'bg-white border border-rose-200 text-rose-900'
                }`}
              >
                {alb.title} ({alb._count?.photos ?? 0})
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setOnlyFavorites((v) => !v)}
              className={`inline-flex items-center gap-1 rounded-full px-3.5 py-1.5 text-xs font-semibold ${
                onlyFavorites ? 'bg-rose-600 text-white' : 'bg-white border border-rose-200 text-rose-800'
              }`}
            >
              <Heart className={`w-3.5 h-3.5 ${onlyFavorites ? 'fill-current' : ''}`} /> Favoritas
            </button>
            <div className="inline-flex rounded-full bg-white border border-rose-200 p-1">
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className={`rounded-full p-1.5 ${viewMode === 'grid' ? 'bg-rose-600 text-white' : 'text-rose-800'}`}
                title="Grade"
              >
                <Grid className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('timeline')}
                className={`rounded-full p-1.5 ${
                  viewMode === 'timeline' ? 'bg-rose-600 text-white' : 'text-rose-800'
                }`}
                title="Linha do tempo de fotos"
              >
                <List className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="py-12 text-center text-rose-700">Abrindo álbum de memórias...</div>
        ) : photos.length === 0 ? (
          <div className="glass-romantic rounded-3xl p-12 text-center space-y-3">
            <ImagePlus className="w-10 h-10 mx-auto text-rose-400" />
            <h3 className="font-serif-romantic text-2xl font-bold text-rose-950">O álbum está esperando suas fotos</h3>
            <p className="text-sm text-rose-800/75">
              Envie fotografias especiais com legenda, data e organize por álbuns.
            </p>
          </div>
        ) : viewMode === 'grid' ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
            {photos.map((photo, idx) => (
              <div
                key={photo.id}
                className="group glass-romantic rounded-3xl overflow-hidden shadow-sm hover:shadow-xl transition flex flex-col"
              >
                <div className="relative aspect-[4/3] overflow-hidden cursor-pointer" onClick={() => setLightboxIdx(idx)}>
                  <img
                    src={photo.imageUrl}
                    alt={photo.caption || 'Foto do casal'}
                    className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                  />
                  <div className="absolute top-2.5 right-2.5 flex gap-1.5">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        void togglePhotoFav(photo);
                      }}
                      className="rounded-full bg-white/85 p-1.5 text-rose-600 shadow"
                    >
                      <Heart className={`w-3.5 h-3.5 ${photo.isFavorite ? 'fill-current' : ''}`} />
                    </button>
                    <span className="rounded-full bg-black/40 p-1.5 text-white">
                      <Maximize2 className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </div>
                <div className="p-4 flex-1 flex flex-col justify-between">
                  <p className="text-xs text-rose-950 font-medium line-clamp-2">
                    {photo.caption || 'Momento especial juntos'}
                  </p>
                  <div className="mt-2 flex items-center justify-between text-[11px] text-rose-700/75">
                    <span>{new Date(photo.takenAt).toLocaleDateString('pt-BR')}</span>
                    <button
                      type="button"
                      onClick={() => void deletePhoto(photo)}
                      className="text-rose-500 hover:text-rose-800"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="space-y-8">
            {groupedTimeline.map(([monthLabel, items]) => (
              <div key={monthLabel} className="space-y-3">
                <h2 className="font-serif-romantic text-2xl font-bold text-rose-950 capitalize border-b border-rose-200 pb-2">
                  {monthLabel}
                </h2>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                  {items.map((photo) => {
                    const idx = photos.findIndex((p) => p.id === photo.id);
                    return (
                      <div
                        key={photo.id}
                        onClick={() => setLightboxIdx(idx)}
                        className="cursor-pointer rounded-2xl overflow-hidden bg-white p-2 shadow-sm border border-rose-100 hover:shadow-md transition"
                      >
                        <img
                          src={photo.imageUrl}
                          alt={photo.caption || 'Foto'}
                          className="w-full aspect-square object-cover rounded-xl mb-2"
                        />
                        <p className="text-xs font-medium text-rose-950 truncate">{photo.caption || 'Sem legenda'}</p>
                        <span className="text-[10px] text-rose-700/75">
                          {new Date(photo.takenAt).toLocaleDateString('pt-BR')}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Modal Upload Foto */}
      {uploadOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-rose-950/60 backdrop-blur-sm p-4">
          <form
            onSubmit={(e) => void handleUploadPhoto(e)}
            className="w-full max-w-md rounded-3xl bg-white p-6 sm:p-8 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-serif-romantic text-2xl font-bold text-rose-950">Adicionar Fotografia</h2>
              <button
                type="button"
                onClick={() => {
                  setUploadOpen(false);
                  setSearchParams({});
                }}
                className="p-1.5 rounded-full hover:bg-rose-50"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {uploadError && (
              <div className="rounded-2xl bg-red-50 border border-red-200 p-3 text-xs text-red-700">{uploadError}</div>
            )}

            <label className="block cursor-pointer rounded-2xl border-2 border-dashed border-rose-300 bg-rose-50/50 p-6 text-center hover:bg-rose-50">
              <ImagePlus className="w-7 h-7 mx-auto text-rose-600 mb-2" />
              <span className="text-xs font-semibold text-rose-900 block">
                {photoFile ? photoFile.name : 'Clique para escolher a foto'}
              </span>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => setPhotoFile(e.target.files?.[0] || null)}
              />
            </label>

            <div>
              <label className="block text-xs font-semibold text-rose-900 mb-1">Legenda carinhosa</label>
              <input
                type="text"
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                placeholder="Ex: Nosso pôr do sol na praia"
                className="w-full rounded-2xl border border-rose-200 px-3.5 py-2.5 text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-rose-900 mb-1">Data da foto</label>
                <input
                  type="date"
                  value={takenAt}
                  onChange={(e) => setTakenAt(e.target.value)}
                  className="w-full rounded-2xl border border-rose-200 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-rose-900 mb-1">Álbum</label>
                <select
                  value={albumId}
                  onChange={(e) => setAlbumId(e.target.value)}
                  className="w-full rounded-2xl border border-rose-200 px-3 py-2 text-xs"
                >
                  <option value="">Sem álbum específico</option>
                  {albums.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.title}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <label className="flex items-center gap-2 text-xs font-medium text-rose-900">
              <input
                type="checkbox"
                checked={isFavorite}
                onChange={(e) => setIsFavorite(e.target.checked)}
                className="rounded border-rose-300 text-rose-600"
              />
              Marcar como foto favorita
            </label>

            <button
              type="submit"
              disabled={uploading}
              className="w-full rounded-full bg-rose-600 py-3 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
            >
              {uploading ? 'Enviando...' : 'Guardar na Galeria'}
            </button>
          </form>
        </div>
      )}

      {/* Modal Novo Álbum */}
      {albumOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-rose-950/60 backdrop-blur-sm p-4">
          <form
            onSubmit={(e) => void handleCreateAlbum(e)}
            className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-serif-romantic text-2xl font-bold text-rose-950">Novo Álbum</h2>
              <button type="button" onClick={() => setAlbumOpen(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <input
              type="text"
              required
              value={newAlbumTitle}
              onChange={(e) => setNewAlbumTitle(e.target.value)}
              placeholder="Ex: Nossa primeira viagem"
              className="w-full rounded-2xl border border-rose-200 px-4 py-2.5 text-sm"
            />
            <textarea
              rows={2}
              value={newAlbumDesc}
              onChange={(e) => setNewAlbumDesc(e.target.value)}
              placeholder="Descrição opcional..."
              className="w-full rounded-2xl border border-rose-200 px-4 py-2 text-sm"
            />
            <button type="submit" className="w-full rounded-full bg-purple-600 py-3 text-sm font-semibold text-white">
              Criar Álbum
            </button>
          </form>
        </div>
      )}

      {/* Lightbox Tela Cheia */}
      {activePhoto && lightboxIdx !== null && (
        <div className="fixed inset-0 z-50 bg-black/92 flex items-center justify-center p-4">
          <button
            type="button"
            onClick={() => setLightboxIdx(null)}
            className="absolute top-4 right-4 rounded-full bg-white/15 p-2.5 text-white hover:bg-white/25"
          >
            <X className="w-5 h-5" />
          </button>

          {lightboxIdx > 0 && (
            <button
              type="button"
              onClick={() => setLightboxIdx(lightboxIdx - 1)}
              className="absolute left-4 rounded-full bg-white/15 p-3 text-white hover:bg-white/25"
            >
              <ChevronLeft className="w-6 h-6" />
            </button>
          )}

          <div className="max-w-4xl w-full text-center space-y-3">
            <img
              src={activePhoto.imageUrl}
              alt={activePhoto.caption || 'Foto'}
              className="max-h-[78vh] mx-auto rounded-2xl object-contain shadow-2xl"
            />
            <div className="text-white space-y-1">
              <p className="font-serif-romantic text-2xl">{activePhoto.caption || 'Memória de vocês'}</p>
              <p className="text-xs text-rose-200">
                {new Date(activePhoto.takenAt).toLocaleDateString('pt-BR', { dateStyle: 'long' })}
              </p>
            </div>
          </div>

          {lightboxIdx < photos.length - 1 && (
            <button
              type="button"
              onClick={() => setLightboxIdx(lightboxIdx + 1)}
              className="absolute right-4 rounded-full bg-white/15 p-3 text-white hover:bg-white/25"
            >
              <ChevronRight className="w-6 h-6" />
            </button>
          )}
        </div>
      )}
    </CoupleLayout>
  );
}
