import React, { useState } from 'react';
import {
  AlertCircle,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Compass,
  Edit3,
  FileText,
  MapPin,
  Plus,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { DEMO_PROPERTIES, TRIP_TYPE_META } from '../data/properties';
import { ChecklistItem, ItineraryItem, TripBrief, TripStatus } from '../types';
import { formatUsdInCurrency } from '../utils/currency';
import { computeGroupAlignment } from '../utils/groupAlignment';
import { formatDateRange, formatTravellerSummary } from '../utils/stayBriefSummary';
import { evaluateStayFit } from '../utils/stayFitEngine';
import { canTransitionTripStatus, evaluateTripReadiness } from '../utils/tripStatusRules';
import { SafeImage } from './ui/SafeImage';

interface TripDetailViewProps {
  trip: TripBrief;
  onUpdateTrip: (tripId: string, updater: (t: TripBrief) => TripBrief) => void;
  onSetTripStatus: (tripId: string, status: TripStatus) => void;
  onOpenStayBrief: (tripId: string) => void;
  onEditStayBrief: (tripId: string) => void;
  onExploreStays: () => void;
  onOpenProperty: (propertyId: string) => void;
  onSelectPropertyForTrip: (tripId: string, propertyId: string | null, propertyName?: string) => void;
  onToggleCandidateForTrip: (tripId: string, propertyId: string, propertyName?: string) => void;
}

export const TripDetailView: React.FC<TripDetailViewProps> = ({
  trip,
  onUpdateTrip,
  onSetTripStatus,
  onOpenStayBrief,
  onEditStayBrief,
  onExploreStays,
  onOpenProperty,
  onSelectPropertyForTrip,
  onToggleCandidateForTrip,
}) => {
  const [newTaskText, setNewTaskText] = useState('');
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [editingTaskText, setEditingTaskText] = useState('');

  const [showItinForm, setShowItinForm] = useState(false);
  const [editingItinId, setEditingItinId] = useState<string | null>(null);
  const [itinDate, setItinDate] = useState(
    trip.checkIn || new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10)
  );
  const [itinTime, setItinTime] = useState('10:00');
  const [itinTitle, setItinTitle] = useState('');
  const [itinNotes, setItinNotes] = useState('');

  const [statusFeedback, setStatusFeedback] = useState<string | null>(null);

  const selectedProperty = trip.selectedPropertyId
    ? DEMO_PROPERTIES.find((p) => p.id === trip.selectedPropertyId)
    : null;
  const candidateProperties = DEMO_PROPERTIES.filter((p) =>
    trip.candidatePropertyIds.includes(p.id)
  );

  const alignment = computeGroupAlignment(trip);
  const readiness = evaluateTripReadiness(trip);
  const completionPct = readiness.checklistPct;

  const handleStageClick = (targetStatus: TripStatus) => {
    const check = canTransitionTripStatus(trip, targetStatus);
    if (!check.allowed) {
      setStatusFeedback(check.reason ?? 'Complete the required steps before changing stages.');
    } else {
      setStatusFeedback(null);
    }
    onSetTripStatus(trip.id, targetStatus);
  };

  const handleAddChecklistItem = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newTaskText.trim();
    if (!clean) return;
    const item: ChecklistItem = {
      id: `chk-${Date.now()}`,
      text: clean,
      completed: false,
    };
    onUpdateTrip(trip.id, (t) => ({ ...t, checklist: [...t.checklist, item] }));
    setNewTaskText('');
  };

  const toggleChecklistItem = (id: string) => {
    onUpdateTrip(trip.id, (t) => ({
      ...t,
      checklist: t.checklist.map((c) => (c.id === id ? { ...c, completed: !c.completed } : c)),
    }));
  };

  const saveEditedTask = (id: string) => {
    const clean = editingTaskText.trim();
    if (!clean) return;
    onUpdateTrip(trip.id, (t) => ({
      ...t,
      checklist: t.checklist.map((c) => (c.id === id ? { ...c, text: clean } : c)),
    }));
    setEditingTaskId(null);
  };

  const removeChecklistItem = (id: string) => {
    onUpdateTrip(trip.id, (t) => ({
      ...t,
      checklist: t.checklist.filter((c) => c.id !== id),
    }));
  };

  const openAddItin = () => {
    setEditingItinId(null);
    setItinDate(trip.checkIn || new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10));
    setItinTime('10:00');
    setItinTitle('');
    setItinNotes('');
    setShowItinForm(true);
  };

  const openEditItin = (item: ItineraryItem) => {
    setEditingItinId(item.id);
    setItinDate(item.date);
    setItinTime(item.time);
    setItinTitle(item.title);
    setItinNotes(item.notes);
    setShowItinForm(true);
  };

  const handleSaveItineraryItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!itinTitle.trim()) return;
    if (editingItinId) {
      onUpdateTrip(trip.id, (t) => ({
        ...t,
        itinerary: t.itinerary.map((it) =>
          it.id === editingItinId
            ? {
                ...it,
                date: itinDate,
                time: itinTime,
                title: itinTitle.trim(),
                notes: itinNotes.trim(),
                isIllustrative: false,
              }
            : it
        ),
      }));
    } else {
      const newItem: ItineraryItem = {
        id: `itin-${Date.now()}`,
        date: itinDate,
        time: itinTime,
        title: itinTitle.trim(),
        notes: itinNotes.trim(),
        isIllustrative: false,
      };
      onUpdateTrip(trip.id, (t) => ({
        ...t,
        itinerary: [...t.itinerary, newItem],
      }));
    }
    setShowItinForm(false);
    setEditingItinId(null);
  };

  const deleteItineraryItem = (id: string) => {
    onUpdateTrip(trip.id, (t) => ({
      ...t,
      itinerary: t.itinerary.filter((it) => it.id !== id),
    }));
  };

  const sortedItinerary = [...trip.itinerary].sort((a, b) =>
    `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`)
  );

  return (
    <div className="space-y-8">
      {/* Trip Header */}
      <header className="bg-white border border-[#EBEBEB] rounded-2xl p-6 sm:p-8 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
          <div className="space-y-2">
            <p className="text-xs font-medium text-[#717171]">
              Trip Workspace · {TRIP_TYPE_META[trip.tripType].title}
            </p>
            <h1
              className="text-2xl sm:text-3xl font-semibold text-[#222222]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {trip.name}
            </h1>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-[#717171]">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-[#222222]" />
                {trip.flexibleDestination || !trip.destination.trim()
                  ? 'Flexible destination'
                  : trip.destination}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-[#222222]" />
                {formatDateRange(trip)}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Users className="w-4 h-4 text-[#222222]" />
                {formatTravellerSummary(trip)}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div
              role="group"
              aria-label="Trip stage"
              className="inline-flex items-center gap-1 p-1 rounded-lg border border-[#EBEBEB] bg-[#F7F7F7]"
            >
              {(
                [
                  { id: 'planning', label: 'Planning', allowed: true },
                  { id: 'upcoming', label: 'Upcoming', allowed: readiness.canMarkUpcoming },
                  { id: 'completed', label: 'Completed', allowed: readiness.canMarkCompleted },
                ] as Array<{ id: TripStatus; label: string; allowed: boolean }>
              ).map((stage) => {
                const isActive = trip.status === stage.id;
                return (
                  <button
                    key={stage.id}
                    type="button"
                    aria-pressed={isActive}
                    aria-disabled={!stage.allowed && !isActive}
                    onClick={() => handleStageClick(stage.id)}
                    className={`min-h-[34px] px-3 py-1 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                      isActive
                        ? 'bg-[#222222] text-white shadow-xs'
                        : stage.allowed
                          ? 'text-[#222222] hover:bg-white'
                          : 'text-[#717171] opacity-65 cursor-not-allowed'
                    }`}
                  >
                    {stage.label}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => onOpenStayBrief(trip.id)}
              className="min-h-[40px] px-3.5 py-2 rounded-lg border border-[#EBEBEB] hover:bg-[#F7F7F7] text-xs font-semibold text-[#222222] whitespace-nowrap"
            >
              Review Stay Brief
            </button>

            <button
              type="button"
              onClick={() => onEditStayBrief(trip.id)}
              className="min-h-[40px] px-3.5 py-2 rounded-lg border border-[#EBEBEB] hover:bg-[#F7F7F7] text-xs font-semibold text-[#222222] inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>Update choices</span>
            </button>
          </div>
        </div>

        {/* Stage Readiness & Feedback */}
        {trip.status === 'completed' ? (
          <div className="text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl p-3.5 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
            <span>
              <strong>Completed trip:</strong> Stay Brief, dates, preferred stay, and all {readiness.checklistTotalCount} checklist items are complete.
            </span>
          </div>
        ) : (
          <div className="bg-[#F7F7F7] border border-[#EBEBEB] rounded-xl p-3.5 text-xs text-[#717171] flex flex-wrap items-center justify-between gap-2">
            <span>
              {!readiness.canMarkUpcoming
                ? `To move to Upcoming: ${readiness.missingForUpcoming.join(' · ')}.`
                : !readiness.canMarkCompleted
                  ? `Ready for Upcoming. To mark Completed: ${readiness.missingForCompleted.join(' · ')}.`
                  : 'All planning steps and checklist items are done—ready to mark Completed.'}
            </span>
          </div>
        )}

        {statusFeedback && (
          <div
            role="alert"
            className="text-xs text-[#E84B50] bg-[#FF5A5F]/10 border border-[#FF5A5F]/30 rounded-xl p-3.5 flex items-start gap-2"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{statusFeedback}</span>
          </div>
        )}

        {/* Selected Stay & Group Alignment Row */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-[#EBEBEB]">
          {/* Selected Sample Stay */}
          <div className="bg-[#F7F7F7] border border-[#EBEBEB] rounded-xl p-4 flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#717171]">
                Your group’s preferred stay
              </span>
              {selectedProperty && (
                <button
                  type="button"
                  onClick={() => onSelectPropertyForTrip(trip.id, null)}
                  className="text-xs text-[#717171] hover:text-[#E84B50]"
                >
                  Clear
                </button>
              )}
            </div>

            {selectedProperty ? (
              <div className="flex items-center gap-3">
                <div className="w-20 h-16 rounded-lg overflow-hidden shrink-0 bg-white">
                  <SafeImage
                    src={selectedProperty.images[0]}
                    alt={selectedProperty.name}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <button
                    type="button"
                    onClick={() => onOpenProperty(selectedProperty.id)}
                    className="text-sm font-semibold text-[#222222] hover:text-[#E84B50] text-left truncate block w-full"
                  >
                    {selectedProperty.name}
                  </button>
                  <p className="text-xs text-[#717171] truncate">
                    {selectedProperty.city} ·{' '}
                    {formatUsdInCurrency(selectedProperty.illustrativeNightlyUsd, trip.currency)}/night (sample)
                  </p>
                  <p className="text-[11px] text-[#717171] mt-0.5">
                    Preferred stay for planning — not a real booking
                  </p>
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-between gap-3">
                <p className="text-xs text-[#717171]">
                  No preferred stay picked yet. Browse sample stays to check Stay Fit together.
                </p>
                <button
                  type="button"
                  onClick={onExploreStays}
                  className="min-h-[36px] px-3 py-1.5 rounded-lg bg-[#FF5A5F] hover:bg-[#E84B50] text-white text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 whitespace-nowrap"
                >
                  <Compass className="w-3.5 h-3.5" />
                  <span>Browse sample stays</span>
                </button>
              </div>
            )}
          </div>

          {/* Group Alignment Snapshot */}
          <div className="bg-[#F7F7F7] border border-[#EBEBEB] rounded-xl p-4 flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#717171]">
                Group alignment
              </span>
              <button
                type="button"
                onClick={() => onOpenStayBrief(trip.id)}
                className="text-xs font-semibold text-[#FF5A5F] hover:text-[#E84B50] whitespace-nowrap"
              >
                Update group preferences
              </button>
            </div>
            {trip.tripType === 'solo' && trip.groupSkipped ? (
              <p className="text-xs text-[#717171]">
                Planning solo — no group alignment needed.
              </p>
            ) : (
              <div className="text-xs text-[#222222] space-y-1">
                <p>
                  <strong>{alignment.respondedCount}</strong> of{' '}
                  <strong>{alignment.totalParticipants}</strong>{' '}
                  {alignment.totalParticipants === 1 ? 'person is' : 'people are'} included
                </p>
                <p className="text-[#717171]">
                  {alignment.conflicts.length > 0
                    ? `${alignment.conflicts.length} ${
                        alignment.conflicts.length === 1 ? 'difference' : 'differences'
                      } to talk through in your Stay Brief.`
                    : 'Everyone’s wishes are lining up nicely.'}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Shortlisted Sample Properties */}
        <div className="pt-4 border-t border-[#EBEBEB] space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-[#222222]">
                Stays on your shortlist ({candidateProperties.length})
              </h2>
              <p className="text-xs text-[#717171]">
                Keep strong contenders here while your group weighs trade-offs before picking a favourite.
              </p>
            </div>
            <button
              type="button"
              onClick={onExploreStays}
              className="text-xs font-semibold text-[#FF5A5F] hover:text-[#E84B50] whitespace-nowrap"
            >
              + Add sample stays
            </button>
          </div>

          {candidateProperties.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {candidateProperties.map((prop) => {
                const isPreferred = trip.selectedPropertyId === prop.id;
                const fit = evaluateStayFit(prop, trip);
                return (
                  <div
                    key={prop.id}
                    className={`p-3 rounded-xl border flex items-center justify-between gap-3 ${
                      isPreferred
                        ? 'border-[#222222] bg-[#F7F7F7]'
                        : 'border-[#EBEBEB] bg-white'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-16 h-14 rounded-lg overflow-hidden shrink-0 bg-[#F7F7F7]">
                        <SafeImage
                          src={prop.images[0]}
                          alt={prop.name}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="min-w-0">
                        <button
                          type="button"
                          onClick={() => onOpenProperty(prop.id)}
                          className="text-sm font-semibold text-[#222222] hover:text-[#E84B50] truncate block text-left"
                        >
                          {prop.name}
                        </button>
                        <p className="text-xs text-[#717171] tabular-nums">
                          {prop.city} · {formatUsdInCurrency(prop.illustrativeNightlyUsd, trip.currency)}/n (sample) ·{' '}
                          {fit.isReliable && fit.overallScore !== null
                            ? `Stay Fit ${fit.overallScore}/100`
                            : fit.confidenceLabel}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          onSelectPropertyForTrip(
                            trip.id,
                            isPreferred ? null : prop.id,
                            prop.name
                          )
                        }
                        className={`min-h-[34px] px-2.5 py-1 rounded-lg text-xs font-semibold whitespace-nowrap ${
                          isPreferred
                            ? 'bg-[#222222] text-white'
                            : 'bg-[#F7F7F7] hover:bg-[#EBEBEB] text-[#222222]'
                        }`}
                      >
                        {isPreferred ? 'Preferred' : 'Choose preferred'}
                      </button>
                      <button
                        type="button"
                        onClick={() => onToggleCandidateForTrip(trip.id, prop.id, prop.name)}
                        aria-label={`Remove ${prop.name} from shortlist`}
                        className="w-8 h-8 rounded-lg flex items-center justify-center text-[#717171] hover:text-[#E84B50] hover:bg-[#F7F7F7]"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-xs text-[#717171]">
              Nothing on your shortlist yet. Open any sample stay and tap “Add to our shortlist” to compare contenders here.
            </p>
          )}
        </div>
      </header>

      {/* Main Workspace Grid: Checklist + Itinerary + Notes */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Preparation Checklist (Left 6 cols) */}
        <section className="lg:col-span-6 bg-white border border-[#EBEBEB] rounded-2xl p-6 space-y-5">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold text-[#222222]">Trip checklist</h2>
              <p className="text-xs text-[#717171]">
                Keep track of bookings, packing, and group jobs—add, edit, or tick things off anytime
              </p>
            </div>
            <span className="text-sm font-bold text-[#222222] tabular-nums">
              {completionPct}%
            </span>
          </div>

          <div className="w-full h-2 bg-[#EBEBEB] rounded-full overflow-hidden">
            <div
              className="h-full bg-[#FF5A5F] transition-all duration-200"
              style={{ width: `${completionPct}%` }}
            />
          </div>

          <form onSubmit={handleAddChecklistItem} className="flex gap-2">
            <input
              type="text"
              value={newTaskText}
              onChange={(e) => setNewTaskText(e.target.value)}
              placeholder="Add a task for the group..."
              aria-label="New checklist task"
              className="flex-1 min-h-[42px] px-3.5 py-2 rounded-xl border border-[#EBEBEB] bg-[#F7F7F7] focus:bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#FF5A5F]"
            />
            <button
              type="submit"
              className="min-h-[42px] px-4 py-2 rounded-xl bg-[#222222] hover:bg-[#333333] text-white text-xs font-semibold inline-flex items-center gap-1.5 shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Add</span>
            </button>
          </form>

          <ul className="divide-y divide-[#EBEBEB]">
            {trip.checklist.map((item) => (
              <li key={item.id} className="py-3 flex items-center justify-between gap-2">
                {editingTaskId === item.id ? (
                  <div className="flex-1 flex items-center gap-2">
                    <input
                      type="text"
                      value={editingTaskText}
                      onChange={(e) => setEditingTaskText(e.target.value)}
                      className="flex-1 min-h-[36px] px-2.5 py-1 rounded-lg border border-[#EBEBEB] text-sm"
                      autoFocus
                    />
                    <button
                      type="button"
                      onClick={() => saveEditedTask(item.id)}
                      className="min-h-[36px] px-3 py-1 rounded-lg bg-[#222222] text-white text-xs font-medium"
                    >
                      Save
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingTaskId(null)}
                      className="min-h-[36px] px-2 py-1 text-xs text-[#717171]"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <>
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={item.completed}
                      onClick={() => toggleChecklistItem(item.id)}
                      className="flex-1 flex items-center gap-3 text-left min-h-[36px]"
                    >
                      <span
                        className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                          item.completed
                            ? 'bg-[#FF5A5F] border-[#FF5A5F] text-white'
                            : 'border-[#EBEBEB] bg-white'
                        }`}
                      >
                        {item.completed && <Check className="w-3.5 h-3.5" />}
                      </span>
                      <span
                        className={`text-sm ${
                          item.completed
                            ? 'line-through text-[#717171]'
                            : 'text-[#222222]'
                        }`}
                      >
                        {item.text}
                      </span>
                    </button>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingTaskId(item.id);
                          setEditingTaskText(item.text);
                        }}
                        aria-label={`Edit ${item.text}`}
                        className="w-8 h-8 rounded-lg flex items-center justify-center text-[#717171] hover:text-[#222222] hover:bg-[#F7F7F7]"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeChecklistItem(item.id)}
                        aria-label={`Remove ${item.text}`}
                        className="w-8 h-8 rounded-lg flex items-center justify-center text-[#717171] hover:text-[#E84B50] hover:bg-[#F7F7F7]"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </>
                )}
              </li>
            ))}
          </ul>
        </section>

        {/* Day-by-Day Itinerary & Trip Notes (Right 6 cols) */}
        <div className="lg:col-span-6 space-y-6">
          <section className="bg-white border border-[#EBEBEB] rounded-2xl p-6 space-y-5">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-semibold text-[#222222]">Day-by-day plan</h2>
                <p className="text-xs text-[#717171]">
                  Ideas and timings for your group—just planning notes, not live tickets
                </p>
              </div>
              <button
                type="button"
                onClick={openAddItin}
                className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-[#FF5A5F] hover:bg-[#E84B50] text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Plan an activity</span>
              </button>
            </div>

            {showItinForm && (
              <form
                onSubmit={handleSaveItineraryItem}
                className="bg-[#F7F7F7] border border-[#EBEBEB] rounded-xl p-4 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold text-[#222222]">
                    {editingItinId ? 'Update activity' : 'Add to the plan'}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setShowItinForm(false)}
                    className="text-[#717171] hover:text-[#222222]"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-[#717171] mb-1">Date</label>
                    <input
                      type="date"
                      required
                      value={itinDate}
                      onChange={(e) => setItinDate(e.target.value)}
                      className="w-full min-h-[38px] px-3 py-1.5 rounded-lg border border-[#EBEBEB] bg-white text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#717171] mb-1">Time</label>
                    <input
                      type="time"
                      required
                      value={itinTime}
                      onChange={(e) => setItinTime(e.target.value)}
                      className="w-full min-h-[38px] px-3 py-1.5 rounded-lg border border-[#EBEBEB] bg-white text-xs"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs text-[#717171] mb-1">What’s the plan?</label>
                  <input
                    type="text"
                    required
                    value={itinTitle}
                    onChange={(e) => setItinTitle(e.target.value)}
                    placeholder="e.g. Check-in, local market lunch, museum visit"
                    className="w-full min-h-[38px] px-3 py-1.5 rounded-lg border border-[#EBEBEB] bg-white text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs text-[#717171] mb-1">Helpful details</label>
                  <input
                    type="text"
                    value={itinNotes}
                    onChange={(e) => setItinNotes(e.target.value)}
                    placeholder="Optional transport notes or meeting spot"
                    className="w-full min-h-[38px] px-3 py-1.5 rounded-lg border border-[#EBEBEB] bg-white text-xs"
                  />
                </div>

                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowItinForm(false)}
                    className="min-h-[36px] px-3 py-1.5 rounded-lg border border-[#EBEBEB] bg-white text-xs font-medium"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="min-h-[36px] px-4 py-1.5 rounded-lg bg-[#222222] text-white text-xs font-semibold"
                  >
                    Save activity
                  </button>
                </div>
              </form>
            )}

            {sortedItinerary.length > 0 ? (
              <div className="space-y-3">
                {sortedItinerary.map((item) => (
                  <div
                    key={item.id}
                    className="p-3.5 rounded-xl border border-[#EBEBEB] bg-[#F7F7F7] flex items-start justify-between gap-3"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#717171] tabular-nums">
                        <span className="font-semibold text-[#222222]">
                          {new Date(item.date + 'T00:00:00').toLocaleDateString('en-GB', {
                            day: 'numeric',
                            month: 'short',
                          })}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {item.time}
                        </span>
                        {item.isIllustrative && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>Sample idea</span>
                          </>
                        )}
                      </div>
                      <p className="text-sm font-semibold text-[#222222]">{item.title}</p>
                      {item.notes && (
                        <p className="text-xs text-[#717171] leading-relaxed">{item.notes}</p>
                      )}
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEditItin(item)}
                        aria-label={`Edit ${item.title}`}
                        className="w-8 h-8 rounded-lg flex items-center justify-center text-[#717171] hover:text-[#222222] hover:bg-white"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteItineraryItem(item.id)}
                        aria-label={`Delete ${item.title}`}
                        className="w-8 h-8 rounded-lg flex items-center justify-center text-[#717171] hover:text-[#E84B50] hover:bg-white"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-[#717171]">
                No activities added yet. Sketch out shared meals, arrivals, or day trips together.
              </p>
            )}
          </section>

          {/* Trip Notes */}
          <section className="bg-white border border-[#EBEBEB] rounded-2xl p-6 space-y-3">
            <div className="flex items-center gap-2">
              <FileText className="w-4 h-4 text-[#222222]" />
              <label
                htmlFor="trip-shared-notes"
                className="text-base font-semibold text-[#222222]"
              >
                Shared trip notes
              </label>
            </div>
            <textarea
              id="trip-shared-notes"
              rows={4}
              value={trip.notes}
              onChange={(e) =>
                onUpdateTrip(trip.id, (t) => ({ ...t, notes: e.target.value }))
              }
              placeholder="Jot down flight arrivals, shared reminders, or questions to ask the host..."
              className="w-full p-3.5 rounded-xl border border-[#EBEBEB] bg-[#F7F7F7] focus:bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#FF5A5F]"
            />
          </section>
        </div>
      </div>
    </div>
  );
};
