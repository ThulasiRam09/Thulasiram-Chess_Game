import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Navigate, useLocation, useNavigate, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  Check,
  Copy,
  Flag,
  Handshake,
  Link as LinkIcon,
  MessageSquare,
  PlusCircle,
  RefreshCw,
  Send,
  Shuffle,
  Undo2,
  UserPlus,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { ChessBoard } from '../../components/ChessBoard/ChessBoard';
import { GlassCard } from '../../components/GlassCard/GlassCard';
import { GlassButton } from '../../components/Buttons/GlassButton';
import { PlayerCard } from '../../components/PlayerCard/PlayerCard';
import { MoveHistory } from '../../components/MoveHistory/MoveHistory';
import { GameResultModal } from '../../components/GameResult/GameResultModal';
import { ConfirmModal } from '../../components/Modal/ConfirmModal';
import { BoardCustomizer } from '../../components/Customization/BoardCustomizer';
import { LoadingScreen } from '../../components/Effects/LoadingScreen';
import { useAuth } from '../../context/AuthContext';
import { useSettings } from '../../context/SettingsContext';
import { useToast } from '../../context/ToastContext';
import { useGameExitGuard } from '../../context/ExitGuardContext';
import { getSocket } from '../../services/socket';
import { api } from '../../services/api';
import { soundManager } from '../../utils/soundManager';
import { TIME_CONTROLS, getCapturedPieces } from '../../utils/chessHelpers';
import type {
  ChatMessage,
  MultiplayerGameState,
  PlayerSide,
  TimeControlKey,
} from '../../types/chess';

type ColorPref = 'white' | 'black' | 'random';

