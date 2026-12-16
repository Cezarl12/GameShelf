import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Alert,
  Badge,
  Button,
  Card,
  LoadingSpinner,
} from '../components/common';
import EditGameModal from '../components/library/EditGameModal';
import { getApiErrorMessage } from '../services/api';
import { gamesService } from '../services/gamesService';
import { libraryService } from '../services/libraryService';
import type {
  GameReviewItem,
  GameReviewsResponse,
  RawgGameDetails,
} from '../types/game';
import {
  GAME_STATUS_BADGE_VARIANT,
  GAME_STATUS_LABELS,
  type LibraryItem,
} from '../types/library';

const REVIEWS_LIMIT = 10;

function formatReviewDate(dateStr: string): string {
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('ro-RO', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

function getInitial(username: string): string {
  const trimmed = username.trim();
  return trimmed ? trimmed[0].toUpperCase() : '?';
}

function GameDetailsPage() {
  const { rawgId: rawgIdParam } = useParams<{ rawgId: string }>();
  const rawgId = Number(rawgIdParam);
  const isValidRawgId = Number.isInteger(rawgId) && rawgId > 0;

  const [details, setDetails] = useState<RawgGameDetails | null>(null);
  const [reviewsData, setReviewsData] = useState<GameReviewsResponse | null>(
    null
  );
  const [reviews, setReviews] = useState<GameReviewItem[]>([]);
  const [page, setPage] = useState(1);

  const [libraryItem, setLibraryItem] = useState<LibraryItem | null>(null);
  const [isAdding, setIsAdding] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);

  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [actionFeedback, setActionFeedback] = useState<{
    variant: 'success' | 'error' | 'info';
    message: string;
  } | null>(null);

  const loadPageData = useCallback(async () => {
    if (!isValidRawgId) {
      setError('Identificatorul jocului este invalid.');
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const [reviewsResponse, detailsResult, libraryResult] = await Promise.all(
        [
          gamesService.getGameReviews(rawgId, 1, REVIEWS_LIMIT),
          gamesService.getGameDetails(rawgId).catch(() => null),
          libraryService.getLibrary({ page: 1, limit: 50 }).catch(() => null),
        ]
      );

      setReviewsData(reviewsResponse);
      setReviews(reviewsResponse.items);
      setPage(reviewsResponse.page);
      setDetails(detailsResult);

      const foundInLibrary =
        libraryResult?.items.find((item) => item.game.rawg_id === rawgId) ??
        null;
      setLibraryItem(foundInLibrary);
    } catch (err) {
      setError(
        getApiErrorMessage(
          err,
          'Nu am putut încărca detaliile și recenziile jocului.'
        )
      );
    } finally {
      setIsLoading(false);
    }
  }, [rawgId, isValidRawgId]);

  useEffect(() => {
    void loadPageData();
  }, [loadPageData]);

  const handleLoadMore = async () => {
    if (!isValidRawgId || isLoadingMore || !reviewsData) return;

    const nextPage = page + 1;
    setIsLoadingMore(true);

    try {
      const more = await gamesService.getGameReviews(
        rawgId,
        nextPage,
        REVIEWS_LIMIT
      );
      setReviewsData(more);
      setReviews((prev) => {
        const seen = new Set(prev.map((r) => r.id));
        const uniqueNew = more.items.filter((r) => !seen.has(r.id));
        return [...prev, ...uniqueNew];
      });
      setPage(more.page);
    } catch (err) {
      setActionFeedback({
        variant: 'error',
        message: getApiErrorMessage(
          err,
          'Nu am putut încărca mai multe recenzii.'
        ),
      });
    } finally {
      setIsLoadingMore(false);
    }
  };

  const handleAddToLibrary = async () => {
    if (!isValidRawgId || isAdding) return;
    setIsAdding(true);
    setActionFeedback(null);

    try {
      const added = await libraryService.addGame(rawgId, 'WANT_TO_PLAY');
      setLibraryItem(added);
      setActionFeedback({
        variant: 'success',
        message: `„${added.game.title}” a fost adăugat în biblioteca ta.`,
      });
    } catch (err) {
      setActionFeedback({
        variant: 'error',
        message: getApiErrorMessage(
          err,
          'Nu am putut adăuga jocul în bibliotecă.'
        ),
      });
    } finally {
      setIsAdding(false);
    }
  };

  const handleGameSaved = (updated: LibraryItem) => {
    setLibraryItem(updated);
    setIsEditOpen(false);
    setActionFeedback({
      variant: 'success',
      message: 'Modificările au fost salvate cu succes.',
    });
    void loadPageData();
  };

  const handleGameDeleted = (_deletedId: string, title: string) => {
    setLibraryItem(null);
    setIsEditOpen(false);
    setActionFeedback({
      variant: 'info',
      message: `„${title}” a fost șters din bibliotecă.`,
    });
    void loadPageData();
  };

  const title =
    details?.title ??
    reviewsData?.game.title ??
    libraryItem?.game.title ??
    'Detalii joc';
  const coverUrl =
    details?.coverUrl ??
    reviewsData?.game.coverUrl ??
    libraryItem?.game.cover_url ??
    null;
  const releaseYear =
    details?.releaseYear ?? libraryItem?.game.release_year ?? null;
  const platformsText =
    details && details.platforms.length > 0
      ? details.platforms.join(', ')
      : libraryItem?.game.platform || null;
  const genresList =
    details && details.genres.length > 0
      ? details.genres
      : libraryItem?.game.genres
        ? libraryItem.game.genres
            .split(',')
            .map((g) => g.trim())
            .filter(Boolean)
        : [];

  const summary = reviewsData?.summary;
  const totalReviews = reviewsData?.total ?? 0;
  const hasMoreReviews = reviews.length < totalReviews;

  return (
    <section className="space-y-6">
      {/* Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Link to="/library">
            <Button variant="outline" size="sm">
              ← Biblioteca mea
            </Button>
          </Link>
          <Link to="/search">
            <Button variant="ghost" size="sm">
              Caută jocuri
            </Button>
          </Link>
        </div>
      </div>

      {actionFeedback && (
        <Alert variant={actionFeedback.variant}>
          <div className="flex items-center justify-between gap-3">
            <span>{actionFeedback.message}</span>
            <button
              type="button"
              onClick={() => setActionFeedback(null)}
              className="text-xs font-medium opacity-75 hover:opacity-100"
            >
              Închide
            </button>
          </div>
        </Alert>
      )}

      {isLoading ? (
        <Card padding="lg" className="flex justify-center py-12">
          <LoadingSpinner label="Se încarcă detaliile și recenziile jocului..." />
        </Card>
      ) : error ? (
        <Alert variant="error" title="Eroare la încărcare">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span>{error}</span>
            {isValidRawgId && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => void loadPageData()}
              >
                Reîncearcă
              </Button>
            )}
          </div>
        </Alert>
      ) : (
        <>
          {/* Game Header Card */}
          <Card padding="md">
            <div className="flex flex-col gap-5 sm:flex-row">
              {/* Cover */}
              <div className="aspect-video w-full shrink-0 overflow-hidden rounded-lg bg-slate-200 sm:aspect-[3/4] sm:w-44">
                {coverUrl ? (
                  <img
                    src={coverUrl}
                    alt={title}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-indigo-500 to-slate-800 p-4 text-center font-display text-base font-bold text-white">
                    {title}
                  </div>
                )}
              </div>

              {/* Info & Summary */}
              <div className="flex min-w-0 flex-1 flex-col justify-between gap-4">
                <div className="space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h1 className="font-display text-2xl font-bold text-text-primary sm:text-3xl">
                        {title}
                      </h1>
                      <p className="mt-1 text-sm text-text-secondary">
                        {releaseYear
                          ? `Lansare: ${releaseYear}`
                          : 'An necunoscut'}
                        {platformsText ? ` • ${platformsText}` : ''}
                      </p>
                    </div>

                    {/* Rating Summary Pill */}
                    <div className="flex items-center gap-3 rounded-xl border border-border bg-background px-3.5 py-2">
                      <span
                        className="text-xl text-amber-500"
                        aria-hidden="true"
                      >
                        ★
                      </span>
                      <div>
                        <p className="font-display text-lg font-bold leading-tight text-text-primary">
                          {summary?.averageRating !== null &&
                          summary?.averageRating !== undefined
                            ? `${summary.averageRating.toFixed(1)} / 10`
                            : '—'}
                        </p>
                        <p className="text-xs text-text-secondary">
                          {summary?.ratingsCount ?? 0}{' '}
                          {(summary?.ratingsCount ?? 0) === 1 ? 'notă' : 'note'}
                        </p>
                      </div>
                    </div>
                  </div>

                  {genresList.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {genresList.map((genre) => (
                        <Badge key={genre} variant="default">
                          {genre}
                        </Badge>
                      ))}
                      {details?.metacritic !== null &&
                        details?.metacritic !== undefined && (
                          <Badge variant="success">
                            Metacritic: {details.metacritic}
                          </Badge>
                        )}
                    </div>
                  )}

                  {details?.description && (
                    <p className="line-clamp-4 text-sm leading-relaxed text-text-secondary">
                      {details.description}
                    </p>
                  )}
                </div>

                {/* Action Button: Edit or Add */}
                <div className="flex flex-wrap items-center gap-3 border-t border-border pt-4">
                  {libraryItem ? (
                    <>
                      <Button
                        variant="primary"
                        onClick={() => setIsEditOpen(true)}
                      >
                        Editează
                      </Button>
                      <Badge
                        variant={GAME_STATUS_BADGE_VARIANT[libraryItem.status]}
                      >
                        În bibliotecă · {GAME_STATUS_LABELS[libraryItem.status]}
                      </Badge>
                    </>
                  ) : (
                    <Button
                      variant="primary"
                      isLoading={isAdding}
                      onClick={() => void handleAddToLibrary()}
                    >
                      Adaugă în bibliotecă
                    </Button>
                  )}
                </div>
              </div>
            </div>
          </Card>

          {/* Reviews Section */}
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-xl font-bold text-text-primary">
                Recenzii ale comunității
              </h2>
              <span className="text-xs font-medium text-text-secondary">
                {summary?.reviewsCount ?? 0}{' '}
                {(summary?.reviewsCount ?? 0) === 1 ? 'recenzie' : 'recenzii'} ·{' '}
                {totalReviews} {totalReviews === 1 ? 'intrare' : 'intrări'}
              </span>
            </div>

            {reviews.length === 0 ? (
              <Card padding="lg" className="text-center">
                <p className="text-sm text-text-secondary">
                  Încă nu există recenzii pentru acest joc.
                </p>
              </Card>
            ) : (
              <div className="space-y-3">
                {reviews.map((review) => (
                  <Card
                    key={review.id}
                    padding="md"
                    className={
                      review.isMine
                        ? 'border-primary/40 bg-indigo-50/30'
                        : undefined
                    }
                  >
                    <div className="flex items-start gap-3">
                      {/* Avatar / Initial */}
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-indigo-100 font-display text-sm font-bold text-primary">
                        {review.avatarUrl ? (
                          <img
                            src={review.avatarUrl}
                            alt={review.username}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <span>{getInitial(review.username)}</span>
                        )}
                      </div>

                      {/* Review body */}
                      <div className="min-w-0 flex-1 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-semibold text-text-primary">
                              {review.username}
                            </span>
                            {review.isMine && (
                              <Badge variant="primary">Recenzia ta</Badge>
                            )}
                            <Badge
                              variant={GAME_STATUS_BADGE_VARIANT[review.status]}
                            >
                              {GAME_STATUS_LABELS[review.status]}
                            </Badge>
                          </div>

                          <div className="flex items-center gap-2 text-xs text-text-secondary">
                            {review.rating !== null && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 font-semibold text-amber-800">
                                ★ {review.rating}/10
                              </span>
                            )}
                            <time dateTime={review.updatedAt}>
                              {formatReviewDate(review.updatedAt)}
                            </time>
                          </div>
                        </div>

                        {review.review && (
                          <p className="whitespace-pre-line text-sm leading-relaxed text-text-secondary">
                            {review.review}
                          </p>
                        )}
                      </div>
                    </div>
                  </Card>
                ))}

                {hasMoreReviews && (
                  <div className="flex justify-center pt-2">
                    <Button
                      variant="outline"
                      isLoading={isLoadingMore}
                      onClick={() => void handleLoadMore()}
                    >
                      Încarcă mai multe
                    </Button>
                  </div>
                )}
              </div>
            )}
          </div>
        </>
      )}

      <EditGameModal
        item={libraryItem}
        isOpen={isEditOpen}
        onClose={() => setIsEditOpen(false)}
        onSaved={handleGameSaved}
        onDeleted={handleGameDeleted}
      />
    </section>
  );
}

export default GameDetailsPage;
