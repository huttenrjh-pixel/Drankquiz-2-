import React, { useState, useEffect } from 'react';
import CreateQuiz from './components/CreateQuiz';
import HostGame from './components/HostGame';
import PlayerGame from './components/PlayerGame';
import QuizLibrary from './components/QuizLibrary';
import { Quiz } from './types';
import { SAMPLE_QUIZ } from './constants';

function App() {
  const [view, setView] = useState<'HOME' | 'CREATE' | 'HOST_LOBBY' | 'JOIN_LOBBY' | 'LIBRARY'>('HOME');
  const [activeQuiz, setActiveQuiz] = useState<Quiz | null>(null);
  const [roomCode, setRoomCode] = useState('');
  const [channel, setChannel] = useState<BroadcastChannel | null>(null);
  const [savedQuizzes, setSavedQuizzes] = useState<Quiz[]>([]);

  // Load quizzes from LocalStorage on mount
  useEffect(() => {
    const stored = localStorage.getItem('quizparty_library');
    if (stored) {
      try {
        setSavedQuizzes(JSON.parse(stored));
      } catch (e) {
        console.error("Failed to load quizzes", e);
      }
    }
  }, []);

  // Check for URL parameters on load (Join Link)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const codeParam = params.get('room');
    if (codeParam) {
      joinGame(codeParam);
      // Clean URL without reloading
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }, []);

  const saveQuizToLibrary = (quiz: Quiz) => {
    const exists = savedQuizzes.find(q => q.id === quiz.id);
    let newLibrary = savedQuizzes;
    
    if (!exists) {
      newLibrary = [quiz, ...savedQuizzes];
    } else {
      // Update existing
      newLibrary = savedQuizzes.map(q => q.id === quiz.id ? quiz : q);
    }

    setSavedQuizzes(newLibrary);
    localStorage.setItem('quizparty_library', JSON.stringify(newLibrary));
  };

  const deleteQuiz = (id: string) => {
    const newLibrary = savedQuizzes.filter(q => q.id !== id);
    setSavedQuizzes(newLibrary);
    localStorage.setItem('quizparty_library', JSON.stringify(newLibrary));
  };

  const startHosting = (quiz: Quiz) => {
    // Auto-save when starting a new quiz created by user
    if (quiz.id !== 'demo') {
       saveQuizToLibrary(quiz);
    }

    const code = Math.floor(1000 + Math.random() * 9000).toString();
    const ch = new BroadcastChannel(`quiz_${code}`);
    setRoomCode(code);
    setActiveQuiz(quiz);
    setChannel(ch);
    setView('HOST_LOBBY');
  };

  const joinGame = (code: string) => {
    const ch = new BroadcastChannel(`quiz_${code}`);
    setRoomCode(code);
    setChannel(ch);
    setView('JOIN_LOBBY');
  };

  const reset = () => {
    if (channel) channel.close();
    setChannel(null);
    setActiveQuiz(null);
    setRoomCode('');
    setView('HOME');
  };

  const toggleFullScreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(err => {
        console.error(`Error attempting to enable full-screen mode: ${err.message} (${err.name})`);
      });
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen();
      }
    }
  };

  const renderContent = () => {
    if (view === 'CREATE') {
      return <CreateQuiz onQuizCreated={startHosting} onCancel={() => setView('HOME')} />;
    }

    if (view === 'LIBRARY') {
      return (
        <QuizLibrary 
          quizzes={savedQuizzes} 
          onPlay={startHosting} 
          onDelete={deleteQuiz} 
          onBack={() => setView('HOME')} 
        />
      );
    }

    if (view === 'HOST_LOBBY' && activeQuiz && channel) {
      return <HostGame quiz={activeQuiz} roomCode={roomCode} channel={channel} onExit={reset} />;
    }

    if (view === 'JOIN_LOBBY' && channel) {
      return <PlayerGame roomCode={roomCode} channel={channel} onLeave={reset} />;
    }

    // Home View
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-4 bg-gradient-to-br from-red-900 via-orange-800 to-red-950 text-white overflow-hidden relative w-full">
        {/* Background Decorations */}
        <div className="absolute top-10 left-10 w-32 h-32 bg-yellow-500 rounded-full mix-blend-overlay filter blur-xl opacity-50 animate-float"></div>
        <div className="absolute top-10 right-10 w-32 h-32 bg-orange-500 rounded-full mix-blend-overlay filter blur-xl opacity-50 animate-float" style={{animationDelay: '1s'}}></div>
        <div className="absolute -bottom-8 left-20 w-56 h-56 bg-red-600 rounded-full mix-blend-overlay filter blur-xl opacity-50 animate-float" style={{animationDelay: '2s'}}></div>

        <div className="z-10 text-center w-full max-w-md">
          <h1 className="text-6xl font-black mb-2 tracking-tight drop-shadow-lg">QuizParty<span className="text-yellow-400">.AI</span></h1>
          <p className="text-xl text-orange-200 mb-12">De leukste quiz game voor vrienden</p>

          <div className="bg-red-950/40 backdrop-blur-lg p-8 rounded-3xl border border-red-500/30 shadow-2xl">
            
            {/* Join Section */}
            <div className="mb-8">
              <input
                type="text"
                maxLength={4}
                placeholder="PIN"
                className="w-full bg-white text-red-900 text-center text-3xl font-black tracking-widest p-4 rounded-xl focus:outline-none focus:ring-4 focus:ring-yellow-500 mb-4 placeholder:text-slate-300"
                id="pin-input"
              />
              <button 
                onClick={() => {
                  const val = (document.getElementById('pin-input') as HTMLInputElement).value;
                  if (val.length === 4) joinGame(val);
                }}
                className="w-full bg-red-800 hover:bg-red-700 text-white font-bold py-4 rounded-xl transition-all shadow-lg border-b-4 border-red-950"
              >
                Deelnemen
              </button>
            </div>

            <div className="flex items-center gap-4 mb-6">
               <div className="h-px bg-white/20 flex-1"></div>
               <span className="text-sm text-white/50 uppercase font-bold">Of</span>
               <div className="h-px bg-white/20 flex-1"></div>
            </div>

            {/* Host Section */}
            <div className="space-y-3">
              <button 
                onClick={() => setView('CREATE')}
                className="w-full bg-gradient-to-r from-yellow-500 to-orange-600 hover:from-yellow-400 hover:to-orange-500 text-red-950 font-bold py-4 rounded-xl transition-all shadow-lg border-b-4 border-orange-800 flex items-center justify-center gap-2"
              >
                <span>⚡</span> Maak een Quiz
              </button>
              
              <button 
                onClick={() => setView('LIBRARY')}
                className="w-full bg-red-900 hover:bg-red-800 text-red-100 font-bold py-4 rounded-xl transition-all shadow-lg border-b-4 border-red-950 flex items-center justify-center gap-2"
              >
                <span>📚</span> Mijn Bibliotheek
              </button>
            </div>

            <div className="mt-6 pt-4 border-t border-white/10">
              <button 
                onClick={() => startHosting(SAMPLE_QUIZ)}
                className="text-orange-200 hover:text-white text-sm font-semibold"
              >
                Speel Demo Quiz
              </button>
            </div>
          </div>

          <div className="mt-8 text-xs text-white/40 max-w-xs mx-auto">
             <p>💡 <strong>Tip:</strong> Klik op het icoon rechtsboven voor volledig scherm.</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-full h-full">
      {/* Global Fullscreen Toggle */}
      <button 
        onClick={toggleFullScreen}
        className="fixed top-4 right-4 z-50 bg-black/50 hover:bg-black/80 text-white p-3 rounded-full backdrop-blur-sm transition-all"
        title="Volledig Scherm"
      >
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6">
          <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 3.75v4.5m0-4.5h4.5m-4.5 0L9 9M3.75 20.25v-4.5m0 4.5h4.5m-4.5 0L9 15M20.25 3.75h-4.5m4.5 0v4.5m0-4.5L15 9m5.25 11.25h-4.5m4.5 0v-4.5m0 4.5L15 15" />
        </svg>
      </button>

      {renderContent()}
    </div>
  );
}

export default App;