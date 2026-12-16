import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Alert,
  Badge,
  Button,
  Card,
  Input,
  LoadingSpinner,
  Modal,
} from '../components/common';
import { useAuth } from '../context/AuthContext';
import { getApiErrorMessage } from '../services/api';
import { profileService } from '../services/profileService';
import type { User } from '../types/auth';
import {
  GAME_STATUS_LABELS,
  type GameStatus,
  type ProfileStats,
} from '../types/library';

function formatMemberSince(dateStr: string): string {
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('ro-RO', {
    month: 'long',
    year: 'numeric',
  }).format(date);
}

function getInitials(username: string): string {
  const parts = username.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

const STATUS_DISTRIBUTION_CONFIG: {
  status: GameStatus;
  barClass: string;
  badgeVariant: 'success' | 'primary' | 'info';
}[] = [
  {
    status: 'COMPLETED',
    barClass: 'bg-accent',
    badgeVariant: 'success',
  },
  {
    status: 'PLAYING',
    barClass: 'bg-primary',
    badgeVariant: 'primary',
  },
  {
    status: 'WANT_TO_PLAY',
    barClass: 'bg-sky-500',
    badgeVariant: 'info',
  },
];

function ProfilePage() {
  const { user: authUser, logout, updateUser } = useAuth();
  const navigate = useNavigate();

  const [profile, setProfile] = useState<User | null>(authUser);
  const [stats, setStats] = useState<ProfileStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [avatarError, setAvatarError] = useState(false);

  // Edit profile modal state
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editUsername, setEditUsername] = useState('');
  const [editAvatarUrl, setEditAvatarUrl] = useState('');
  const [editError, setEditError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Delete account modal state
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const loadProfileData = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const [profileData, statsData] = await Promise.all([
        profileService.getProfile(),
        profileService.getStats(),
      ]);
      setProfile(profileData);
      setStats(statsData);
      setAvatarError(false);
      updateUser(profileData);
    } catch (err) {
      setError(
        getApiErrorMessage(
          err,
          'Nu am putut încărca datele profilului și statisticile.'
        )
      );
    } finally {
      setIsLoading(false);
    }
  }, [updateUser]);

  useEffect(() => {
    void loadProfileData();
  }, [loadProfileData]);

  const openEditModal = () => {
    if (!profile) return;
    setEditUsername(profile.username);
    setEditAvatarUrl(profile.avatar_url ?? '');
    setEditError(null);
    setIsEditOpen(true);
  };

  const handleSaveProfile = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!profile || isSaving) return;

    const trimmedUsername = editUsername.trim();
    const trimmedAvatar = editAvatarUrl.trim();

    if (trimmedUsername.length < 2 || trimmedUsername.length > 50) {
      setEditError('Numele afișat trebuie să aibă între 2 și 50 de caractere.');
      return;
    }

    if (trimmedAvatar) {
      try {
        new URL(trimmedAvatar);
      } catch {
        setEditError('URL-ul avatarului nu este valid.');
        return;
      }
    }

    setIsSaving(true);
    setEditError(null);

    try {
      const updated = await profileService.updateProfile({
        username: trimmedUsername,
        avatarUrl: trimmedAvatar || null,
      });
      setProfile(updated);
      setAvatarError(false);
      updateUser(updated);
      setIsEditOpen(false);
      setFeedback('Profilul a fost actualizat cu succes.');
    } catch (err) {
      setEditError(
        getApiErrorMessage(err, 'Nu am putut actualiza datele profilului.')
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (isDeleting) return;
    setIsDeleting(true);
    setDeleteError(null);

    try {
      await profileService.deleteAccount();
      logout();
      navigate('/login', { replace: true });
    } catch (err) {
      setDeleteError(
        getApiErrorMessage(err, 'Nu am putut șterge contul. Încearcă din nou.')
      );
      setIsDeleting(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  const totalGames = stats?.totalGames ?? 0;
  const completedCount = stats?.byStatus.COMPLETED ?? 0;
  const playingCount = stats?.byStatus.PLAYING ?? 0;
  const wantToPlayCount = stats?.byStatus.WANT_TO_PLAY ?? 0;
  const completionRate =
    totalGames > 0 ? Math.round((completedCount / totalGames) * 100) : 0;

  const playStats = stats?.playStats;
  const hasPlayStats = Boolean(
    playStats &&
    (playStats.totalHours > 0 ||
      playStats.totalMatches > 0 ||
      playStats.totalWins > 0 ||
      playStats.totalLosses > 0 ||
      playStats.topByHours.length > 0 ||
      playStats.topByWinRate.length > 0)
  );
  const maxTopHours =
    playStats && playStats.topByHours.length > 0
      ? Math.max(...playStats.topByHours.map((g) => g.hours), 1)
      : 1;

  return (
    <section className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-3xl font-bold text-text-primary">
            Profil și statistici
          </h1>
          <p className="mt-1 text-sm text-text-secondary">
            Gestionează contul tău și urmărește evoluția colecției tale de
            jocuri.
          </p>
        </div>

        <Link to="/library">
          <Button variant="outline">← Biblioteca mea</Button>
        </Link>
      </div>

      {feedback && (
        <Alert variant="success">
          <div className="flex items-center justify-between gap-3">
            <span>{feedback}</span>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              className="text-xs font-medium opacity-75 hover:opacity-100"
            >
              Închide
            </button>
          </div>
        </Alert>
      )}

      {error && (
        <Alert variant="error" title="Eroare la încărcare">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span>{error}</span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => void loadProfileData()}
            >
              Reîncearcă
            </Button>
          </div>
        </Alert>
      )}

      {isLoading ? (
        <Card padding="lg" className="flex justify-center py-12">
          <LoadingSpinner label="Se încarcă profilul și statisticile..." />
        </Card>
      ) : (
        profile && (
          <>
            {/* User Info Card */}
            <Card padding="md">
              <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
                <div className="flex items-center gap-4">
                  <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full bg-indigo-100 font-display text-xl font-bold text-primary">
                    {profile.avatar_url && !avatarError ? (
                      <img
                        src={profile.avatar_url}
                        alt={profile.username}
                        onError={() => setAvatarError(true)}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <span>{getInitials(profile.username)}</span>
                    )}
                  </div>

                  <div className="min-w-0">
                    <h2 className="truncate font-display text-xl font-bold text-text-primary">
                      {profile.username}
                    </h2>
                    <p className="truncate text-sm text-text-secondary">
                      {profile.email}
                    </p>
                    <p className="mt-1 text-xs text-text-secondary">
                      Membru din:{' '}
                      <span className="font-medium capitalize text-text-primary">
                        {formatMemberSince(profile.created_at)}
                      </span>
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <Button variant="outline" size="sm" onClick={openEditModal}>
                    Editează profilul
                  </Button>
                  <Button variant="ghost" size="sm" onClick={handleLogout}>
                    Deconectare
                  </Button>
                </div>
              </div>
            </Card>

            {/* 4 Key Stats Cards */}
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              <Card padding="sm">
                <p className="text-xs font-semibold uppercase tracking-wide text-text-secondary">
                  Total jocuri
                </p>
                <p className="mt-2 font-display text-3xl font-bold text-text-primary">
                  {totalGames}
                </p>
              </Card>

              <Card padding="sm">
                <p className="text-xs font-semibold uppercase tracking-wide text-text-secondary">
                  În desfășurare
                </p>
                <p className="mt-2 font-display text-3xl font-bold text-primary">
                  {playingCount}
                </p>
              </Card>

              <Card padding="sm">
                <p className="text-xs font-semibold uppercase tracking-wide text-text-secondary">
                  Finalizate
                </p>
                <div className="mt-2 flex items-baseline gap-2">
                  <span className="font-display text-3xl font-bold text-accent">
                    {completedCount}
                  </span>
                  <span className="text-xs font-semibold text-emerald-700">
                    {completionRate}%
                  </span>
                </div>
              </Card>

              <Card padding="sm">
                <p className="text-xs font-semibold uppercase tracking-wide text-text-secondary">
                  Notă medie
                </p>
                <p className="mt-2 font-display text-3xl font-bold text-text-primary">
                  {stats?.averageRating !== null &&
                  stats?.averageRating !== undefined
                    ? `${stats.averageRating.toFixed(1)} / 10`
                    : '—'}
                </p>
              </Card>
            </div>

            {/* Status Distribution Card */}
            <Card padding="md" className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-lg font-semibold text-text-primary">
                    Distribuție pe status
                  </h2>
                  <p className="text-xs text-text-secondary">
                    Proporția jocurilor din biblioteca ta în funcție de progres.
                  </p>
                </div>
                <Badge variant="default">
                  {wantToPlayCount} de jucat · {playingCount} în desfășurare ·{' '}
                  {completedCount} finalizate
                </Badge>
              </div>

              {totalGames === 0 ? (
                <div className="rounded-lg border border-dashed border-border bg-background p-6 text-center">
                  <p className="text-sm text-text-secondary">
                    Nu ai încă jocuri în bibliotecă pentru a genera statistici.
                  </p>
                  <div className="mt-4">
                    <Link to="/search">
                      <Button variant="primary" size="sm">
                        Caută și adaugă jocuri
                      </Button>
                    </Link>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  {STATUS_DISTRIBUTION_CONFIG.map(
                    ({ status, barClass, badgeVariant }) => {
                      const count = stats?.byStatus[status] ?? 0;
                      const percent =
                        totalGames > 0
                          ? Math.round((count / totalGames) * 100)
                          : 0;

                      return (
                        <div key={status} className="space-y-1.5">
                          <div className="flex items-center justify-between text-sm">
                            <div className="flex items-center gap-2">
                              <Badge variant={badgeVariant}>
                                {GAME_STATUS_LABELS[status]}
                              </Badge>
                            </div>
                            <span className="text-xs font-semibold text-text-primary">
                              {count} {count === 1 ? 'joc' : 'jocuri'} (
                              {percent}%)
                            </span>
                          </div>

                          <div
                            className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100"
                            role="progressbar"
                            aria-label={GAME_STATUS_LABELS[status]}
                            aria-valuenow={percent}
                            aria-valuemin={0}
                            aria-valuemax={100}
                          >
                            <div
                              className={`h-full rounded-full transition-all duration-300 ${barClass}`}
                              style={{ width: `${percent}%` }}
                            />
                          </div>
                        </div>
                      );
                    }
                  )}
                </div>
              )}
            </Card>

            {/* Play Stats Section (FE-3) */}
            <section aria-labelledby="play-stats-heading" className="space-y-4">
              <div>
                <h2
                  id="play-stats-heading"
                  className="font-display text-xl font-bold text-text-primary"
                >
                  Statistici de joc
                </h2>
                <p className="mt-0.5 text-xs text-text-secondary">
                  Rezumatul orelor jucate, al partidelor și al procentelor tale
                  de victorii.
                </p>
              </div>

              {!hasPlayStats || !playStats ? (
                <Card padding="md" className="text-center">
                  <p className="text-sm text-text-secondary">
                    Adaugă ore sau partide la jocurile tale ca să vezi
                    statistici.
                  </p>
                  <div className="mt-4">
                    <Link to="/library">
                      <Button variant="outline" size="sm">
                        Mergi la Biblioteca mea
                      </Button>
                    </Link>
                  </div>
                </Card>
              ) : (
                <div className="space-y-4">
                  {/* 4 Play Stats Cards */}
                  <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                    <Card padding="sm">
                      <p className="text-xs font-semibold uppercase tracking-wide text-text-secondary">
                        Ore totale
                      </p>
                      <p className="mt-2 font-display text-2xl font-bold text-text-primary sm:text-3xl">
                        {playStats.totalHours} h
                      </p>
                    </Card>

                    <Card padding="sm">
                      <p className="text-xs font-semibold uppercase tracking-wide text-text-secondary">
                        Partide jucate
                      </p>
                      <p className="mt-2 font-display text-2xl font-bold text-primary sm:text-3xl">
                        {playStats.totalMatches}
                      </p>
                    </Card>

                    <Card padding="sm">
                      <p className="text-xs font-semibold uppercase tracking-wide text-text-secondary">
                        Victorii / Înfrângeri
                      </p>
                      <p className="mt-2 font-display text-2xl font-bold text-text-primary sm:text-3xl">
                        <span className="text-accent">
                          {playStats.totalWins}
                        </span>
                        <span className="mx-1 text-text-secondary">/</span>
                        <span className="text-danger">
                          {playStats.totalLosses}
                        </span>
                      </p>
                    </Card>

                    <Card padding="sm">
                      <p className="text-xs font-semibold uppercase tracking-wide text-text-secondary">
                        Procent de victorii
                      </p>
                      <p className="mt-2 font-display text-2xl font-bold text-amber-600 sm:text-3xl">
                        {playStats.winRate !== null
                          ? `${playStats.winRate}%`
                          : '—'}
                      </p>
                    </Card>
                  </div>

                  {/* Top 5 by Hours + Top by Win Rate */}
                  <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                    {/* Top 5 games by hours (CSS/Tailwind horizontal bar chart) */}
                    <Card padding="md" className="space-y-4">
                      <h3 className="font-display text-base font-semibold text-text-primary">
                        Top 5 jocuri după ore
                      </h3>

                      {playStats.topByHours.length === 0 ? (
                        <p className="text-sm text-text-secondary">
                          Nu ai încă jocuri cu ore înregistrate.
                        </p>
                      ) : (
                        <div className="space-y-3">
                          {playStats.topByHours.slice(0, 5).map((game) => {
                            const widthPercent = Math.max(
                              4,
                              Math.round((game.hours / maxTopHours) * 100)
                            );
                            return (
                              <div key={game.rawgId} className="space-y-1">
                                <div className="flex items-center justify-between gap-2 text-sm">
                                  <Link
                                    to={`/games/${game.rawgId}`}
                                    className="truncate font-medium text-text-primary hover:text-primary hover:underline"
                                  >
                                    {game.title}
                                  </Link>
                                  <span className="shrink-0 text-xs font-semibold text-text-primary">
                                    {game.hours} h
                                  </span>
                                </div>
                                <div className="flex items-center gap-2">
                                  <div
                                    className="h-2.5 flex-1 overflow-hidden rounded-full bg-slate-100"
                                    role="progressbar"
                                    aria-label={`${game.title}: ${game.hours} ore`}
                                    aria-valuenow={game.hours}
                                    aria-valuemin={0}
                                    aria-valuemax={maxTopHours}
                                  >
                                    <div
                                      className="h-full rounded-full bg-primary transition-all duration-300"
                                      style={{ width: `${widthPercent}%` }}
                                    />
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </Card>

                    {/* Top by Win Rate */}
                    <Card padding="md" className="space-y-4">
                      <h3 className="font-display text-base font-semibold text-text-primary">
                        Cele mai bune procente de victorii
                      </h3>

                      {playStats.topByWinRate.length === 0 ? (
                        <p className="text-sm text-text-secondary">
                          Sunt necesare minimum 5 partide decise pentru a apărea
                          în clasament.
                        </p>
                      ) : (
                        <ul className="divide-y divide-border">
                          {playStats.topByWinRate.slice(0, 5).map((game) => (
                            <li
                              key={game.rawgId}
                              className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                            >
                              <div className="min-w-0">
                                <Link
                                  to={`/games/${game.rawgId}`}
                                  className="block truncate text-sm font-medium text-text-primary hover:text-primary hover:underline"
                                >
                                  {game.title}
                                </Link>
                                <p className="text-xs text-text-secondary">
                                  {game.matches}{' '}
                                  {game.matches === 1 ? 'partidă' : 'partide'}
                                </p>
                              </div>
                              <Badge variant="warning">
                                🏆 {game.winRate}%
                              </Badge>
                            </li>
                          ))}
                        </ul>
                      )}
                    </Card>
                  </div>
                </div>
              )}
            </section>

            {/* Danger Zone */}
            <Card padding="md" className="border-red-200 bg-red-50/40">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                  <h2 className="font-display text-base font-semibold text-red-900">
                    Ștergere cont
                  </h2>
                  <p className="mt-0.5 text-xs text-red-800/80">
                    Ștergerea contului elimină definitiv profilul și întreaga ta
                    bibliotecă de jocuri.
                  </p>
                </div>

                <Button
                  variant="danger"
                  size="sm"
                  onClick={() => {
                    setDeleteError(null);
                    setIsDeleteOpen(true);
                  }}
                >
                  Șterge contul
                </Button>
              </div>
            </Card>
          </>
        )
      )}

      {/* Edit Profile Modal */}
      <Modal
        isOpen={isEditOpen}
        onClose={() => !isSaving && setIsEditOpen(false)}
        title="Editează profilul"
        footer={
          <>
            <Button
              variant="outline"
              disabled={isSaving}
              onClick={() => setIsEditOpen(false)}
            >
              Anulează
            </Button>
            <Button
              type="submit"
              form="edit-profile-form"
              variant="primary"
              isLoading={isSaving}
            >
              Salvează
            </Button>
          </>
        }
      >
        <form
          id="edit-profile-form"
          onSubmit={handleSaveProfile}
          className="space-y-4"
        >
          {editError && <Alert variant="error">{editError}</Alert>}

          <Input
            label="Nume afișat (Username)"
            value={editUsername}
            onChange={(e) => setEditUsername(e.target.value)}
            required
            minLength={2}
            maxLength={50}
            disabled={isSaving}
          />

          <Input
            label="URL Avatar (opțional)"
            type="url"
            value={editAvatarUrl}
            onChange={(e) => setEditAvatarUrl(e.target.value)}
            placeholder="https://exemplu.com/avatar.png"
            helperText="Lasă câmpul gol pentru a folosi inițialele numelui."
            disabled={isSaving}
          />
        </form>
      </Modal>

      {/* Delete Account Confirmation Modal */}
      <Modal
        isOpen={isDeleteOpen}
        onClose={() => !isDeleting && setIsDeleteOpen(false)}
        title="Confirmă ștergerea contului"
        footer={
          <>
            <Button
              variant="outline"
              disabled={isDeleting}
              onClick={() => setIsDeleteOpen(false)}
            >
              Anulează
            </Button>
            <Button
              variant="danger"
              isLoading={isDeleting}
              onClick={() => void handleDeleteAccount()}
            >
              Da, șterge definitiv
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          {deleteError && <Alert variant="error">{deleteError}</Alert>}
          <Alert variant="error" title="Acțiune ireversibilă">
            Ești sigur că vrei să îți ștergi contul{' '}
            <strong>{profile?.username}</strong>? Toate jocurile, notele și
            recenziile tale vor fi șterse permanent.
          </Alert>
        </div>
      </Modal>
    </section>
  );
}

export default ProfilePage;