export const FriendGamePage: React.FC = () => {
  const { roomCode: routeRoomCode } = useParams<{ roomCode?: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const { user, isAuthenticated, loading: authLoading, refreshUser } = useAuth();
  const { soundEnabled, toggleSound } = useSettings();
  const { showToast } = useToast();

  // Lobby state
  const [guestName, setGuestName] = useState<string>(
    () => user?.username || localStorage.getItem('chess_arena_guest_name') || ''
  );
  const [colorPref, setColorPref] = useState<ColorPref>('random');
  const [timeControl, setTimeControl] = useState<TimeControlKey>('10+0');
  const [joinCode, setJoinCode] = useState<string>(routeRoomCode?.toUpperCase() || '');
  const [busyAction, setBusyAction] = useState<'create' | 'join' | null>(null);
  const [joinError, setJoinError] = useState<string>('');

  // Room & Game state
  const [roomState, setRoomState] = useState<MultiplayerGameState | null>(null);
  const [mySide, setMySide] = useState<PlayerSide>('white');
  const [orientation, setOrientation] = useState<PlayerSide>('white');
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  // Live synced clocks
  const [whiteClockMs, setWhiteClockMs] = useState<number | null>(null);
  const [blackClockMs, setBlackClockMs] = useState<number | null>(null);
  const lastSyncRef = useRef<number>(Date.now());
  const prevMoveCountRef = useRef<number>(0);

  // Chat
  const [chatInput, setChatInput] = useState('');
  const chatScrollRef = useRef<HTMLDivElement | null>(null);

  // Confirm resign
  const [confirmResign, setConfirmResign] = useState(false);
  const [resultDismissed, setResultDismissed] = useState(false);

  // Connection, countdown & reactions
  const [isReconnecting, setIsReconnecting] = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [activeReaction, setActiveReaction] = useState<{
    white?: { reaction: string; key: number };
    black?: { reaction: string; key: number };
  }>({});

  const QUICK_MESSAGES = ['Good luck!', 'Nice move!', 'Well played!', 'Good game!', 'Rematch?'];
  const REACTIONS = ['👍', '😊', '🤔', '😮', 'GG'];

  // Protect against accidental exit during an active multiplayer game
  useGameExitGuard(roomState?.status === 'active', () => {
    if (roomState?.roomCode) {
      getSocket().emit('game:resign', { roomCode: roomState.roomCode });
    }
  });

  useEffect(() => {
    if (routeRoomCode) {
      setJoinCode(routeRoomCode.toUpperCase());
    }
  }, [routeRoomCode]);

  useEffect(() => {
    if (user?.username) {
      setGuestName(user.username);
    }
  }, [user]);

  const syncClocksFromServer = useCallback((state: MultiplayerGameState) => {
    setWhiteClockMs(state.whiteTimeMs);
    setBlackClockMs(state.blackTimeMs);
    lastSyncRef.current = Date.now();
  }, []);

  // Attempt automatic join / reconnect when authenticated user visits an invite link or refreshes an active room URL
  const autoJoinedCodeRef = useRef<string | null>(null);
  useEffect(() => {
    if (!isAuthenticated || !routeRoomCode || roomState) return;
    const code = routeRoomCode.trim().toUpperCase();
    if (code.length !== 6) return;
    if (autoJoinedCodeRef.current === code) return;
    autoJoinedCodeRef.current = code;

    const savedToken = sessionStorage.getItem(`chess_arena_room_${code}`) || undefined;
    setBusyAction('join');
    setJoinError('');

    const socket = getSocket();
    socket.emit(
      'room:join',
      {
        roomCode: code,
        playerName: guestName || user?.username,
        sessionToken: savedToken,
        authToken: localStorage.getItem('chess_arena_token') || undefined,
      },
      (res: {
        ok: boolean;
        error?: string;
        roomCode?: string;
        assignedColor?: PlayerSide;
        sessionToken?: string;
        state?: MultiplayerGameState;
      }) => {
        setBusyAction(null);
        if (res?.ok && res.state && res.assignedColor) {
          if (res.sessionToken) {
            sessionStorage.setItem(`chess_arena_room_${code}`, res.sessionToken);
          }
          setMySide(res.assignedColor);
          setOrientation(res.assignedColor);
          setRoomState(res.state);
          prevMoveCountRef.current = res.state.moveHistory.length;
          syncClocksFromServer(res.state);
        } else if (res?.error) {
          setJoinError(res.error);
          showToast(res.error, 'error');
        }
      }
    );
  }, [isAuthenticated, routeRoomCode, roomState, guestName, user?.username, syncClocksFromServer, showToast]);

  // Socket event listeners
  useEffect(() => {
    const socket = getSocket();

    const onGameStarted = (state: MultiplayerGameState) => {
      setRoomState(state);
      setResultDismissed(false);
      prevMoveCountRef.current = state.moveHistory.length;
      syncClocksFromServer(state);
      soundManager.playGameStart();
      setCountdown(3);
      setTimeout(() => setCountdown(2), 700);
      setTimeout(() => setCountdown(1), 1400);
      setTimeout(() => setCountdown(null), 2050);
      showToast('Opponent joined! Match started.', 'success');
    };

    const onDisconnect = () => {
      setIsReconnecting(true);
    };

    const onReconnect = () => {
      setIsReconnecting(false);
      if (roomState?.roomCode) {
        const savedToken =
          sessionStorage.getItem(`chess_arena_room_${roomState.roomCode}`) || undefined;
        socket.emit('room:join', {
          roomCode: roomState.roomCode,
          playerName: guestName || user?.username,
          sessionToken: savedToken,
          authToken: localStorage.getItem('chess_arena_token') || undefined,
        });
      }
    };

    const onReaction = (payload: { side: PlayerSide; reaction: string; timestamp: number }) => {
      setActiveReaction((prev) => ({
        ...prev,
        [payload.side]: { reaction: payload.reaction, key: payload.timestamp },
      }));
      setTimeout(() => {
        setActiveReaction((prev) => {
          if (prev[payload.side]?.key === payload.timestamp) {
            return { ...prev, [payload.side]: undefined };
          }
          return prev;
        });
      }, 2800);
    };

    const onGameState = (state: MultiplayerGameState) => {
      if (state.moveHistory.length > prevMoveCountRef.current) {
        const latest = state.moveHistory[state.moveHistory.length - 1];
        if (state.inCheck) soundManager.playCheck();
        else if (latest.san.includes('x')) soundManager.playCapture();
        else soundManager.playMove();
      } else if (state.moveHistory.length < prevMoveCountRef.current) {
        soundManager.playMove();
      }
      prevMoveCountRef.current = state.moveHistory.length;
      setRoomState(state);
      syncClocksFromServer(state);
    };

    const onGameOver = (payload: {
      winner: PlayerSide | 'draw';
      reason: string;
      state: MultiplayerGameState;
    }) => {
      setRoomState(payload.state);
      setResultDismissed(false);
      syncClocksFromServer(payload.state);
      if (payload.reason === 'checkmate') soundManager.playCheckmate();
      else soundManager.playGameEnd();
      refreshUser().catch(() => undefined);
    };

    const onDrawOffered = ({ from }: { from: PlayerSide }) => {
      showToast(`Your opponent (${from}) offered a draw.`, 'info');
    };

    const onDrawDeclined = () => {
      showToast('Draw offer was declined.', 'info');
    };

    const onGameUndone = ({ side, undosRemaining }: { side: PlayerSide; undosRemaining: number }) => {
      showToast(
        `Opponent (${side}) undid a move.`,
        'info',
        `Opponent has ${undosRemaining} ${undosRemaining === 1 ? 'undo' : 'undos'} remaining.`
      );
    };

    const onRematchOffered = () => {
      showToast('Opponent wants a rematch!', 'info', 'Click Accept Rematch in the result dialog.');
    };

    const onRematchStarted = (payload: {
      assignedColor: PlayerSide;
      state: MultiplayerGameState;
    }) => {
      setMySide(payload.assignedColor);
      setOrientation(payload.assignedColor);
      setRoomState(payload.state);
      setResultDismissed(false);
      prevMoveCountRef.current = 0;
      syncClocksFromServer(payload.state);
      soundManager.playGameStart();
      showToast('Rematch started! Colors swapped.', 'success');
    };

    const onChatMessage = (msg: ChatMessage) => {
      setRoomState((prev) =>
        prev ? { ...prev, messages: [...prev.messages, msg] } : prev
      );
    };

    const onPlayerConnection = (payload: {
      side: PlayerSide;
      connected: boolean;
      state: MultiplayerGameState;
    }) => {
      setRoomState(payload.state);
      showToast(
        payload.connected ? 'Opponent reconnected' : 'Opponent disconnected',
        payload.connected ? 'success' : 'info'
      );
    };

    socket.on('game:started', onGameStarted);
    socket.on('game:state', onGameState);
    socket.on('game:over', onGameOver);
    socket.on('game:draw_offered', onDrawOffered);
    socket.on('game:draw_declined', onDrawDeclined);
    socket.on('game:undone', onGameUndone);
    socket.on('game:rematch_offered', onRematchOffered);
    socket.on('game:rematch_started', onRematchStarted);
    socket.on('chat:message', onChatMessage);
    socket.on('chat:reaction', onReaction);
    socket.on('player:connection', onPlayerConnection);
    socket.on('disconnect', onDisconnect);
    socket.on('connect', onReconnect);

    return () => {
      socket.off('game:started', onGameStarted);
      socket.off('game:state', onGameState);
      socket.off('game:over', onGameOver);
      socket.off('game:draw_offered', onDrawOffered);
      socket.off('game:draw_declined', onDrawDeclined);
      socket.off('game:undone', onGameUndone);
      socket.off('game:rematch_offered', onRematchOffered);
      socket.off('game:rematch_started', onRematchStarted);
      socket.off('chat:message', onChatMessage);
      socket.off('chat:reaction', onReaction);
      socket.off('player:connection', onPlayerConnection);
      socket.off('disconnect', onDisconnect);
      socket.off('connect', onReconnect);
    };
  }, [refreshUser, showToast, syncClocksFromServer]);

  // Smooth local clock countdown between server updates
  useEffect(() => {
    if (!roomState || roomState.status !== 'active') return;
    if (roomState.whiteTimeMs === null || roomState.blackTimeMs === null) return;

    const interval = setInterval(() => {
      const now = Date.now();
      const delta = now - lastSyncRef.current;
      lastSyncRef.current = now;
      if (roomState.turn === 'white') {
        setWhiteClockMs((prev) => (prev !== null ? Math.max(0, prev - delta) : null));
      } else {
        setBlackClockMs((prev) => (prev !== null ? Math.max(0, prev - delta) : null));
      }
    }, 250);

    return () => clearInterval(interval);
  }, [roomState]);

  // Auto-scroll chat
  useEffect(() => {
    if (chatScrollRef.current) {
      chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
    }
  }, [roomState?.messages.length]);

  const handleCreateRoom = () => {
    const cleanName = guestName.trim();
    if (!user && cleanName) {
      localStorage.setItem('chess_arena_guest_name', cleanName);
    }

    setBusyAction('create');
    const socket = getSocket();
    socket.emit(
      'room:create',
      {
        colorPreference: colorPref,
        timeControl,
        playerName: cleanName || user?.username,
        authToken: localStorage.getItem('chess_arena_token') || undefined,
      },
      (res: {
        ok: boolean;
        error?: string;
        roomCode?: string;
        assignedColor?: PlayerSide;
        sessionToken?: string;
        state?: MultiplayerGameState;
      }) => {
        setBusyAction(null);
        if (!res?.ok || !res.state || !res.roomCode || !res.assignedColor) {
          showToast(res?.error || 'Could not create room', 'error');
          return;
        }
        if (res.sessionToken) {
          sessionStorage.setItem(`chess_arena_room_${res.roomCode}`, res.sessionToken);
        }
        setMySide(res.assignedColor);
        setOrientation(res.assignedColor);
        setRoomState(res.state);
        syncClocksFromServer(res.state);
        navigate(`/play/friend/${res.roomCode}`, { replace: true });
        showToast(`Room ${res.roomCode} created!`, 'success');
      }
    );
  };

  const handleJoinRoom = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const code = joinCode.trim().toUpperCase();
    if (code.length !== 6) {
      setJoinError('Please enter a valid 6-character room code.');
      return;
    }
    setJoinError('');
    setBusyAction('join');

    try {
      const check = await api.checkRoom(code);
      if (!check.valid) {
        setBusyAction(null);
        setJoinError(check.error || 'Unable to join room.');
        return;
      }
    } catch (err) {
      setBusyAction(null);
      setJoinError(err instanceof Error ? err.message : 'Room not found.');
      return;
    }

    const cleanName = guestName.trim();
    if (!user && cleanName) {
      localStorage.setItem('chess_arena_guest_name', cleanName);
    }

    const savedToken = sessionStorage.getItem(`chess_arena_room_${code}`) || undefined;
    const socket = getSocket();
    socket.emit(
      'room:join',
      {
        roomCode: code,
        playerName: cleanName || user?.username,
        sessionToken: savedToken,
        authToken: localStorage.getItem('chess_arena_token') || undefined,
      },
      (res: {
        ok: boolean;
        error?: string;
        roomCode?: string;
        assignedColor?: PlayerSide;
        sessionToken?: string;
        state?: MultiplayerGameState;
      }) => {
        setBusyAction(null);
        if (!res?.ok || !res.state || !res.assignedColor) {
          setJoinError(res?.error || 'Could not join room.');
          return;
        }
        if (res.sessionToken && res.roomCode) {
          sessionStorage.setItem(`chess_arena_room_${res.roomCode}`, res.sessionToken);
        }
        setMySide(res.assignedColor);
        setOrientation(res.assignedColor);
        setRoomState(res.state);
        prevMoveCountRef.current = res.state.moveHistory.length;
        syncClocksFromServer(res.state);
        navigate(`/play/friend/${code}`, { replace: true });
      }
    );
  };

  const handleBoardMove = (
    from: string,
    to: string,
    promotion?: 'q' | 'r' | 'b' | 'n'
  ): boolean => {
    if (!roomState || roomState.status !== 'active') return false;
    if (roomState.turn !== mySide) return false;

    const socket = getSocket();
    socket.emit(
      'game:move',
      { roomCode: roomState.roomCode, from, to, promotion },
      (res: { ok: boolean; error?: string }) => {
        if (!res?.ok && res?.error) {
          showToast(res.error, 'error');
        }
      }
    );
    return true;
  };

  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!roomState || !chatInput.trim()) return;
    const socket = getSocket();
    socket.emit(
      'chat:send',
      { roomCode: roomState.roomCode, message: chatInput.trim() },
      (res: { ok: boolean; error?: string }) => {
        if (res?.ok) {
          setChatInput('');
        } else if (res?.error) {
          showToast(res.error, 'error');
        }
      }
    );
  };

  const copyCode = async () => {
    if (!roomState) return;
    await navigator.clipboard.writeText(roomState.roomCode);
    setCopiedCode(true);
    showToast('Room code copied!', 'success');
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const copyInviteLink = async () => {
    if (!roomState) return;
    const url = `${window.location.origin}/game/${roomState.roomCode}`;
    await navigator.clipboard.writeText(url);
    setCopiedLink(true);
    showToast('Invitation link copied!', 'success');
    setTimeout(() => setCopiedLink(false), 2000);
  };

  // Require sign-in before creating or joining Friend Multiplayer rooms
  if (authLoading) {
    return <LoadingScreen label="Checking your session..." />;
  }

  if (!isAuthenticated) {
    return (
      <Navigate
        to={`/login?reason=friends_auth_required&next=${encodeURIComponent(location.pathname)}`}
        replace
      />
    );
  }

  // Lobby View (Create / Join)
  if (!roomState) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
        <button
          type="button"
          onClick={() => navigate('/play')}
          className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white mb-6 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Play Modes
        </button>

        <div className="grid md:grid-cols-2 gap-6">
          {/* Option A: Create Room */}
          <GlassCard doubleBezel>
            <div className="space-y-6">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-violet-500/20 border border-violet-400/35 flex items-center justify-center text-violet-300">
                  <PlusCircle className="w-6 h-6" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-white">Create Private Room</h2>
                  <p className="text-xs text-slate-400">Host a match & share the room code</p>
                </div>
              </div>

              <div className="space-y-2.5">
                <label className="text-xs font-semibold uppercase tracking-wider text-slate-300 block">
                  Preferred Color
                </label>
                <div className="grid grid-cols-3 gap-2.5">
                  {(
                    [
                      { id: 'white', label: 'White', icon: '♔' },
                      { id: 'random', label: 'Random', icon: 'shuffle' },
                      { id: 'black', label: 'Black', icon: '♚' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setColorPref(opt.id)}
                      className={`py-2.5 px-3 rounded-xl border flex flex-col items-center gap-1 transition-all ${
                        colorPref === opt.id
                          ? 'bg-violet-500/25 border-cyan-400/60 text-white'
                          : 'bg-white/[0.04] border-white/10 text-slate-300 hover:border-white/25'
                      }`}
                    >
                      {opt.icon === 'shuffle' ? (
                        <Shuffle className="w-4 h-4 text-cyan-300" />
                      ) : (
                        <span className="text-lg leading-none">{opt.icon}</span>
                      )}
                      <span className="text-xs font-semibold">{opt.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2.5">
                <label className="text-xs font-semibold uppercase tracking-wider text-slate-300 block">
                  Time Control
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {TIME_CONTROLS.map((tc) => (
                    <button
                      key={tc.key}
                      type="button"
                      onClick={() => setTimeControl(tc.key)}
                      className={`p-2.5 rounded-xl border text-left transition-all ${
                        timeControl === tc.key
                          ? 'bg-cyan-500/20 border-cyan-400/60 text-white'
                          : 'bg-white/[0.04] border-white/10 text-slate-300 hover:border-white/25'
                      }`}
                    >
                      <span className="text-xs font-bold block">{tc.label}</span>
                      <span className="text-[11px] text-slate-400">{tc.subtitle}</span>
                    </button>
                  ))}
                </div>
              </div>

              <GlassButton
                variant="primary"
                size="lg"
                className="w-full"
                disabled={busyAction !== null}
                onClick={handleCreateRoom}
              >
                {busyAction === 'create' ? 'Creating Room...' : 'Create Game'}
              </GlassButton>
            </div>
          </GlassCard>

          {/* Option B: Join Room */}
          <GlassCard doubleBezel>
            <form onSubmit={handleJoinRoom} className="space-y-6 h-full flex flex-col justify-between">
              <div className="space-y-5">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-cyan-500/20 border border-cyan-400/35 flex items-center justify-center text-cyan-300">
                    <UserPlus className="w-6 h-6" />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-white">Join Private Room</h2>
                    <p className="text-xs text-slate-400">
                      Enter a 6-character code shared by your friend
                    </p>
                  </div>
                </div>

                <div className="space-y-2">
                  <label
                    htmlFor="room-code-input"
                    className="text-xs font-semibold uppercase tracking-wider text-slate-300 block"
                  >
                    Enter Room Code
                  </label>
                  <input
                    id="room-code-input"
                    type="text"
                    maxLength={6}
                    value={joinCode}
                    onChange={(e) => {
                      setJoinCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''));
                      setJoinError('');
                    }}
                    placeholder="E.g. K7X9P2"
                    className="glass-input w-full rounded-2xl px-4 py-3.5 text-center font-mono text-2xl tracking-[0.35em] uppercase"
                  />
                  {joinError && (
                    <p className="text-xs text-rose-300 mt-1.5">{joinError}</p>
                  )}
                </div>

                <div className="rounded-2xl bg-white/[0.04] border border-white/10 p-4 text-xs text-slate-300 space-y-1.5">
                  <p className="font-semibold text-white">How Real-Time Multiplayer Works</p>
                  <p className="text-slate-400 leading-relaxed">
                    All moves and clocks are validated on the server. If your browser refreshes mid-game, reopening the same room link automatically reconnects you to your seat.
                  </p>
                </div>
              </div>

              <GlassButton
                type="submit"
                variant="primary"
                size="lg"
                className="w-full"
                disabled={busyAction !== null || joinCode.length !== 6}
              >
                {busyAction === 'join' ? 'Joining Room...' : 'Join Game'}
              </GlassButton>
            </form>
          </GlassCard>
        </div>

        {/* Independent Board & Piece Customization Before Match */}
        <GlassCard className="mt-6 p-5 sm:p-6 border border-white/12 space-y-4">
          <div>
            <h2 className="text-lg font-bold text-white">Customize Your Chessboard</h2>
            <p className="text-xs text-slate-400">
              In multiplayer, each player independently selects their own board and piece colors.
            </p>
          </div>
          <BoardCustomizer compact />
        </GlassCard>
      </div>
    );
  }

  // Waiting Room View
  if (roomState.status === 'waiting') {
    const shareUrl = `${window.location.origin}/game/${roomState.roomCode}`;
    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
        <GlassCard doubleBezel>
          <div className="text-center space-y-6 py-4">
            <div className="relative w-20 h-20 mx-auto flex items-center justify-center">
              <div className="absolute inset-0 rounded-full border-2 border-cyan-400/30 animate-ping" />
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-violet-500/30 to-cyan-500/30 border border-white/20 flex items-center justify-center text-cyan-300">
                <Users className="w-8 h-8" />
              </div>
            </div>

            <div>
              <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-400/30 text-xs font-semibold text-amber-200 mb-3">
                <span className="w-2 h-2 rounded-full bg-amber-300 animate-pulse" />
                Waiting for Opponent
              </span>
              <h1 className="text-2xl sm:text-3xl font-bold text-white">
                Share Your Room Code
              </h1>
              <p className="text-sm text-slate-300 mt-1">
                You are assigned <span className="font-semibold capitalize text-cyan-300">{mySide}</span>. The match starts automatically once your friend joins.
              </p>
            </div>

            {/* Room Code Box */}
            <div className="glass-panel rounded-2xl p-5 border border-white/15 space-y-4">
              <div className="font-mono text-3xl sm:text-4xl font-bold tracking-[0.35em] text-white">
                {roomState.roomCode}
              </div>

              <div className="flex flex-wrap justify-center gap-3">
                <GlassButton
                  variant="primary"
                  size="sm"
                  icon={copiedCode ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  onClick={copyCode}
                >
                  {copiedCode ? 'Copied Code' : 'Copy Code'}
                </GlassButton>
                <GlassButton
                  variant="secondary"
                  size="sm"
                  icon={copiedLink ? <Check className="w-4 h-4" /> : <LinkIcon className="w-4 h-4" />}
                  onClick={copyInviteLink}
                >
                  {copiedLink ? 'Copied Link' : 'Copy Invite Link'}
                </GlassButton>
              </div>

              <p className="text-[11px] font-mono text-slate-400 break-all">{shareUrl}</p>
            </div>

            <button
              type="button"
              onClick={() => {
                setRoomState(null);
                navigate('/play/friend', { replace: true });
              }}
              className="text-xs text-slate-400 hover:text-white transition-colors"
            >
              Cancel and return to lobby
            </button>
          </div>
        </GlassCard>
      </div>
    );
  }

  // Active or Completed Multiplayer Board
  const captured = getCapturedPieces(roomState.fen);
  const lastMoveObj =
    roomState.moveHistory.length > 0
      ? {
          from: roomState.moveHistory[roomState.moveHistory.length - 1].from,
          to: roomState.moveHistory[roomState.moveHistory.length - 1].to,
        }
      : null;

  const topSide: PlayerSide = orientation === 'white' ? 'black' : 'white';
  const bottomSide: PlayerSide = orientation;

  const renderSeatCard = (side: PlayerSide) => {
    const info = side === 'white' ? roomState.white : roomState.black;
    const clock = side === 'white' ? whiteClockMs : blackClockMs;
    const capPieces = side === 'white' ? captured.capturedByWhite : captured.capturedByBlack;
    const adv =
      side === 'white'
        ? Math.max(0, captured.whiteAdvantage)
        : Math.max(0, -captured.whiteAdvantage);

    return (
      <div className="relative">
        {renderSeatCardWithReaction(side, info, clock, capPieces, adv)}
      </div>
    );
  };

  const renderSeatCardWithReaction = (
    side: PlayerSide,
    info: MultiplayerGameState['white'],
    clock: number | null,
    capPieces: string[],
    adv: number
  ) => {
    const react = activeReaction[side];
    return (
      <>
        <PlayerCard
          name={info?.name || 'Opponent'}
          rating={info?.rating ?? 1200}
          avatarId={info?.profilePicture}
          side={side}
          isTurn={roomState.status === 'active' && roomState.turn === side}
          timeMs={clock}
          capturedPieces={capPieces}
          materialAdvantage={adv}
          connected={info?.connected}
          subtitle={side === mySide ? 'You' : 'Opponent'}
        />
        {react && (
          <motion.span
            key={react.key}
            initial={{ opacity: 0, scale: 0.6, y: 6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="absolute -top-3 right-3 px-2.5 py-1 rounded-full glass-panel border border-cyan-400/50 text-sm font-bold shadow-lg z-30"
          >
            {react.reaction}
          </motion.span>
        )}
      </>
    );
  };

  const durationSeconds = roomState.startedAt
    ? Math.max(1, Math.round((Date.now() - roomState.startedAt) / 1000))
    : 0;

  const myOutcome: 'win' | 'loss' | 'draw' =
    roomState.winner === 'draw'
      ? 'draw'
      : roomState.winner === mySide
        ? 'win'
        : 'loss';

  const iRequestedRematch = roomState.rematchRequestedBy[mySide];
  const oppSide: PlayerSide = mySide === 'white' ? 'black' : 'white';
  const opponentRequestedRematch = roomState.rematchRequestedBy[oppSide];

  const rematchLabel = iRequestedRematch
    ? 'Waiting for Opponent...'
    : opponentRequestedRematch
      ? 'Accept Rematch'
      : 'Offer Rematch';

  const mySeat = mySide === 'white' ? roomState.white : roomState.black;
  const myUndosLeft = mySeat?.undosRemaining ?? 3;
  const canUndoNow =
    roomState.status === 'active' &&
    myUndosLeft > 0 &&
    roomState.moveHistory.length > 0 &&
    (roomState.turn !== mySide || roomState.moveHistory.length >= 2);

  const handleUndoClick = () => {
    if (!canUndoNow) return;
    getSocket().emit(
      'game:undo',
      { roomCode: roomState.roomCode },
      (res: { ok: boolean; error?: string; undosRemaining?: number }) => {
        if (!res?.ok) {
          showToast(res?.error || 'Could not undo move', 'error');
        } else {
          const left = res.undosRemaining ?? 0;
          showToast(
            'Move undone',
            'info',
            left === 1 ? '1 undo remaining in this match.' : `${left} undos remaining in this match.`
          );
        }
      }
    );
  };

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 py-4 sm:py-6">
      {/* Connection Interrupted Banner */}
      {isReconnecting && (
        <div className="mb-4 rounded-2xl bg-amber-500/20 border border-amber-400/45 px-4 py-2.5 flex items-center justify-center gap-2 text-xs sm:text-sm font-semibold text-amber-100">
          <span className="w-2 h-2 rounded-full bg-amber-300 animate-ping" />
          <span>Connection interrupted — Attempting to reconnect...</span>
        </div>
      )}

      {/* Game-Start Countdown Overlay */}
      {countdown !== null && (
        <div className="fixed inset-0 z-[75] pointer-events-none flex items-center justify-center bg-slate-950/35 backdrop-blur-sm">
          <motion.div
            key={countdown}
            initial={{ scale: 0.6, opacity: 0 }}
            animate={{ scale: 1.1, opacity: 1 }}
            exit={{ scale: 1.3, opacity: 0 }}
            className="text-7xl sm:text-8xl font-display font-bold bg-gradient-to-br from-cyan-300 via-white to-violet-400 bg-clip-text text-transparent drop-shadow-[0_0_32px_rgba(56,189,248,0.65)]"
          >
            {countdown}
          </motion.div>
        </div>
      )}

      {/* Top Bar: Both Player Cards */}
      <div className="grid sm:grid-cols-2 gap-3 mb-4">
        {renderSeatCard(topSide)}
        {renderSeatCard(bottomSide)}
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Center: Chessboard & Bottom Controls */}
        <div className="lg:col-span-7 space-y-4">
          <ChessBoard
            fen={roomState.fen}
            orientation={orientation}
            interactive={roomState.status === 'active' && roomState.turn === mySide}
            allowedColor={mySide === 'white' ? 'w' : 'b'}
            lastMove={lastMoveObj}
            onMove={handleBoardMove}
          />

          {/* Bottom Controls Bar */}
          <GlassCard className="p-3.5 flex flex-wrap items-center justify-between gap-2.5 border border-white/10">
            <div className="flex flex-wrap items-center gap-2">
              <GlassButton
                variant="secondary"
                size="sm"
                disabled={!canUndoNow}
                icon={<Undo2 className="w-3.5 h-3.5" />}
                onClick={handleUndoClick}
                title={myUndosLeft > 0 ? `${myUndosLeft} undos left in this match` : 'No undos left'}
              >
                Undo ({myUndosLeft})
              </GlassButton>
              <GlassButton
                variant="danger"
                size="sm"
                disabled={roomState.status !== 'active'}
                icon={<Flag className="w-3.5 h-3.5" />}
                onClick={() => setConfirmResign(true)}
              >
                Resign
              </GlassButton>
              <GlassButton
                variant="secondary"
                size="sm"
                disabled={roomState.status !== 'active' || roomState.drawOfferFrom === mySide}
                icon={<Handshake className="w-3.5 h-3.5" />}
                onClick={() => {
                  getSocket().emit('game:draw_offer', { roomCode: roomState.roomCode });
                  showToast('Draw offer sent.', 'info');
                }}
              >
                {roomState.drawOfferFrom === mySide ? 'Draw Offered' : 'Offer Draw'}
              </GlassButton>
            </div>

            <div className="flex items-center gap-2">
              <GlassButton
                variant="secondary"
                size="sm"
                icon={<RefreshCw className="w-3.5 h-3.5" />}
                onClick={() => setOrientation((o) => (o === 'white' ? 'black' : 'white'))}
              >
                Flip Board
              </GlassButton>
              <GlassButton
                variant="secondary"
                size="sm"
                icon={
                  soundEnabled ? (
                    <Volume2 className="w-3.5 h-3.5" />
                  ) : (
                    <VolumeX className="w-3.5 h-3.5" />
                  )
                }
                onClick={toggleSound}
              >
                {soundEnabled ? 'Sound On' : 'Muted'}
              </GlassButton>
            </div>
          </GlassCard>
        </div>

        {/* Right: Game Status, Move History, Friend Chat */}
        <div className="lg:col-span-5 space-y-4">
          {/* Status & Draw Offer Banner */}
          <GlassCard className="p-4 border border-white/10 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-slate-400 uppercase tracking-wider">
                  Room {roomState.roomCode}
                </p>
                <p className="text-sm font-bold text-white mt-0.5">
                  {roomState.status === 'completed'
                    ? `Match Over (${roomState.resultReason})`
                    : roomState.turn === mySide
                      ? 'Your Turn to Move'
                      : "Opponent's Turn"}
                </p>
              </div>
              {roomState.inCheck && roomState.status === 'active' && (
                <span className="px-3 py-1 rounded-full bg-rose-500/20 border border-rose-400/40 text-xs font-bold text-rose-200 animate-pulse">
                  CHECK
                </span>
              )}
            </div>

            {roomState.drawOfferFrom && roomState.drawOfferFrom !== mySide && roomState.status === 'active' && (
              <div className="rounded-xl bg-sky-500/15 border border-sky-400/35 p-3 flex items-center justify-between gap-3">
                <span className="text-xs font-medium text-sky-100">
                  Opponent offered a draw
                </span>
                <div className="flex items-center gap-2">
                  <GlassButton
                    variant="primary"
                    size="sm"
                    onClick={() =>
                      getSocket().emit('game:draw_respond', {
                        roomCode: roomState.roomCode,
                        accept: true,
                      })
                    }
                  >
                    Accept
                  </GlassButton>
                  <GlassButton
                    variant="secondary"
                    size="sm"
                    onClick={() =>
                      getSocket().emit('game:draw_respond', {
                        roomCode: roomState.roomCode,
                        accept: false,
                      })
                    }
                  >
                    Decline
                  </GlassButton>
                </div>
              </div>
            )}

            {roomState.status === 'completed' && resultDismissed && (
              <div className="space-y-2.5 pt-1">
                {roomState.moveHistory.length > 0 && (() => {
                  const finalMove = roomState.moveHistory[roomState.moveHistory.length - 1];
                  return (
                    <div className="rounded-xl bg-cyan-500/10 border border-cyan-400/25 px-3 py-2 text-xs text-cyan-100 flex items-center justify-between">
                      <span className="text-slate-300">Last move</span>
                      <span className="font-mono font-bold">
                        {finalMove.san} ({finalMove.from} → {finalMove.to})
                      </span>
                    </div>
                  );
                })()}
                <div className="flex flex-col sm:flex-row gap-2">
                  <GlassButton
                    variant="primary"
                    size="sm"
                    className="flex-1"
                    disabled={iRequestedRematch}
                    onClick={() =>
                      getSocket().emit('game:rematch_request', { roomCode: roomState.roomCode })
                    }
                  >
                    {rematchLabel}
                  </GlassButton>
                  <GlassButton
                    variant="secondary"
                    size="sm"
                    className="flex-1"
                    onClick={() => setResultDismissed(false)}
                  >
                    Show Result
                  </GlassButton>
                </div>
              </div>
            )}
          </GlassCard>

          <MoveHistory moves={roomState.moveHistory} maxHeightClass="max-h-[200px]" />

          {/* Friend Chat */}
          <GlassCard className="p-4 border border-white/10 flex flex-col">
            <div className="flex items-center gap-2 text-sm font-semibold text-white mb-3">
              <MessageSquare className="w-4 h-4 text-cyan-300" />
              <span>Match Chat</span>
            </div>

            <div
              ref={chatScrollRef}
              className="h-44 overflow-y-auto space-y-2 pr-1 mb-3"
            >
              {roomState.messages.length === 0 ? (
                <div className="h-full flex items-center justify-center text-xs text-slate-400 text-center">
                  Say hello to your opponent!
                </div>
              ) : (
                roomState.messages.map((msg) => {
                  const isMine = msg.senderSide === mySide;
                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                    >
                      <div className="flex items-center gap-1.5 text-[10px] text-slate-400 mb-0.5 px-1">
                        <span className="font-semibold text-slate-300">{msg.senderName}</span>
                        <span>
                          {new Date(msg.createdAt).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>
                      <div
                        className={`px-3 py-1.5 rounded-2xl text-xs max-w-[85%] break-words ${
                          isMine
                            ? 'bg-violet-500/30 border border-violet-400/40 text-white'
                            : 'bg-white/[0.07] border border-white/10 text-slate-200'
                        }`}
                      >
                        {msg.message}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Quick Messages & Reactions */}
            <div className="space-y-2 mb-3">
              <div className="flex flex-wrap gap-1.5">
                {QUICK_MESSAGES.map((qm) => (
                  <button
                    key={qm}
                    type="button"
                    onClick={() =>
                      getSocket().emit('chat:send', {
                        roomCode: roomState.roomCode,
                        message: qm,
                      })
                    }
                    className="px-2.5 py-1 rounded-full bg-white/[0.05] hover:bg-violet-500/25 border border-white/10 hover:border-violet-400/40 text-[10px] font-medium text-slate-200 transition-colors"
                  >
                    {qm}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-1.5">
                {REACTIONS.map((react) => (
                  <button
                    key={react}
                    type="button"
                    onClick={() =>
                      getSocket().emit('chat:reaction', {
                        roomCode: roomState.roomCode,
                        reaction: react,
                      })
                    }
                    className="px-2.5 py-1 rounded-full bg-white/[0.06] hover:bg-cyan-500/25 border border-white/10 hover:border-cyan-400/40 text-xs font-semibold text-white transition-all hover:scale-105"
                  >
                    {react}
                  </button>
                ))}
              </div>
            </div>

            <form onSubmit={handleSendChat} className="flex items-center gap-2">
              <input
                type="text"
                maxLength={300}
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Type a message..."
                className="glass-input flex-1 rounded-full px-3.5 py-2 text-xs"
              />
              <button
                type="submit"
                disabled={!chatInput.trim()}
                className="p-2 rounded-full btn-primary-glow text-white disabled:opacity-40"
                aria-label="Send message"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          </GlassCard>
        </div>
      </div>

      <ConfirmModal
        open={confirmResign}
        title="Resign Match?"
        description="Are you sure you want to resign? Your opponent will be awarded the win."
        confirmLabel="Resign"
        danger
        onCancel={() => setConfirmResign(false)}
        onConfirm={() => {
          setConfirmResign(false);
          getSocket().emit('game:resign', { roomCode: roomState.roomCode });
        }}
      />

      <GameResultModal
        open={roomState.status === 'completed' && !resultDismissed}
        outcome={myOutcome}
        reason={roomState.resultReason || 'completed'}
        totalMoves={roomState.moveHistory.length}
        durationSeconds={durationSeconds}
        primaryLabel={rematchLabel}
        primaryDisabled={iRequestedRematch}
        onPrimaryAction={() =>
          getSocket().emit('game:rematch_request', { roomCode: roomState.roomCode })
        }
        onBackHome={() => {
          setResultDismissed(true);
          navigate('/');
        }}
        onClose={() => setResultDismissed(true)}
      />
    </div>
  );
};
