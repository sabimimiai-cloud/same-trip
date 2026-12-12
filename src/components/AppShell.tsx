import React, { useState } from 'react';
import {
  ArrowLeft,
  Bell,
  Briefcase,
  Compass,
  Heart,
  HelpCircle,
  Home,
  PlusCircle,
  Search,
  User,
  X,
} from 'lucide-react';
import { DEMO_PROPERTIES } from '../data/properties';
import { AppNotification, AppView, CurrencyCode, NavTab, UserProfile } from '../types';
import { formatUsdInCurrency } from '../utils/currency';
import { SafeImage } from './ui/SafeImage';

interface AppShellProps {
  currentView: AppView;
  canGoBack: boolean;
  onBack: () => void;
  onNavigate: (view: AppView) => void;
  onStartNewTrip: () => void;
  onOpenProperty: (propertyId: string) => void;
  onSearchStays: (query: string) => void;
  profile: UserProfile;
  savedPropertyIds: string[];
  onToggleSaveProperty: (propertyId: string, name?: string) => void;
  compareCount: number;
  notifications: AppNotification[];
  onMarkAllNotificationsRead: () => void;
  toastMessage: string | null;
  children: React.ReactNode;
}

const VIEW_TITLES: Record<AppView, string> = {
  cover: 'Same Trip',
  home: 'Home',
  plan: 'Plan a Trip',
  'stay-brief': 'Stay Brief',
  stays: 'Sample Stays',
  'property-detail': 'Stay Details',
  compare: 'Compare Stays',
  trips: 'Your Trips',
  'trip-detail': 'Trip Workspace',
  profile: 'Profile',
};

function getActiveTab(view: AppView): NavTab {
  if (view === 'home') return 'home';
  if (view === 'plan' || view === 'stay-brief') return 'plan';
  if (view === 'stays' || view === 'property-detail' || view === 'compare') return 'stays';
  if (view === 'trips' || view === 'trip-detail') return 'trips';
  if (view === 'profile') return 'profile';
  return 'home';
}

const AVATAR_COLORS: Record<UserProfile['avatarTone'], string> = {
  coral: 'bg-[#FF5A5F] text-white',
  slate: 'bg-[#222222] text-white',
  sage: 'bg-emerald-700 text-white',
  amber: 'bg-amber-700 text-white',
};

