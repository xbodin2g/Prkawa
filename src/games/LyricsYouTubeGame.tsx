import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Disc3,
  Keyboard,
  Lightbulb,
  Play,
  RotateCcw,
  Search,
  Sparkles,
  Check,
  Music,
} from 'lucide-react';
import { CURATED_SONGS, CuratedSongChallenge } from '../data/songs';
import { GameResult } from '../types/brain';
import { checkLyricsAnswer } from '../utils/lyricsMatch';
import { computeSpeedGrade } from '../utils/storage';
import { soundFx } from '../utils/soundFx';

interface YtVideoCandidate {
  videoId: string;
  title: string;
  author: string;
  seconds: number;
  timestamp: string;
  thumbnail: string;
}

interface YTPlayerInstance {
  loadVideoById: (opts: { videoId: string; startSeconds?: number }) => void;
  seekTo: (seconds: number, allowSeekAhead: boolean) => void;
  playVideo: () => void;
  pauseVideo: () => void;
  destroy: () => void;
}

declare global {
  interface Window {
    YT?: {
      Player: new (
        element: HTMLElement | string,
        options: {
          height?: string | number;
          width?: string | number;
          videoId?: string;
          playerVars?: Record<string, string | number>;
          events?: {
            onReady?: (e: { target: YTPlayerInstance }) => void;
            onStateChange?: (e: { data: number }) => void;
            onError?: (e: { data: number }) => void;
          };
        }
      ) => YTPlayerInstance;
    };
    onYouTubeIframeAPIReady?: () => void;
  }
}

let ytApiPromise: Promise<void> | null = null;
function loadYouTubeIframeAPI(): Promise<void> {
  if (window.YT && window.YT.Player) return Promise.resolve();
  if (ytApiPromise) return ytApiPromise;
  ytApiPromise = new Promise((resolve) => {
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      prev?.();
      resolve();
    };
    const tag = document.createElement('script');
    tag.src = 'https://www.youtube.com/iframe_api';
    document.head.appendChild(tag);
  });
  return ytApiPromise;
}

interface LyricsYouTubeGameProps {
  onFinish?: (result: GameResult) => void;
  onTickTime?: (ms: number, progress: string) => void;
  standaloneMode?: boolean; // when opened from the "Paroles" bottom tab directly!
}

type CategoryFilter = 'Toutes' | CuratedSongChallenge['category'];

