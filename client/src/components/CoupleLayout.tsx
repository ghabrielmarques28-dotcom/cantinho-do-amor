import React from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  CalendarHeart,
  Crown,
  Gift,
  Heart,
  Home,
  Image as ImageIcon,
  LogOut,
  MailOpen,
  Settings,
  Shield,
  Sparkles,
  Clock,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { FloatingHearts } from './FloatingHearts';
import { AmbientMusicPlayer } from './AmbientMusicPlayer';

export function CoupleLayout({ children }: { children: React.ReactNode }) {
  const { user, couple, entitlements, branding, logout } = useAuth();
  const navigate = useNavigate();

  const navItems = [
    { to: '/app', label: 'Nosso Lar', icon: Home, end: true },
    { to: '/cartas', label: 'Nossas Cartas', icon: MailOpen },
    { to: '/galeria', label: 'Nossa Galeria', icon: ImageIcon },
    { to: '/datas', label: 'Nossas Datas', icon: CalendarHeart },
    { to: '/historia', label: 'Nossa História', icon: Clock },
    { to: '/surpresas', label: 'Surpresas', icon: Gift },
    { to: '/configuracoes', label: 'Personalizar', icon: Settings },
  ];

  const handleLogout = () => {
    logout();
    navigate('/entrar');
  };

  return (
    <div
      className="min-h-screen relative flex flex-col"
      style={{
        background: `radial-gradient(circle at top right, ${couple?.secondaryColor || '#fdf2f8'} 0%, #ffffff 55%, #faf5ff 100%)`,
      }}
    >
      <FloatingHearts count={10} />

      {/* Header */}
      <header className="sticky top-0 z-30 glass-romantic border-b border-rose-100/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <Link to="/app" className="flex items-center gap-2.5 group">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-rose-500 to-purple-600 text-white text-lg shadow-sm group-hover:scale-105 transition">
              {branding.logoEmoji || '💌'}
            </span>
            <div>
              <span className="font-serif-romantic text-xl font-bold text-rose-950 block leading-none">
                {branding.siteName}
              </span>
              {couple && (
                <span className="text-[11px] font-medium text-rose-700/80">
                  {couple.partner1Nickname || couple.partner1Name.split(' ')[0]} &{' '}
                  {couple.partner2Nickname || couple.partner2Name.split(' ')[0]}
                </span>
              )}
            </div>
          </Link>

          <nav className="hidden lg:flex items-center gap-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold transition ${
                      isActive
                        ? 'bg-rose-600 text-white shadow-sm'
                        : 'text-rose-900/80 hover:bg-rose-100/60 hover:text-rose-950'
                    }`
                  }
                >
                  <Icon className="w-3.5 h-3.5" />
                  {item.label}
                </NavLink>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            <AmbientMusicPlayer
              musicUrl={couple?.backgroundMusicUrl}
              musicTitle={couple?.backgroundMusicTitle}
            />

            {couple && (
              <Link
                to={`/casal/${couple.slug}`}
                className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-purple-50 border border-purple-200 px-3 py-1.5 text-xs font-semibold text-purple-800 hover:bg-purple-100 transition"
                title="Abrir URL exclusiva do casal"
              >
                <Sparkles className="w-3.5 h-3.5" />
                /casal/{couple.slug}
              </Link>
            )}

            {entitlements?.planCode === 'PREMIUM' ? (
              <span className="hidden md:inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200 px-2.5 py-1 text-[11px] font-bold text-amber-800">
                <Crown className="w-3 h-3 text-amber-600" /> Premium
              </span>
            ) : (
              <Link
                to="/configuracoes#planos"
                className="hidden md:inline-flex items-center gap-1 rounded-full bg-rose-50 border border-rose-200 px-2.5 py-1 text-[11px] font-semibold text-rose-700 hover:bg-rose-100"
              >
                <Crown className="w-3 h-3" /> Upgrade
              </Link>
            )}

            {user?.role === 'ADMIN' && (
              <Link
                to="/admin"
                className="inline-flex items-center gap-1 rounded-full bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
              >
                <Shield className="w-3.5 h-3.5" /> Admin
              </Link>
            )}

            <button
              type="button"
              onClick={handleLogout}
              className="rounded-full p-2 text-rose-800/75 hover:bg-rose-100 hover:text-rose-950 transition"
              title="Sair"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main content */}
      <main className="relative z-10 flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 pb-24 lg:pb-12 page-enter">
        {children}
      </main>

      {/* Mobile bottom nav */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 glass-romantic border-t border-rose-200/80 px-2 py-1.5 flex items-center justify-around">
        {navItems.slice(0, 6).map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `flex flex-col items-center gap-0.5 rounded-xl px-2 py-1 text-[10px] font-semibold transition ${
                  isActive ? 'text-rose-600' : 'text-rose-900/65'
                }`
              }
            >
              <Icon className="w-4 h-4" />
              <span>{item.label.replace('Nossas ', '').replace('Nossa ', '').replace('Nosso ', '')}</span>
            </NavLink>
          );
        })}
        <NavLink
          to="/configuracoes"
          className={({ isActive }) =>
            `flex flex-col items-center gap-0.5 rounded-xl px-2 py-1 text-[10px] font-semibold transition ${
              isActive ? 'text-rose-600' : 'text-rose-900/65'
            }`
          }
        >
          <Heart className="w-4 h-4" />
          <span>Mais</span>
        </NavLink>
      </nav>
    </div>
  );
}
