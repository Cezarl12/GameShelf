import { useEffect, useState, type FormEvent } from 'react';
import { Alert, Badge, Button, Modal } from '../common';
import { getApiErrorMessage } from '../../services/api';
import { libraryService } from '../../services/libraryService';
import {
  computeWinRate,
  GAME_STATUS_BADGE_VARIANT,
  GAME_STATUS_LABELS,
  getItemHoursPlayed,
  getItemMatchesPlayed,
  type GameStatus,
  type LibraryItem,
} from '../../types/library';

interface EditGameModalProps {
  item: LibraryItem | null;
  isOpen: boolean;
  onClose: () => void;
  onSaved: (updated: LibraryItem) => void;
  onDeleted: (deletedId: string, title: string) => void;
}

const STATUS_OPTIONS: GameStatus[] = ['WANT_TO_PLAY', 'PLAYING', 'COMPLETED'];
const RATING_VALUES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const MAX_REVIEW_LENGTH = 1000;
const MAX_HOURS_PLAYED = 99999.9;

function parseOptionalNumber(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const num = Number(trimmed);
  return Number.isFinite(num) ? num : Number.NaN;
}

function toInputValue(value: number | null | undefined): string {
  return value !== null && value !== undefined ? String(value) : '';
}

function EditGameModal({
  item,
  isOpen,
  onClose,
  onSaved,
  onDeleted,
}: EditGameModalProps) {
  const [status, setStatus] = useState<GameStatus>('WANT_TO_PLAY');
  const [rating, setRating] = useState<number | null>(null);
  const [review, setReview] = useState('');

  const [hoursInput, setHoursInput] = useState('');
  const [matchesInput, setMatchesInput] = useState('');
  const [winsInput, setWinsInput] = useState('');
  const [lossesInput, setLossesInput] = useState('');

  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (item && isOpen) {
      setStatus(item.status);
      setRating(item.rating);
      setReview(item.review ?? '');
      setHoursInput(toInputValue(getItemHoursPlayed(item)));
      setMatchesInput(toInputValue(getItemMatchesPlayed(item)));
      setWinsInput(toInputValue(item.wins));
      setLossesInput(toInputValue(item.losses));
      setConfirmingDelete(false);
      setError(null);
    }
  }, [item, isOpen]);

  if (!item) return null;

  const isBusy = isSaving || isDeleting;
  const trimmedReview = review.trim();
  const normalizedReview = trimmedReview.length > 0 ? trimmedReview : null;
  const isReviewTooLong = review.length > MAX_REVIEW_LENGTH;

  const parsedHours = parseOptionalNumber(hoursInput);
  const parsedMatches = parseOptionalNumber(matchesInput);
  const parsedWins = parseOptionalNumber(winsInput);
  const parsedLosses = parseOptionalNumber(lossesInput);

  let statsValidationError: string | null = null;
  if (
    Number.isNaN(parsedHours) ||
    Number.isNaN(parsedMatches) ||
    Number.isNaN(parsedWins) ||
    Number.isNaN(parsedLosses)
  ) {
    statsValidationError = 'Introdu valori numerice valide.';
  } else if (
    (parsedHours !== null && parsedHours < 0) ||
    (parsedMatches !== null && parsedMatches < 0) ||
    (parsedWins !== null && parsedWins < 0) ||
    (parsedLosses !== null && parsedLosses < 0)
  ) {
    statsValidationError = 'Valorile statistice nu pot fi negative.';
  } else if (parsedHours !== null && parsedHours > MAX_HOURS_PLAYED) {
    statsValidationError = `Orele jucate nu pot depăși ${MAX_HOURS_PLAYED}.`;
  } else if (
    (parsedMatches !== null && !Number.isInteger(parsedMatches)) ||
    (parsedWins !== null && !Number.isInteger(parsedWins)) ||
    (parsedLosses !== null && !Number.isInteger(parsedLosses))
  ) {
    statsValidationError =
      'Partidele, victoriile și înfrângerile trebuie să fie numere întregi.';
  } else if (
    parsedMatches !== null &&
    (parsedWins ?? 0) + (parsedLosses ?? 0) > parsedMatches
  ) {
    statsValidationError =
      'Victoriile și înfrângerile nu pot depăși numărul de partide';
  }

  const liveWinRate =
    !statsValidationError && parsedWins !== null && parsedLosses !== null
      ? computeWinRate(parsedWins, parsedLosses)
      : null;

  const initialHours = getItemHoursPlayed(item);
  const initialMatches = getItemMatchesPlayed(item);
  const initialWins = item.wins ?? null;
  const initialLosses = item.losses ?? null;

  const hasChanges =
    status !== item.status ||
    rating !== item.rating ||
    normalizedReview !== (item.review ?? null) ||
    parsedHours !== initialHours ||
    parsedMatches !== initialMatches ||
    parsedWins !== initialWins ||
    parsedLosses !== initialLosses;

  const handleSafeClose = () => {
    if (isBusy) return;
    onClose();
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isBusy || isReviewTooLong || statsValidationError) return;

    if (!hasChanges) {
      onClose();
      return;
    }

    setIsSaving(true);
    setError(null);

    try {
      const updated = await libraryService.updateGame(item.id, {
        status,
        rating,
        review: normalizedReview,
        hoursPlayed: parsedHours,
        matchesPlayed: parsedMatches,
        wins: parsedWins,
        losses: parsedLosses,
      });
      onSaved(updated);
    } catch (err) {
      setError(
        getApiErrorMessage(err, 'Nu am putut salva modificările jocului.')
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (isBusy) return;

    setIsDeleting(true);
    setError(null);

    try {
      await libraryService.deleteGame(item.id);
      onDeleted(item.id, item.game.title);
    } catch (err) {
      setError(
        getApiErrorMessage(err, 'Nu am putut șterge jocul din bibliotecă.')
      );
      setConfirmingDelete(false);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleSafeClose}
      title="Editează jocul"
      footer={
        confirmingDelete ? (
          <div className="flex w-full flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <span className="text-xs font-medium text-red-700">
              Confirmă ștergerea definitivă
            </span>
            <div className="flex items-center justify-end gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={isDeleting}
                onClick={() => setConfirmingDelete(false)}
              >
                Nu, păstrează
              </Button>
              <Button
                variant="danger"
                size="sm"
                isLoading={isDeleting}
                onClick={() => void handleConfirmDelete()}
              >
                Da, șterge
              </Button>
            </div>
          </div>
        ) : (
          <div className="flex w-full flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <Button
              variant="ghost"
              size="sm"
              disabled={isBusy}
              onClick={() => {
                setError(null);
                setConfirmingDelete(true);
              }}
              className="text-red-600 hover:bg-red-50 hover:text-red-700"
            >
              Șterge din bibliotecă
            </Button>

            <div className="flex items-center justify-end gap-2">
              <Button
                variant="outline"
                disabled={isBusy}
                onClick={handleSafeClose}
              >
                Anulează
              </Button>
              <Button
                type="submit"
                form="edit-game-form"
                variant="primary"
                isLoading={isSaving}
                disabled={
                  isBusy ||
                  isReviewTooLong ||
                  Boolean(statsValidationError) ||
                  !hasChanges
                }
              >
                Salvează
              </Button>
            </div>
          </div>
        )
      }
    >
      <div className="max-h-[70vh] space-y-5 overflow-y-auto pr-1">
        {/* Game Summary Header */}
        <div className="flex items-center gap-3.5 rounded-lg border border-border bg-background p-3">
          <div className="h-16 w-12 shrink-0 overflow-hidden rounded-md bg-slate-200">
            {item.game.cover_url ? (
              <img
                src={item.game.cover_url}
                alt={item.game.title}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-indigo-500 to-slate-800 p-1 text-center text-[10px] font-semibold text-white">
                {item.game.title.slice(0, 12)}
              </div>
            )}
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="truncate font-display text-base font-bold text-text-primary">
                {item.game.title}
              </h3>
              <Badge variant={GAME_STATUS_BADGE_VARIANT[item.status]}>
                {GAME_STATUS_LABELS[item.status]}
              </Badge>
            </div>
            <p className="mt-0.5 truncate text-xs text-text-secondary">
              {item.game.genres || 'Fără gen specificat'}
              {item.game.release_year ? ` • ${item.game.release_year}` : ''}
            </p>
            {item.game.platform && (
              <p className="mt-0.5 truncate text-xs text-text-secondary">
                Platforme: {item.game.platform}
              </p>
            )}
          </div>
        </div>

        {/* Error Alert */}
        {error && <Alert variant="error">{error}</Alert>}

        {/* Inline Delete Confirmation */}
        {confirmingDelete ? (
          <Alert variant="error" title={`Ștergi „${item.game.title}”?`}>
            <p>
              Jocul, nota și recenzia ta vor fi eliminate din biblioteca ta
              personală. Această acțiune nu poate fi anulată.
            </p>
          </Alert>
        ) : (
          <form
            id="edit-game-form"
            onSubmit={handleSubmit}
            className="space-y-5"
          >
            {/* Status Selector */}
            <div>
              <label className="mb-2 block text-sm font-medium text-text-primary">
                Status
              </label>
              <div
                role="radiogroup"
                aria-label="Status joc"
                className="grid grid-cols-3 gap-2"
              >
                {STATUS_OPTIONS.map((option) => {
                  const isSelected = status === option;
                  return (
                    <button
                      key={option}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      disabled={isBusy}
                      onClick={() => setStatus(option)}
                      className={`rounded-lg border px-3 py-2 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:text-sm ${
                        isSelected
                          ? 'border-primary bg-indigo-50 text-primary'
                          : 'border-border bg-surface text-text-secondary hover:bg-slate-50 hover:text-text-primary'
                      }`}
                    >
                      {GAME_STATUS_LABELS[option]}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Rating Selector (1-10 or none) */}
            <div>
              <div className="mb-2 flex items-center justify-between">
                <label className="text-sm font-medium text-text-primary">
                  Notă (1 – 10)
                </label>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-text-secondary">
                    {rating !== null ? `★ ${rating}/10` : 'Fără notă'}
                  </span>
                  {rating !== null && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => setRating(null)}
                      className="text-xs font-medium text-primary hover:underline disabled:opacity-50"
                    >
                      Șterge nota
                    </button>
                  )}
                </div>
              </div>

              <div
                role="radiogroup"
                aria-label="Notă joc de la 1 la 10"
                className="grid grid-cols-5 gap-1.5 sm:grid-cols-10"
              >
                {RATING_VALUES.map((value) => {
                  const isSelected = rating === value;
                  const isHighlighted = rating !== null && value <= rating;
                  return (
                    <button
                      key={value}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      aria-label={`Nota ${value}`}
                      disabled={isBusy}
                      onClick={() =>
                        setRating((prev) => (prev === value ? null : value))
                      }
                      className={`flex h-9 items-center justify-center rounded-lg border text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                        isSelected
                          ? 'border-amber-500 bg-amber-500 text-white shadow-xs'
                          : isHighlighted
                            ? 'border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100'
                            : 'border-border bg-surface text-text-secondary hover:border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      {value}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Review / Notes */}
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label
                  htmlFor="edit-game-review"
                  className="text-sm font-medium text-text-primary"
                >
                  Recenzie / Notițe personale
                </label>
                <span
                  className={`text-xs ${
                    isReviewTooLong
                      ? 'font-semibold text-danger'
                      : 'text-text-secondary'
                  }`}
                >
                  {review.length} / {MAX_REVIEW_LENGTH}
                </span>
              </div>

              <textarea
                id="edit-game-review"
                rows={3}
                value={review}
                onChange={(e) => setReview(e.target.value)}
                disabled={isBusy}
                placeholder="Scrie impresiile tale despre joc, progresul sau notițe..."
                className={`w-full resize-y rounded-lg border bg-surface px-3.5 py-2.5 text-sm text-text-primary placeholder:text-slate-400 focus:outline-none focus:ring-2 disabled:opacity-50 ${
                  isReviewTooLong
                    ? 'border-danger focus:border-danger focus:ring-danger/20'
                    : 'border-border focus:border-primary focus:ring-primary/20'
                }`}
              />
              <p className="mt-1 text-xs text-text-secondary">
                Nota și recenzia ta vor fi vizibile celorlalți utilizatori.
              </p>
              {isReviewTooLong && (
                <p className="mt-1 text-xs text-danger">
                  Recenzia poate avea maximum {MAX_REVIEW_LENGTH} de caractere.
                </p>
              )}
            </div>

            {/* Game Stats Section (FE-2) */}
            <fieldset className="space-y-3 rounded-lg border border-border bg-background/60 p-3.5">
              <legend className="px-1 text-sm font-semibold text-text-primary">
                Statistici de joc
              </legend>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="edit-game-hours"
                    className="mb-1 block text-xs font-medium text-text-primary"
                  >
                    Ore jucate
                  </label>
                  <input
                    id="edit-game-hours"
                    type="number"
                    step="0.5"
                    min="0"
                    max={MAX_HOURS_PLAYED}
                    value={hoursInput}
                    onChange={(e) => setHoursInput(e.target.value)}
                    disabled={isBusy}
                    placeholder="ex: 42.5"
                    className="w-full rounded-lg border border-border bg-surface px-3 py-1.5 text-sm text-text-primary placeholder:text-slate-400 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:opacity-50"
                  />
                </div>

                <div>
                  <label
                    htmlFor="edit-game-matches"
                    className="mb-1 block text-xs font-medium text-text-primary"
                  >
                    Partide jucate
                  </label>
                  <input
                    id="edit-game-matches"
                    type="number"
                    step="1"
                    min="0"
                    value={matchesInput}
                    onChange={(e) => setMatchesInput(e.target.value)}
                    disabled={isBusy}
                    placeholder="ex: 50"
                    className="w-full rounded-lg border border-border bg-surface px-3 py-1.5 text-sm text-text-primary placeholder:text-slate-400 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:opacity-50"
                  />
                </div>

                <div>
                  <label
                    htmlFor="edit-game-wins"
                    className="mb-1 block text-xs font-medium text-text-primary"
                  >
                    Victorii
                  </label>
                  <input
                    id="edit-game-wins"
                    type="number"
                    step="1"
                    min="0"
                    value={winsInput}
                    onChange={(e) => setWinsInput(e.target.value)}
                    disabled={isBusy}
                    placeholder="ex: 29"
                    className="w-full rounded-lg border border-border bg-surface px-3 py-1.5 text-sm text-text-primary placeholder:text-slate-400 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:opacity-50"
                  />
                </div>

                <div>
                  <label
                    htmlFor="edit-game-losses"
                    className="mb-1 block text-xs font-medium text-text-primary"
                  >
                    Înfrângeri
                  </label>
                  <input
                    id="edit-game-losses"
                    type="number"
                    step="1"
                    min="0"
                    value={lossesInput}
                    onChange={(e) => setLossesInput(e.target.value)}
                    disabled={isBusy}
                    placeholder="ex: 21"
                    className="w-full rounded-lg border border-border bg-surface px-3 py-1.5 text-sm text-text-primary placeholder:text-slate-400 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:opacity-50"
                  />
                </div>
              </div>

              {statsValidationError ? (
                <p role="alert" className="text-xs font-medium text-danger">
                  {statsValidationError}
                </p>
              ) : (
                <p className="text-xs text-text-secondary">
                  Procent de victorii:{' '}
                  <span className="font-semibold text-text-primary">
                    {liveWinRate !== null ? `${liveWinRate}%` : '—'}
                  </span>
                </p>
              )}
            </fieldset>
          </form>
        )}
      </div>
    </Modal>
  );
}

export default EditGameModal;