export const LyricsYouTubeGame: React.FC<LyricsYouTubeGameProps> = ({
  onFinish,
  onTickTime,
  standaloneMode = false,
}) => {
  const [category, setCategory] = useState<CategoryFilter>('Toutes');
  const [playlist, setPlaylist] = useState<CuratedSongChallenge[]>(() =>
    [...CURATED_SONGS].sort(() => Math.random() - 0.5)
  );
  const [songIdx, setSongIdx] = useState(0);
  const [customSong, setCustomSong] = useState<CuratedSongChallenge | null>(null);

  // YouTube search state (via /api/yt/search unofficial yt-search backend)
  const [searchInput, setSearchInput] = useState('');
  const [searchResults, setSearchResults] = useState<YtVideoCandidate[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState('');
  const [showCustomSearch, setShowCustomSearch] = useState(false);

  // Playback & YouTube resolution state
  const [candidates, setCandidates] = useState<YtVideoCandidate[]>([]);
  const [candidateIdx, setCandidateIdx] = useState(0);
  const [resolvingYt, setResolvingYt] = useState(false);
  const [playerReady, setPlayerReady] = useState(false);
  const [clipState, setClipState] = useState<'idle' | 'playing' | 'cut' | 'reveal_play'>('idle');
  const [clipElapsed, setClipElapsed] = useState(0);

  // Answer state
  const [inputMode, setInputMode] = useState<'chips' | 'keyboard'>('chips');
  const [selectedChips, setSelectedChips] = useState<string[]>([]);
  const [typedAnswer, setTypedAnswer] = useState('');
  const [showHint, setShowHint] = useState(false);
  const [roundOutcome, setRoundOutcome] = useState<'none' | 'correct' | 'close' | 'wrong'>('none');
  const [score, setScore] = useState(0);
  const [roundsPlayed, setRoundsPlayed] = useState(0);

  const playerMountRef = useRef<HTMLDivElement | null>(null);
  const playerRef = useRef<YTPlayerInstance | null>(null);
  const clipTimerRef = useRef<number | null>(null);
  const startRef = useRef(Date.now());

  const activeSong = customSong || playlist[songIdx] || CURATED_SONGS[0];
  const activeVideo = candidates[candidateIdx] || null;

  useEffect(() => {
    const t = setInterval(() => {
      onTickTime?.(Date.now() - startRef.current, `Chanson ${roundsPlayed + 1}/5`);
    }, 200);
    return () => clearInterval(t);
  }, [roundsPlayed, onTickTime]);

  const stopClipTimer = useCallback(() => {
    if (clipTimerRef.current) {
      window.clearInterval(clipTimerRef.current);
      clipTimerRef.current = null;
    }
  }, []);

  // Resolve real YouTube videoId via /api/yt/search whenever activeSong changes
  useEffect(() => {
    if (customSong) return; // already resolved when user picked custom video
    let cancelled = false;
    setResolvingYt(true);
    setCandidates([]);
    setCandidateIdx(0);
    setClipState('idle');
    setClipElapsed(0);

    const fallbackList: YtVideoCandidate[] = activeSong.fallbackVideoIds.map((vid) => ({
      videoId: vid,
      title: `${activeSong.artist} — ${activeSong.title}`,
      author: activeSong.artist,
      seconds: 210,
      timestamp: '3:30',
      thumbnail: `https://i.ytimg.com/vi/${vid}/hqdefault.jpg`,
    }));

    fetch(`/api/yt/search?q=${encodeURIComponent(activeSong.searchQuery)}`)
      .then(async (r) => {
        if (!r.ok) throw new Error('Backend search unavailable');
        return r.json();
      })
      .then((data) => {
        if (cancelled) return;
        const list = Array.isArray(data.results) ? (data.results as YtVideoCandidate[]) : [];
        setCandidates(list.length > 0 ? list : fallbackList);
      })
      .catch(() => {
        if (!cancelled) setCandidates(fallbackList);
      })
      .finally(() => {
        if (!cancelled) setResolvingYt(false);
      });

    return () => {
      cancelled = true;
    };
  }, [activeSong, customSong]);

  // Mount or update YouTube IFrame Player
  useEffect(() => {
    if (!activeVideo || !playerMountRef.current) return;
    let mounted = true;
    setPlayerReady(false);

    loadYouTubeIframeAPI().then(() => {
      if (!mounted || !playerMountRef.current || !window.YT) return;
      if (playerRef.current) {
        playerRef.current.destroy();
        playerRef.current = null;
      }

      playerRef.current = new window.YT.Player(playerMountRef.current, {
        height: '100%',
        width: '100%',
        videoId: activeVideo.videoId,
        playerVars: {
          autoplay: 0,
          controls: 1,
          modestbranding: 1,
          rel: 0,
          playsinline: 1,
          start: activeSong.excerptStartSec,
        },
        events: {
          onReady: () => {
            if (mounted) setPlayerReady(true);
          },
          onError: () => {
            // Auto-fallback to next YouTube candidate if embed disabled (101/150)
            if (mounted && candidateIdx + 1 < candidates.length) {
              setCandidateIdx((c) => c + 1);
            }
          },
        },
      });
    });

    return () => {
      mounted = false;
      stopClipTimer();
      if (playerRef.current) {
        playerRef.current.destroy();
        playerRef.current = null;
      }
    };
  }, [activeVideo?.videoId, candidateIdx, candidates.length, activeSong.excerptStartSec, stopClipTimer]);

  const handlePlayExcerpt = () => {
    soundFx.playTap();
    stopClipTimer();
    setClipState('playing');
    setClipElapsed(0);

    if (playerRef.current && playerReady) {
      playerRef.current.seekTo(activeSong.excerptStartSec, true);
      playerRef.current.playVideo();
    }

    const startedAt = Date.now();
    clipTimerRef.current = window.setInterval(() => {
      const elapsedSec = (Date.now() - startedAt) / 1000;
      setClipElapsed(elapsedSec);
      if (elapsedSec >= activeSong.listenDurationSec) {
        stopClipTimer();
        playerRef.current?.pauseVideo();
        setClipState('cut');
        soundFx.playTap();
      }
    }, 100);
  };

  const resetRoundInputs = () => {
    setSelectedChips([]);
    setTypedAnswer('');
    setShowHint(false);
    setRoundOutcome('none');
    setClipState('idle');
    setClipElapsed(0);
    stopClipTimer();
  };

  const handleFilterCategory = (cat: CategoryFilter) => {
    soundFx.playTap();
    setCategory(cat);
    setCustomSong(null);
    const filtered =
      cat === 'Toutes'
        ? CURATED_SONGS
        : CURATED_SONGS.filter((s) => s.category === cat);
    setPlaylist([...filtered].sort(() => Math.random() - 0.5));
    setSongIdx(0);
    resetRoundInputs();
  };

  const handleChipTap = (word: string, idx: number) => {
    if (roundOutcome !== 'none') return;
    soundFx.playTap();
    const token = `${word}__${idx}`;
    setSelectedChips((prev) =>
      prev.includes(token) ? prev.filter((x) => x !== token) : [...prev, token]
    );
  };

  const assembledChipText = selectedChips
    .map((token) => token.split('__')[0])
    .join(' ');

  const handleLockLyrics = () => {
    if (roundOutcome !== 'none') return;
    const candidateText = inputMode === 'chips' ? assembledChipText : typedAnswer;
    if (!candidateText.trim()) return;

    const match = checkLyricsAnswer(
      candidateText,
      activeSong.missingAnswer,
      activeSong.acceptedAliases
    );

    if (match.isCorrect) {
      soundFx.playCorrect(2);
      setScore((s) => s + 1);
      setRoundOutcome(match.isClose ? 'close' : 'correct');
    } else {
      soundFx.playWrong();
      setRoundOutcome('wrong');
    }

    setRoundsPlayed((r) => r + 1);

    // Resume YouTube clip to reveal the real sung lyrics!
    stopClipTimer();
    setClipState('reveal_play');
    if (playerRef.current && playerReady) {
      playerRef.current.seekTo(
        activeSong.excerptStartSec + Math.max(2, activeSong.listenDurationSec - 1),
        true
      );
      playerRef.current.playVideo();
    }
  };

  const handleNextSong = () => {
    soundFx.playTap();
    playerRef.current?.pauseVideo();

    if (!standaloneMode && onFinish && roundsPlayed >= 5) {
      const elapsed = Date.now() - startRef.current;
      const grade = computeSpeedGrade(elapsed / 25, score / 5);
      soundFx.playVictory();
      onFinish({
        exerciseId: 'lyrics_yt',
        score,
        maxScore: 5,
        timeMs: elapsed,
        grade,
        summaryText: `${score}/5 refrains retrouvés sur les extraits YouTube !`,
      });
      return;
    }

    setCustomSong(null);
    setSongIdx((i) => (i + 1) % playlist.length);
    resetRoundInputs();
  };

  const handleYoutubeSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchInput.trim()) return;
    soundFx.playTap();
    setIsSearching(true);
    setSearchError('');
    const q = `${searchInput.trim()} lyrics`;
    try {
      let results: YtVideoCandidate[] = [];
      try {
        const res = await fetch(`/api/yt/search?q=${encodeURIComponent(q)}`);
        if (res.ok) {
          const data = await res.json();
          results = data.results || [];
        }
      } catch {
        // Static hosting fallback below
      }

      if (results.length === 0) {
        // Fallback to public Piped YouTube search API on static GitHub Pages
        const pipedRes = await fetch(
          `https://pipedapi.kavin.rocks/search?q=${encodeURIComponent(q)}&filter=videos`
        );
        if (pipedRes.ok) {
          const pipedData = (await pipedRes.json()) as {
            items?: Array<{
              url?: string;
              title?: string;
              uploaderName?: string;
              duration?: number;
              thumbnail?: string;
            }>;
          };
          results = (pipedData.items || [])
            .map((item) => {
              const vid = item.url?.split('v=')[1]?.split('&')[0] || '';
              return {
                videoId: vid,
                title: item.title || 'YouTube',
                author: item.uploaderName || 'YouTube',
                seconds: item.duration || 180,
                timestamp: item.duration
                  ? `${Math.floor(item.duration / 60)}:${String(item.duration % 60).padStart(2, '0')}`
                  : '3:00',
                thumbnail: item.thumbnail || `https://i.ytimg.com/vi/${vid}/hqdefault.jpg`,
              };
            })
            .filter((v) => v.videoId.length >= 6)
            .slice(0, 8);
        }
      }

      setSearchResults(results);
      if (results.length === 0) {
        setSearchError('Aucun extrait trouvé sur YouTube pour cette recherche.');
      }
    } catch {
      setSearchError('Recherche libre indisponible hors serveur, profitez des playlists intégrées !');
    } finally {
      setIsSearching(false);
    }
  };

  const handlePickCustomVideo = async (video: YtVideoCandidate) => {
    soundFx.playTap();
    setResolvingYt(true);
    setShowCustomSearch(false);
    setCandidates([video]);
    setCandidateIdx(0);
    resetRoundInputs();

    // Try extracting real YouTube timedtext captions to auto-generate a blank!
    try {
      const res = await fetch(`/api/yt/captions?videoId=${encodeURIComponent(video.videoId)}`);
      const data = await res.json();
      if (data.available && Array.isArray(data.lines) && data.lines.length >= 6) {
        // Pick a rich middle line with >= 4 words
        const candidateLines = data.lines.filter(
          (l: { start: number; text: string }) =>
            l.start >= 15 && l.text.split(/\s+/).length >= 5
        );
        const chosenLine =
          candidateLines[Math.floor(candidateLines.length / 3)] ||
          data.lines[Math.min(5, data.lines.length - 1)];
        const prevIndex = Math.max(0, data.lines.indexOf(chosenLine) - 1);
        const prevLine = data.lines[prevIndex];

        const words = chosenLine.text.split(/\s+/);
        const blankCount = Math.min(2, Math.max(1, words.length - 3));
        const missingWords = words.slice(-blankCount);
        const prefixWords = words.slice(0, words.length - blankCount);
        const distractors = ['toujours', 'encore', 'jamais', 'soleil', 'nuit', 'cœur'];
        const chipPool = [...missingWords, ...distractors.slice(0, 8 - missingWords.length)].sort(
          () => Math.random() - 0.5
        );

        setCustomSong({
          id: `yt-${video.videoId}`,
          title: video.title,
          artist: video.author,
          category: 'Hits Actuels',
          searchQuery: video.title,
          fallbackVideoIds: [video.videoId],
          excerptStartSec: Math.max(0, (prevLine?.start ?? chosenLine.start) - 4),
          listenDurationSec: Math.max(6, chosenLine.start - Math.max(0, (prevLine?.start ?? chosenLine.start) - 4)),
          lyricsBefore: prevLine?.text || 'Écoutez attentivement le passage…',
          lineWithBlank: `${prefixWords.join(' ')} ${missingWords.map(() => '____').join(' ')}`,
          missingAnswer: missingWords.join(' '),
          wordOptions: chipPool,
          hint: `${blankCount} mot${blankCount > 1 ? 's' : ''} extraits des sous-titres YouTube !`,
        });
        setResolvingYt(false);
        return;
      }
    } catch {
      // Fallback to title-guess mode below
    }

    // Fallback when a video has no YouTube captions: guess a key word from the title
    const titleWords = video.title
      .replace(/\(.*?\)|\[.*?\]/g, '')
      .split(/\s+/)
      .filter((w) => w.length >= 3);
    const targetWord = titleWords[titleWords.length - 1] || 'musique';
    setCustomSong({
      id: `yt-${video.videoId}`,
      title: video.title,
      artist: video.author,
      category: 'Hits Actuels',
      searchQuery: video.title,
      fallbackVideoIds: [video.videoId],
      excerptStartSec: 25,
      listenDurationSec: 10,
      lyricsBefore: 'Cette vidéo YouTube n’a pas de sous-titres automatiques.',
      lineWithBlank: `Défi Blind-Test : quel est le mot-clé du titre « ${titleWords.slice(0, -1).join(' ')} ____ » ?`,
      missingAnswer: targetWord,
      wordOptions: [targetWord, 'amour', 'danse', 'étoile', 'rythme', 'soleil', 'flamme', 'temps'].sort(
        () => Math.random() - 0.5
      ),
      hint: 'Regardez ou écoutez l’extrait ci-dessus !',
    });
    setResolvingYt(false);
  };

  const categories: CategoryFilter[] = [
    'Toutes',
    'Chanson Française',
    'Années 80-2000',
    'Hits Actuels',
    'Classiques Mondiaux',
  ];

  const progressPct = Math.min(100, (clipElapsed / activeSong.listenDurationSec) * 100);

  return (
    <div className="flex-1 flex flex-col justify-between p-4 sm:p-6 max-w-2xl mx-auto w-full space-y-4">
      {/* Category bar + YouTube custom search toggle */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
        <button
          type="button"
          onClick={() => {
            soundFx.playTap();
            setShowCustomSearch((s) => !s);
          }}
          className={`min-h-[40px] px-3.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
            showCustomSearch
              ? 'bg-[#1C1917] text-white'
              : 'bg-white border border-[#E7E2D8] text-[#1C1917]'
          }`}
        >
          <Search className="w-3.5 h-3.5" />
          <span>Chercher sur YouTube</span>
        </button>

        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => handleFilterCategory(cat)}
            className={`min-h-[40px] px-3 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
              !customSong && category === cat
                ? 'bg-[#E14D3B] text-white'
                : 'bg-[#F4EFE6] text-[#57534E] hover:text-[#1C1917]'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Unofficial YouTube Search Drawer */}
      {showCustomSearch && (
        <div className="tactile-card rounded-2xl p-4 space-y-3 bg-white">
          <form onSubmit={handleYoutubeSearch} className="flex gap-2">
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Ex: Johnny Hallyday Allumer le feu…"
              className="flex-1 min-h-[44px] px-3.5 rounded-xl border border-[#E7E2D8] bg-[#FAF7F2] text-sm text-[#1C1917] focus:outline-none focus:border-[#E14D3B]"
            />
            <button
              type="submit"
              disabled={isSearching}
              className="min-h-[44px] px-4 rounded-xl bg-[#E14D3B] text-white text-sm font-semibold whitespace-nowrap shrink-0"
            >
              {isSearching ? 'Recherche…' : 'Trouver'}
            </button>
          </form>
          {searchError && <p className="text-xs text-[#DC2626]">{searchError}</p>}
          {searchResults.length > 0 && (
            <div className="divide-y divide-[#E7E2D8] max-h-56 overflow-y-auto">
              {searchResults.map((v) => (
                <button
                  key={v.videoId}
                  type="button"
                  onClick={() => handlePickCustomVideo(v)}
                  className="w-full py-2.5 px-1 flex items-center gap-3 text-left hover:bg-[#FAF7F2] rounded-lg"
                >
                  <img
                    src={v.thumbnail}
                    alt={v.title}
                    referrerPolicy="no-referrer"
                    className="w-14 h-10 rounded-lg object-cover bg-[#EFE9DE] shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-semibold text-[#1C1917] truncate">{v.title}</div>
                    <div className="text-xs text-[#57534E] truncate">
                      {v.author} · {v.timestamp}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Main Song & YouTube Clip Stage */}
      <div className="tactile-card rounded-3xl p-4 sm:p-5 space-y-4 bg-white">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="text-xs text-[#57534E]">
              <span>{activeSong.artist}</span>
              <span aria-hidden="true"> · </span>
              <span>{activeSong.category}</span>
            </div>
            <h3 className="font-display text-lg sm:text-xl font-bold text-[#1C1917] truncate">
              {activeSong.title}
            </h3>
          </div>
          <div className="font-mono-tabular text-xs font-bold text-[#D97706] shrink-0">
            Score {score}
          </div>
        </div>

        {/* Compact YouTube Audio/Video Frame */}
        <div className="relative rounded-2xl overflow-hidden bg-[#1C1917] aspect-video max-h-44 w-full flex items-center justify-center">
          <div ref={playerMountRef} className="w-full h-full" />
          {resolvingYt && (
            <div className="absolute inset-0 bg-[#1C1917]/90 text-white text-sm flex items-center justify-center gap-2">
              <Disc3 className="w-5 h-5 animate-spin text-[#E14D3B]" />
              <span>Connexion à YouTube (yt-search)…</span>
            </div>
          )}
          {!resolvingYt && !activeVideo && (
            <div className="absolute inset-0 bg-[#1C1917] text-white/80 text-xs p-4 text-center flex flex-col items-center justify-center gap-2">
              <Music className="w-6 h-6 text-[#E14D3B]" />
              <span>Extrait YouTube indisponible — vous pouvez tout de même jouer avec les paroles !</span>
            </div>
          )}
        </div>

        {/* Clip Control + Progress */}
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePlayExcerpt}
              disabled={!activeVideo}
              className="tactile-btn flex-1 min-h-[46px] rounded-xl bg-[#1C1917] text-white text-sm font-semibold flex items-center justify-center gap-2 disabled:opacity-45"
            >
              {clipState === 'playing' ? (
                <>
                  <RotateCcw className="w-4 h-4" />
                  <span>Écoute en cours… (coupe bientôt)</span>
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 fill-current" />
                  <span>
                    {clipState === 'cut' ? 'Réécouter l’extrait' : 'Écouter l’extrait YouTube'}
                  </span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                soundFx.playTap();
                setShowHint((h) => !h);
              }}
              aria-label="Indice"
              className="min-h-[46px] min-w-[46px] px-3 rounded-xl border border-[#E7E2D8] bg-[#FAF7F2] text-[#D97706] flex items-center justify-center"
            >
              <Lightbulb className="w-5 h-5" />
            </button>
          </div>

          <div className="w-full h-1.5 bg-[#EFE9DE] rounded-full overflow-hidden">
            <div
              className={`h-full transition-all duration-100 ${
                clipState === 'cut' ? 'bg-[#E14D3B]' : 'bg-[#D97706]'
              }`}
              style={{ width: `${progressPct}%` }}
            />
          </div>
          {showHint && (
            <p className="text-xs text-[#92400E] bg-[#FEF3C7] rounded-xl px-3 py-2">
              Indice du Prof : {activeSong.hint}
            </p>
          )}
        </div>

        {/* Lyrics Blanks Card */}
        <div className="rounded-2xl bg-[#FAF7F2] border border-[#E7E2D8] p-4 space-y-2 text-center">
          <p className="text-sm text-[#57534E] italic">« {activeSong.lyricsBefore} »</p>
          <p className="font-display text-lg sm:text-xl font-bold text-[#1C1917] leading-snug">
            {roundOutcome === 'none'
              ? activeSong.lineWithBlank
              : activeSong.lineWithBlank.replace(/____(\s+____)*/g, activeSong.missingAnswer)}
          </p>
          {roundOutcome === 'none' && inputMode === 'chips' && assembledChipText && (
            <div className="pt-1 font-display font-bold text-base text-[#2563EB]">
              Votre réponse : « {assembledChipText} »
            </div>
          )}
          {roundOutcome !== 'none' && (
            <div
              className={`pt-1 text-sm font-bold ${
                roundOutcome === 'wrong' ? 'text-[#DC2626]' : 'text-[#15803D]'
              }`}
            >
              {roundOutcome === 'correct' && 'Bravo ! Ces paroles sont gravées dans votre mémoire !'}
              {roundOutcome === 'close' && `Presque au mot près, accordé ! (${activeSong.missingAnswer})`}
              {roundOutcome === 'wrong' && `Il fallait chanter : « ${activeSong.missingAnswer} »`}
            </div>
          )}
        </div>
      </div>

      {/* Bottom Thumb Zone: Mode Toggle + Word Chips / Keyboard + Lock CTA */}
      <div className="space-y-3 pb-safe">
        {roundOutcome === 'none' ? (
          <>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1 p-1 bg-[#EFE9DE] rounded-xl">
                <button
                  type="button"
                  onClick={() => setInputMode('chips')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                    inputMode === 'chips' ? 'bg-white text-[#1C1917] shadow-sm' : 'text-[#57534E]'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Étiquettes</span>
                </button>
                <button
                  type="button"
                  onClick={() => setInputMode('keyboard')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                    inputMode === 'keyboard' ? 'bg-white text-[#1C1917] shadow-sm' : 'text-[#57534E]'
                  }`}
                >
                  <Keyboard className="w-3.5 h-3.5" />
                  <span>Clavier</span>
                </button>
              </div>

              {inputMode === 'chips' && selectedChips.length > 0 && (
                <button
                  type="button"
                  onClick={() => setSelectedChips([])}
                  className="text-xs font-medium text-[#57534E] underline"
                >
                  Effacer
                </button>
              )}
            </div>

            {inputMode === 'chips' ? (
              <div className="flex flex-wrap gap-2">
                {activeSong.wordOptions.map((word, idx) => {
                  const token = `${word}__${idx}`;
                  const active = selectedChips.includes(token);
                  return (
                    <button
                      key={token}
                      type="button"
                      onClick={() => handleChipTap(word, idx)}
                      className={`tactile-btn min-h-[44px] px-3.5 rounded-xl font-semibold text-sm transition-colors ${
                        active
                          ? 'bg-[#2563EB] text-white shadow-[0_2px_0_#1E40AF]'
                          : 'bg-white border border-[#E7E2D8] text-[#1C1917] shadow-[0_2px_0_#E7E2D8]'
                      }`}
                    >
                      {word}
                    </button>
                  );
                })}
              </div>
            ) : (
              <input
                type="text"
                value={typedAnswer}
                onChange={(e) => setTypedAnswer(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleLockLyrics();
                }}
                placeholder="Tapez les mots manquants…"
                className="w-full min-h-[48px] px-4 rounded-2xl border border-[#E7E2D8] bg-white text-base text-[#1C1917] focus:outline-none focus:border-[#E14D3B]"
              />
            )}

            <button
              type="button"
              onClick={handleLockLyrics}
              disabled={
                inputMode === 'chips' ? selectedChips.length === 0 : !typedAnswer.trim()
              }
              className="tactile-btn w-full min-h-[52px] rounded-2xl bg-[#E14D3B] text-white font-semibold text-sm shadow-[0_3px_0_#B33627] disabled:opacity-45 flex items-center justify-center gap-2"
            >
              <Check className="w-5 h-5" />
              <span>Bloquer ces paroles !</span>
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={handleNextSong}
            className="tactile-btn w-full min-h-[52px] rounded-2xl bg-[#1C1917] text-white font-semibold text-sm shadow-[0_3px_0_#000000]"
          >
            {!standaloneMode && roundsPlayed >= 5
              ? 'Voir mon bilan musical'
              : 'Chanson suivante'}
          </button>
        )}
      </div>
    </div>
  );
};
