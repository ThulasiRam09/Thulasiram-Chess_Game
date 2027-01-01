import React from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { ArenaBackground } from './components/Effects/ArenaBackground';
import { ErrorBoundary } from './components/Effects/ErrorBoundary';
import { Navbar } from './components/Navbar/Navbar';
import { SettingsModal } from './components/Modal/SettingsModal';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { SettingsProvider } from './context/SettingsContext';
import { ExitGuardProvider } from './context/ExitGuardContext';
import { HomePage } from './pages/Home/HomePage';
import { PlayPage } from './pages/Play/PlayPage';
import { ComputerGamePage } from './pages/ComputerGame/ComputerGamePage';
import { FriendGamePage } from './pages/FriendGame/FriendGamePage';
import { ProfilePage } from './pages/Profile/ProfilePage';
import { LeaderboardPage } from './pages/Leaderboard/LeaderboardPage';
import { LearnPage } from './pages/Learn/LearnPage';
import { LoginPage } from './pages/Login/LoginPage';
import { RegisterPage } from './pages/Register/RegisterPage';
import { OAuthCallbackPage } from './pages/OAuthCallback/OAuthCallbackPage';
import { NotFoundPage } from './pages/NotFound/NotFoundPage';

export function App() {
  return (
    <ErrorBoundary>
      <SettingsProvider>
        <ToastProvider>
          <AuthProvider>
            <BrowserRouter>
              <ExitGuardProvider>
                <div className="min-h-[100dvh] flex flex-col relative text-slate-100">
                  <ArenaBackground />
                  <Navbar />
                  <SettingsModal />

                  <main className="flex-1">
                    <Routes>
                      <Route path="/" element={<HomePage />} />
                      <Route path="/dashboard" element={<HomePage />} />
                      <Route path="/play" element={<PlayPage />} />
                      <Route path="/play/computer" element={<ComputerGamePage />} />
                      <Route path="/play/friend" element={<FriendGamePage />} />
                      <Route path="/play/friend/:roomCode" element={<FriendGamePage />} />
                      <Route path="/game/:roomCode" element={<FriendGamePage />} />
                      <Route path="/profile" element={<ProfilePage />} />
                      <Route path="/leaderboard" element={<LeaderboardPage />} />
                      <Route path="/learn" element={<LearnPage />} />
                      <Route path="/login" element={<LoginPage />} />
                      <Route path="/register" element={<RegisterPage />} />
                      <Route path="/auth/oauth2/callback" element={<OAuthCallbackPage />} />
                      <Route path="*" element={<NotFoundPage />} />
                    </Routes>
                  </main>

                  <footer className="mt-12 border-t border-white/[0.08] py-6 px-4 text-center text-xs text-slate-400">
                    <p>
                      <span className="font-semibold text-slate-200">CHESS ARENA</span> — Think Ahead. Play Smart.
                    </p>
                  </footer>
                </div>
              </ExitGuardProvider>
            </BrowserRouter>
          </AuthProvider>
        </ToastProvider>
      </SettingsProvider>
    </ErrorBoundary>
  );
}

export default App;
