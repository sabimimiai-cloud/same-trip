/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { AppShell } from './components/AppShell';
import { CompareStaysView } from './components/CompareStaysView';
import { CoverScreen } from './components/CoverScreen';
import { HomeScreen } from './components/HomeScreen';
import { ProfileView } from './components/ProfileView';
import { PropertyDetailView } from './components/PropertyDetailView';
import { StayBriefView } from './components/StayBriefView';
import { StaysDiscovery } from './components/StaysDiscovery';
import { TripBuilder } from './components/TripBuilder';
import { TripDetailView } from './components/TripDetailView';
import { TripsDashboard } from './components/TripsDashboard';
import { DEMO_PROPERTIES } from './data/properties';
import { useAppStore } from './store/useAppStore';

export default function App() {
  const store = useAppStore();
  const { state, activeTrip, editingTrip, currentView } = store;

  if (currentView === 'cover') {
    return (
      <CoverScreen
        onStartTrip={() => store.enterApp('home')}
        onExploreExperience={() => store.enterApp('stays')}
      />
    );
  }

  const activePropertyId = store.selectedPropertyId ?? DEMO_PROPERTIES[0].id;

  return (
    <AppShell
      currentView={currentView}
      canGoBack={store.canGoBack}
      onBack={store.goBack}
      onNavigate={(view) => store.navigateTo(view)}
      onStartNewTrip={() => store.startNewTrip()}
      onOpenProperty={(propertyId) => store.navigateTo('property-detail', { propertyId })}
      onSearchStays={(query) => store.setStaysSearchQuery(query)}
      profile={state.profile}
      savedPropertyIds={state.savedPropertyIds}
      onToggleSaveProperty={store.toggleSaveProperty}
      compareCount={state.comparePropertyIds.length}
      notifications={state.notifications}
      onMarkAllNotificationsRead={store.markAllNotificationsRead}
      toastMessage={store.toastMessage}
    >
      {currentView === 'home' && (
        <HomeScreen
          profile={state.profile}
          activeTrip={activeTrip}
          savedPropertyIds={state.savedPropertyIds}
          comparePropertyIds={state.comparePropertyIds}
          onStartNewTrip={(type, dest) => store.startNewTrip(type, dest)}
          onContinueTrip={(tripId) => store.navigateTo('trip-detail', { tripId })}
          onOpenStayBrief={(tripId) => store.navigateTo('stay-brief', { tripId })}
          onExploreStays={(query) => {
            if (query !== undefined) store.setStaysSearchQuery(query);
            store.navigateTo('stays');
          }}
          onOpenProperty={(propertyId) => store.navigateTo('property-detail', { propertyId })}
          onToggleSaveProperty={store.toggleSaveProperty}
          onToggleCompareProperty={store.toggleCompareProperty}
          onOpenProfile={() => store.navigateTo('profile')}
          onLoadDemoTrip={store.loadIllustrativeGroupDemo}
        />
      )}

      {currentView === 'plan' && (
        <TripBuilder
          key={editingTrip?.id ?? `new-${store.builderSessionId}-${store.builderSeedType}-${store.builderSeedDest}`}
          profile={state.profile}
          existingTrip={editingTrip}
          seedType={store.builderSeedType}
          seedDestination={store.builderSeedDest}
          onSaveTripBrief={(trip, openAfter) => store.saveTripBrief(trip, openAfter)}
          onCancel={() => store.goBack()}
        />
      )}

      {currentView === 'stay-brief' && activeTrip && (
        <StayBriefView
          trip={activeTrip}
          onEditBrief={(tripId) => store.editExistingTrip(tripId)}
          onSaveBrief={(trip) => store.saveTripBrief(trip, false)}
          onExploreStays={() => {
            if (!activeTrip.flexibleDestination && activeTrip.destination.trim()) {
              store.setStaysSearchQuery(activeTrip.destination.trim());
            } else {
              store.setStaysSearchQuery('');
            }
            store.navigateTo('stays');
          }}
          onOpenTripWorkspace={(tripId) => store.navigateTo('trip-detail', { tripId })}
          onAddCompanion={store.addCompanionToTrip}
          onUpdateCompanion={store.updateCompanionInTrip}
          onRemoveCompanion={store.removeCompanionFromTrip}
          onToggleGroupSkipped={(tripId, skipped) =>
            store.updateTrip(tripId, (t) => ({ ...t, groupSkipped: skipped }))
          }
        />
      )}

      {currentView === 'stay-brief' && !activeTrip && (
        <TripsDashboard
          trips={state.trips}
          onStartNewTrip={() => store.startNewTrip()}
          onOpenTripWorkspace={(tripId) => store.navigateTo('trip-detail', { tripId })}
          onOpenStayBrief={(tripId) => store.navigateTo('stay-brief', { tripId })}
          onSetTripStatus={store.setTripStatus}
          onDeleteTrip={store.deleteTrip}
          onLoadDemoTrip={store.loadIllustrativeGroupDemo}
        />
      )}

      {currentView === 'stays' && (
        <StaysDiscovery
          currency={state.profile.currency}
          activeTrip={activeTrip}
          searchQuery={store.staysSearchQuery}
          onSearchQueryChange={store.setStaysSearchQuery}
          savedPropertyIds={state.savedPropertyIds}
          comparePropertyIds={state.comparePropertyIds}
          onToggleSave={store.toggleSaveProperty}
          onToggleCompare={store.toggleCompareProperty}
          onOpenProperty={(propertyId) => store.navigateTo('property-detail', { propertyId })}
          onOpenCompare={() => store.navigateTo('compare')}
          onStartNewTrip={() => store.startNewTrip()}
        />
      )}

      {currentView === 'property-detail' && (
        <PropertyDetailView
          propertyId={activePropertyId}
          currency={state.profile.currency}
          trips={state.trips}
          activeTrip={activeTrip}
          isSaved={state.savedPropertyIds.includes(activePropertyId)}
          isCompared={state.comparePropertyIds.includes(activePropertyId)}
          onToggleSave={store.toggleSaveProperty}
          onToggleCompare={store.toggleCompareProperty}
          onToggleCandidateForTrip={store.toggleCandidatePropertyForTrip}
          onSelectForTrip={store.selectPropertyForTrip}
          onStartNewTrip={() => store.startNewTrip()}
          onOpenCompare={() => store.navigateTo('compare')}
        />
      )}

      {currentView === 'compare' && (
        <CompareStaysView
          comparePropertyIds={state.comparePropertyIds}
          savedPropertyIds={state.savedPropertyIds}
          currency={state.profile.currency}
          activeTrip={activeTrip}
          onToggleSave={store.toggleSaveProperty}
          onToggleCompare={store.toggleCompareProperty}
          onRemoveFromCompare={store.removeFromCompare}
          onClearCompare={store.clearCompare}
          onOpenProperty={(propertyId) => store.navigateTo('property-detail', { propertyId })}
          onSelectForTrip={store.selectPropertyForTrip}
          onExploreStays={() => store.navigateTo('stays')}
        />
      )}

      {currentView === 'trips' && (
        <TripsDashboard
          trips={state.trips}
          onStartNewTrip={() => store.startNewTrip()}
          onOpenTripWorkspace={(tripId) => store.navigateTo('trip-detail', { tripId })}
          onOpenStayBrief={(tripId) => store.navigateTo('stay-brief', { tripId })}
          onSetTripStatus={store.setTripStatus}
          onDeleteTrip={store.deleteTrip}
          onLoadDemoTrip={store.loadIllustrativeGroupDemo}
        />
      )}

      {currentView === 'trip-detail' && activeTrip && (
        <TripDetailView
          trip={activeTrip}
          onUpdateTrip={store.updateTrip}
          onSetTripStatus={store.setTripStatus}
          onOpenStayBrief={(tripId) => store.navigateTo('stay-brief', { tripId })}
          onEditStayBrief={(tripId) => store.editExistingTrip(tripId)}
          onExploreStays={() => store.navigateTo('stays')}
          onOpenProperty={(propertyId) => store.navigateTo('property-detail', { propertyId })}
          onSelectPropertyForTrip={store.selectPropertyForTrip}
          onToggleCandidateForTrip={store.toggleCandidatePropertyForTrip}
        />
      )}

      {currentView === 'trip-detail' && !activeTrip && (
        <TripsDashboard
          trips={state.trips}
          onStartNewTrip={() => store.startNewTrip()}
          onOpenTripWorkspace={(tripId) => store.navigateTo('trip-detail', { tripId })}
          onOpenStayBrief={(tripId) => store.navigateTo('stay-brief', { tripId })}
          onSetTripStatus={store.setTripStatus}
          onDeleteTrip={store.deleteTrip}
          onLoadDemoTrip={store.loadIllustrativeGroupDemo}
        />
      )}

      {currentView === 'profile' && (
        <ProfileView
          profile={state.profile}
          trips={state.trips}
          savedPropertyIds={state.savedPropertyIds}
          onUpdateProfile={store.updateProfile}
          onOpenStayBrief={(tripId) => store.navigateTo('stay-brief', { tripId })}
          onOpenProperty={(propertyId) => store.navigateTo('property-detail', { propertyId })}
          onRemoveSavedProperty={store.toggleSaveProperty}
          onReopenCover={store.reopenCover}
          onResetAllData={store.resetPrototypeData}
        />
      )}
    </AppShell>
  );
}