export const AppShell: React.FC<AppShellProps> = ({
  currentView,
  canGoBack,
  onBack,
  onNavigate,
  onStartNewTrip,
  onOpenProperty,
  onSearchStays,
  profile,
  savedPropertyIds,
  onToggleSaveProperty,
  compareCount,
  notifications,
  onMarkAllNotificationsRead,
  toastMessage,
  children,
}) => {
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchInput, setSearchInput] = useState('');
  const [notifOpen, setNotifOpen] = useState(false);
  const [savedOpen, setSavedOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);

  const activeTab = getActiveTab(currentView);
  const unreadCount = notifications.filter((n) => !n.read).length;
  const isSubView =
    currentView === 'property-detail' ||
    currentView === 'compare' ||
    currentView === 'stay-brief' ||
    currentView === 'trip-detail';

  const savedProperties = DEMO_PROPERTIES.filter((p) => savedPropertyIds.includes(p.id));
  const initial = (profile.displayName.trim()[0] || 'T').toUpperCase();

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSearchStays(searchInput.trim());
    setSearchOpen(false);
    onNavigate('stays');
  };

  const navItems: Array<{ id: NavTab; view: AppView; label: string; icon: React.FC<{ className?: string }> }> = [
    { id: 'home', view: 'home', label: 'Home', icon: Home },
    { id: 'plan', view: 'plan', label: 'Plan', icon: PlusCircle },
    { id: 'stays', view: 'stays', label: 'Stays', icon: Compass },
    { id: 'trips', view: 'trips', label: 'Trips', icon: Briefcase },
    { id: 'profile', view: 'profile', label: 'Profile', icon: User },
  ];

  return (
    <div className="min-h-screen bg-white text-[#222222] flex flex-col">
      {/* Desktop & Tablet Top Navigation (3-zone contract) */}
      <header className="hidden md:block sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-[#EBEBEB]">
        <div className="max-w-[1200px] mx-auto px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line wordmark */}
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="text-base font-bold tracking-tight text-[#222222] hover:text-[#E84B50] transition-colors whitespace-nowrap shrink-0 flex items-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF5A5F] rounded-md px-1"
          >
            <span className="text-[#FF5A5F] font-bold">Same Trip</span>
            <span className="text-[#EBEBEB]" aria-hidden="true">|</span>
            <span className="text-xs font-medium text-[#717171]">Concept</span>
          </button>

          {/* Zone 2: 5 concise single-line primary links */}
          <nav aria-label="Primary navigation" className="flex items-center gap-6">
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => (item.id === 'plan' ? onStartNewTrip() : onNavigate(item.view))}
                  className={`py-5 text-sm font-medium whitespace-nowrap shrink-0 border-b-2 transition-colors focus-visible:outline-none ${
                    isActive
                      ? 'border-[#FF5A5F] text-[#222222] font-semibold'
                      : 'border-transparent text-[#717171] hover:text-[#222222]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Global utility triggers & primary access */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search sample stays"
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[#222222] hover:bg-[#F7F7F7] transition-colors"
              title="Search stays"
            >
              <Search className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => setSavedOpen(true)}
              aria-label={`Saved stays (${savedProperties.length})`}
              className="relative min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[#222222] hover:bg-[#F7F7F7] transition-colors"
              title="Saved stays"
            >
              <Heart className={`w-4 h-4 ${savedProperties.length > 0 ? 'fill-[#FF5A5F] text-[#FF5A5F]' : ''}`} />
              {savedProperties.length > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-[#222222] text-white text-[10px] font-semibold flex items-center justify-center tabular-nums">
                  {savedProperties.length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setNotifOpen(true);
                onMarkAllNotificationsRead();
              }}
              aria-label="Notifications"
              className="relative min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[#222222] hover:bg-[#F7F7F7] transition-colors"
              title="Notifications"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-[#FF5A5F]" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setHelpOpen(true)}
              aria-label="Help and support"
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[#717171] hover:text-[#222222] hover:bg-[#F7F7F7] transition-colors"
              title="Help & concept info"
            >
              <HelpCircle className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => onNavigate('profile')}
              aria-label="Open profile"
              className={`ml-1 w-9 h-9 rounded-full text-xs font-semibold flex items-center justify-center shrink-0 transition-transform hover:scale-105 ${AVATAR_COLORS[profile.avatarTone]}`}
            >
              {initial}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Compact Header (h-14 = 56px) */}
      <header className="md:hidden sticky top-0 z-30 h-14 bg-white/95 backdrop-blur-md border-b border-[#EBEBEB] px-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0">
          {isSubView && canGoBack ? (
            <button
              type="button"
              onClick={onBack}
              aria-label="Go back"
              className="min-h-[44px] min-w-[44px] -ml-2 flex items-center justify-center text-[#222222]"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="text-sm font-bold text-[#FF5A5F] tracking-tight shrink-0"
            >
              Same Trip
            </button>
          )}
          <span className="text-base font-semibold text-[#222222] truncate">
            {VIEW_TITLES[currentView]}
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            aria-label="Search stays"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center text-[#222222]"
          >
            <Search className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => setSavedOpen(true)}
            aria-label="Saved stays"
            className="relative min-h-[44px] min-w-[44px] flex items-center justify-center text-[#222222]"
          >
            <Heart className={`w-5 h-5 ${savedProperties.length > 0 ? 'fill-[#FF5A5F] text-[#FF5A5F]' : ''}`} />
          </button>
          <button
            type="button"
            onClick={() => {
              setNotifOpen(true);
              onMarkAllNotificationsRead();
            }}
            aria-label="Notifications"
            className="relative min-h-[44px] min-w-[44px] flex items-center justify-center text-[#222222]"
          >
            <Bell className="w-5 h-5" />
            {unreadCount > 0 && (
              <span className="absolute top-3 right-3 w-2 h-2 rounded-full bg-[#FF5A5F]" />
            )}
          </button>
        </div>
      </header>

      {/* Main Controlled-Width Centered App Canvas */}
      <main className="flex-1 w-full max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 pb-24 md:pb-12">
        {isSubView && canGoBack && (
          <div className="hidden md:flex items-center justify-between mb-5">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-2 text-sm font-medium text-[#717171] hover:text-[#222222] transition-colors min-h-[36px]"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back</span>
            </button>

            {compareCount > 0 && currentView !== 'compare' && (
              <button
                type="button"
                onClick={() => onNavigate('compare')}
                className="text-sm font-medium text-[#222222] hover:text-[#E84B50] underline underline-offset-4"
              >
                Compare selected stays ({compareCount}/3)
              </button>
            )}
          </div>
        )}

        {children}
      </main>

      {/* Quiet Footer on Desktop */}
      <footer className="hidden md:block border-t border-[#EBEBEB] bg-[#F7F7F7]">
        <div className="max-w-[1200px] mx-auto px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#717171]">
          <p>Independent concept experience · Not affiliated with or endorsed by Airbnb.</p>
          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={() => setHelpOpen(true)}
              className="hover:text-[#222222] transition-colors"
            >
              How this concept works
            </button>
            <button
              type="button"
              onClick={() => onNavigate('profile')}
              className="hover:text-[#222222] transition-colors"
            >
              Settings & local data
            </button>
          </div>
        </div>
      </footer>

      {/* Mobile Fixed Bottom Navigation (h-16 = 64px) */}
      <nav
        aria-label="Mobile bottom navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-16 bg-white/95 backdrop-blur-md border-t border-[#EBEBEB] grid grid-cols-5 items-center"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => (item.id === 'plan' ? onStartNewTrip() : onNavigate(item.view))}
              className={`flex flex-col items-center justify-center h-full min-w-[44px] transition-colors ${
                isActive ? 'text-[#FF5A5F]' : 'text-[#717171]'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[11px] font-medium mt-1 leading-none">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Toast Notification */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-50 bg-[#222222] text-white px-5 py-3 rounded-xl shadow-lg text-sm font-medium max-w-[calc(100vw-2rem)] sm:max-w-lg text-center leading-snug"
        >
          {toastMessage}
        </div>
      )}

      {/* Search Modal */}
      {searchOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-start justify-center p-4 pt-16 sm:pt-24">
          <div className="bg-white border border-[#EBEBEB] rounded-2xl w-full max-w-lg p-6 shadow-xl space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-[#222222]">Find a sample stay</h2>
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                aria-label="Close search"
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg hover:bg-[#F7F7F7]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSearchSubmit} className="space-y-4">
              <div>
                <label htmlFor="global-stay-search" className="block text-xs font-medium text-[#717171] mb-1.5">
                  Where are you thinking of staying?
                </label>
                <input
                  id="global-stay-search"
                  type="text"
                  autoFocus
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Try Lisbon, Barcelona, Tokyo, or Zermatt..."
                  className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-[#EBEBEB] bg-[#F7F7F7] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#FF5A5F] text-sm"
                />
              </div>

              <div className="flex flex-wrap gap-2">
                {['Lisbon', 'Barcelona', 'Tokyo', 'Zermatt', 'New York', 'Bali'].map((city) => (
                  <button
                    key={city}
                    type="button"
                    onClick={() => {
                      onSearchStays(city);
                      setSearchOpen(false);
                      onNavigate('stays');
                    }}
                    className="px-3 py-1.5 rounded-lg border border-[#EBEBEB] bg-white hover:bg-[#F7F7F7] text-xs font-medium text-[#222222]"
                  >
                    {city}
                  </button>
                ))}
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSearchOpen(false)}
                  className="min-h-[44px] px-4 py-2 rounded-lg border border-[#EBEBEB] text-sm font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="min-h-[44px] px-5 py-2 rounded-lg bg-[#FF5A5F] hover:bg-[#E84B50] text-white text-sm font-semibold"
                >
                  Show stays
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Saved Stays Drawer */}
      {savedOpen && (
        <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-sm flex justify-end">
          <div className="bg-white w-full max-w-md h-full flex flex-col border-l border-[#EBEBEB] shadow-2xl">
            <div className="p-5 border-b border-[#EBEBEB] flex items-center justify-between">
              <div>
                <h2 className="text-lg font-semibold text-[#222222]">Your saved stays</h2>
                <p className="text-xs text-[#717171]">Sample places you’ve bookmarked to revisit together</p>
              </div>
              <button
                type="button"
                onClick={() => setSavedOpen(false)}
                aria-label="Close saved stays"
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg hover:bg-[#F7F7F7]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {savedProperties.length === 0 ? (
                <div className="text-center py-12 space-y-3">
                  <Heart className="w-8 h-8 mx-auto text-[#717171]" />
                  <p className="text-sm font-medium text-[#222222]">No saved stays yet</p>
                  <p className="text-xs text-[#717171] max-w-xs mx-auto leading-relaxed">
                    Nothing is bookmarked yet. Saving a stay keeps it handy here so your group can compare favourites side by side.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSavedOpen(false);
                      onNavigate('stays');
                    }}
                    className="min-h-[40px] px-4 py-2 rounded-lg bg-[#FF5A5F] text-white text-xs font-semibold"
                  >
                    Browse sample stays
                  </button>
                </div>
              ) : (
                savedProperties.map((prop) => (
                  <div
                    key={prop.id}
                    className="flex gap-3 p-3 border border-[#EBEBEB] rounded-xl bg-white"
                  >
                    <div className="w-24 h-20 rounded-lg overflow-hidden shrink-0 bg-[#F7F7F7]">
                      <SafeImage
                        src={prop.images[0]}
                        alt={prop.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="flex-1 min-w-0 flex flex-col justify-between">
                      <div>
                        <p className="text-sm font-semibold text-[#222222] truncate">{prop.name}</p>
                        <p className="text-xs text-[#717171] truncate">
                          {prop.city}, {prop.country}
                        </p>
                        <p className="text-xs font-medium text-[#222222] mt-1 tabular-nums">
                          {formatUsdInCurrency(prop.illustrativeNightlyUsd, profile.currency as CurrencyCode)}{' '}
                          <span className="font-normal text-[#717171]">/ night (illustrative)</span>
                        </p>
                      </div>
                      <div className="flex items-center gap-3 mt-2">
                        <button
                          type="button"
                          onClick={() => {
                            setSavedOpen(false);
                            onOpenProperty(prop.id);
                          }}
                          className="text-xs font-semibold text-[#FF5A5F] hover:text-[#E84B50]"
                        >
                          View details
                        </button>
                        <button
                          type="button"
                          onClick={() => onToggleSaveProperty(prop.id, prop.name)}
                          className="text-xs text-[#717171] hover:text-[#222222]"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Notifications Drawer */}
      {notifOpen && (
        <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-sm flex justify-end">
          <div className="bg-white w-full max-w-md h-full flex flex-col border-l border-[#EBEBEB] shadow-2xl">
            <div className="p-5 border-b border-[#EBEBEB] flex items-center justify-between">
              <h2 className="text-lg font-semibold text-[#222222]">Notifications</h2>
              <button
                type="button"
                onClick={() => setNotifOpen(false)}
                aria-label="Close notifications"
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg hover:bg-[#F7F7F7]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {notifications.map((n) => (
                <div
                  key={n.id}
                  className="p-4 rounded-xl border border-[#EBEBEB] bg-[#F7F7F7] space-y-1.5"
                >
                  <p className="text-sm font-semibold text-[#222222]">{n.title}</p>
                  <p className="text-xs text-[#717171] leading-relaxed">{n.message}</p>
                  {n.targetView && (
                    <button
                      type="button"
                      onClick={() => {
                        setNotifOpen(false);
                        onNavigate(n.targetView!);
                      }}
                      className="text-xs font-semibold text-[#FF5A5F] hover:text-[#E84B50] pt-1"
                    >
                      Open
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Help & Support Modal */}
      {helpOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white border border-[#EBEBEB] rounded-2xl w-full max-w-lg p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-[#222222]">
                How Same Trip works
              </h2>
              <button
                type="button"
                onClick={() => setHelpOpen(false)}
                aria-label="Close help"
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg hover:bg-[#F7F7F7]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-sm text-[#222222] leading-relaxed">
              <p>
                Deciding where to stay with other people often falls on one person juggling chats, links, and mismatched budgets. <strong>Same Trip</strong> puts everyone’s needs into a shared <strong>Stay Brief</strong>, highlights where you agree or differ, and shows how sample properties fit—trade-offs and unknowns included.
              </p>
              <div className="bg-[#F7F7F7] border border-[#EBEBEB] rounded-xl p-4 space-y-1.5 text-xs text-[#717171]">
                <p className="font-semibold text-[#222222]">Good to know before you plan</p>
                <p>• All properties, prices, and ratings shown here are illustrative examples—not live inventory or real bookings.</p>
                <p>• Group Preferences work right on this device so you can test compromises without sending real invitations.</p>
                <p>• When a stay is missing information (like Wi-Fi speed or step-free entry), Stay Fit gives it zero positive points rather than guessing.</p>
              </div>
              <p className="text-xs font-medium text-[#717171] uppercase tracking-wider">
                INDEPENDENT CONCEPT EXPERIENCE · NOT AFFILIATED WITH AIRBNB.
              </p>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setHelpOpen(false)}
                className="min-h-[44px] px-5 py-2 rounded-lg bg-[#222222] text-white text-sm font-medium"
              >
                Got it
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
