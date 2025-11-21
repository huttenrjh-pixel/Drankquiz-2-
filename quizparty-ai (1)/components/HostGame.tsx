import React, { useEffect, useState, useRef } from 'react';
import { Quiz, Player, GamePhase, GameEvent, QuestionType } from '../types';

interface HostGameProps {
  quiz: Quiz;
  roomCode: string;
  channel: BroadcastChannel;
  onExit: () => void;
}

const HostGame: React.FC<HostGameProps> = ({ quiz, roomCode, channel, onExit }) => {
  const [players, setPlayers] = useState<Player[]>([]);
  const [phase, setPhase] = useState<GamePhase>(GamePhase.LOBBY);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [timer, setTimer] = useState(0);
  const [answersReceived, setAnswersReceived] = useState<number>(0);
  const [copied, setCopied] = useState(false);
  const [answeredPlayerIds, setAnsweredPlayerIds] = useState<Set<string>>(new Set());
  
  // For Random Player Roulette
  const [rouletteName, setRouletteName] = useState<string>("???");
  const [randomWinnerId, setRandomWinnerId] = useState<string | null>(null);

  // Listen for incoming messages from players
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      const data = event.data as GameEvent;
      if (data.type === 'PLAYER_JOIN') {
        setPlayers(prev => {
          if (prev.find(p => p.id === data.payload.id)) return prev;
          return [...prev, data.payload];
        });
      } else if (data.type === 'SUBMIT_ANSWER') {
        handleAnswerSubmission(data.payload.playerId, data.payload.answerId, data.payload.timeRemaining);
      }
    };

    channel.addEventListener('message', handleMessage);
    return () => channel.removeEventListener('message', handleMessage);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [channel, phase, currentQuestionIndex]);

  const handleAnswerSubmission = (playerId: string, answerId: string | undefined, timeRemaining: number) => {
     // Prevent double submissions handling logic
     if (answeredPlayerIds.has(playerId)) return;
     
     setAnswersReceived(prev => prev + 1);
     setAnsweredPlayerIds(prev => new Set(prev).add(playerId));
     
     const question = quiz.questions[currentQuestionIndex];
     
     // Logic: If wrong, add sips. If correct, add 0.
     if (question.type === QuestionType.MULTIPLE_CHOICE) {
        const correctOption = question.options?.find(o => o.isCorrect);
        const isCorrect = correctOption && answerId === correctOption.id;

        if (!isCorrect) {
            // Wrong answer = Penalty Sips
            setPlayers(prev => prev.map(p => 
                p.id === playerId ? { ...p, score: p.score + question.sips } : p
            ));
        }
     } else if (question.type === QuestionType.OPEN_TASK) {
        // Open Task: If they click "DONE", they are safe (0 sips).
        // If they don't click in time (handled in timer), they get sips.
        // So here, no penalty.
     }
  };

  // Timer Logic
  useEffect(() => {
    if (phase === GamePhase.ANSWERING) {
      if (timer > 0) {
        const interval = setInterval(() => setTimer(t => t - 1), 1000);
        
        // Check if all players answered (only for non-random questions)
        if (quiz.questions[currentQuestionIndex].type !== QuestionType.RANDOM_PLAYER && players.length > 0 && answersReceived >= players.length) {
           // Allow a small buffer then show leaderboard
           // clearing interval happens in cleanup
        }
        return () => clearInterval(interval);
      } else {
        // Time's up
        handleTimeUp();
      }
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timer, phase, answersReceived, players.length]);

  // Separate effect to trigger leaderboard when everyone answered
  useEffect(() => {
      if (phase === GamePhase.ANSWERING && players.length > 0 && answersReceived >= players.length && quiz.questions[currentQuestionIndex].type !== QuestionType.RANDOM_PLAYER) {
          const timeout = setTimeout(handleTimeUp, 1000);
          return () => clearTimeout(timeout);
      }
  }, [answersReceived, phase, players.length]);

  const handleTimeUp = () => {
      // Apply penalties to those who didn't answer
      const question = quiz.questions[currentQuestionIndex];
      
      if (question.type !== QuestionType.RANDOM_PLAYER) {
          setPlayers(prev => prev.map(p => {
              if (!answeredPlayerIds.has(p.id)) {
                  // Did not answer in time = Penalty
                  return { ...p, score: p.score + question.sips };
              }
              return p;
          }));
      }

      showLeaderboard();
  };

  const startGame = () => {
    setPhase(GamePhase.QUESTION_INTRO);
    setCurrentQuestionIndex(0);
    channel.postMessage({ type: 'START_GAME', payload: quiz });
    startQuestionCycle(0);
  };

  const startQuestionCycle = (index: number) => {
    const question = quiz.questions[index];
    setPhase(GamePhase.QUESTION_INTRO);
    setAnswersReceived(0);
    setAnsweredPlayerIds(new Set());
    setRandomWinnerId(null);
    setRouletteName("???");
    
    // Determine random "loser" (who gets the sips)
    let winnerId: string | undefined = undefined;
    if (question.type === QuestionType.RANDOM_PLAYER && players.length > 0) {
       const randomIdx = Math.floor(Math.random() * players.length);
       winnerId = players[randomIdx].id;
       setRandomWinnerId(winnerId);
    }

    // Show Intro for 4 seconds
    setTimeout(() => {
      setPhase(GamePhase.ANSWERING);
      setTimer(question.timeLimit);
      channel.postMessage({ 
        type: 'NEXT_QUESTION', 
        payload: { 
            question, 
            index, 
            total: quiz.questions.length,
            randomWinnerId: winnerId 
        } 
      });
      
      if (question.type === QuestionType.RANDOM_PLAYER && winnerId) {
          startRouletteAnimation(winnerId, question.timeLimit, question.sips);
      }

    }, 4000);
  };

  const startRouletteAnimation = (winnerId: string, durationSec: number, sips: number) => {
      let intervalMs = 100;
      const endTime = Date.now() + (durationSec * 1000);
      
      const cycle = () => {
          const now = Date.now();
          if (now >= endTime) {
             // End animation
             const winner = players.find(p => p.id === winnerId);
             if (winner) setRouletteName(winner.name);
             
             // Award penalties (Sips) to the selected person
             setPlayers(prev => prev.map(p => 
                 p.id === winnerId ? { ...p, score: p.score + sips } : p
             ));
          } else {
              // Next name
              const rand = Math.floor(Math.random() * players.length);
              setRouletteName(players[rand].name);
              
              // Slow down as we get closer
              if (endTime - now < 2000) intervalMs = 300;
              if (endTime - now < 1000) intervalMs = 600;
              
              setTimeout(cycle, intervalMs);
          }
      };
      cycle();
  };

  const showLeaderboard = () => {
    setPhase(GamePhase.LEADERBOARD);
    // Note: PlayerGame handles sorting logic for rank, but we send updated players here
    channel.postMessage({ type: 'SHOW_LEADERBOARD', payload: players });
  };

  const nextQuestion = () => {
    if (currentQuestionIndex + 1 < quiz.questions.length) {
      setCurrentQuestionIndex(prev => prev + 1);
      startQuestionCycle(currentQuestionIndex + 1);
    } else {
      setPhase(GamePhase.FINAL_RESULTS);
      channel.postMessage({ type: 'END_GAME', payload: players });
    }
  };
  
  const copyLink = () => {
      const url = `${window.location.origin}${window.location.pathname}?room=${roomCode}`;
      navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
  };

  // --- RENDER ---

  if (phase === GamePhase.LOBBY) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen p-6 bg-red-900">
        <div className="bg-white text-black px-8 py-4 rounded-xl mb-8 shadow-2xl transform -rotate-2 border-4 border-yellow-500">
          <span className="text-xl font-bold block text-center text-red-900">Jouw Game PIN</span>
          <span className="text-7xl font-black tracking-widest">{roomCode}</span>
        </div>
        
        <button 
          onClick={copyLink}
          className="mb-8 px-6 py-2 rounded-lg bg-red-950/50 hover:bg-red-950 text-yellow-400 border border-yellow-500/30 font-bold text-sm flex items-center gap-2 transition-colors"
        >
            {copied ? '✅ Link Gekopieerd!' : '🔗 Kopieer Link'}
        </button>
        
        <div className="bg-red-950 w-full max-w-4xl p-8 rounded-3xl min-h-[400px] shadow-xl relative overflow-hidden border border-red-800">
          <div className="flex justify-between items-center mb-6">
             <h2 className="text-2xl font-bold text-yellow-400">Wie drinkt er mee?</h2>
             <span className="bg-yellow-500 text-red-900 px-4 py-1 rounded-full text-sm font-bold">{players.length} Spelers</span>
          </div>
          
          {players.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-64 text-red-300/50 animate-pulse">
               <p className="text-xl">Pak je drankje en join!</p>
               <p className="text-sm mt-2 text-center max-w-md">Open de link in een <strong>nieuw tabblad</strong> om een extra speler toe te voegen.</p>
            </div>
          ) : (
             <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
               {players.map(p => (
                 <div key={p.id} className="bg-red-800 p-4 rounded-xl flex items-center gap-3 animate-float border-b-4 border-red-950" style={{animationDelay: `${Math.random()}s`}}>
                    <span className="text-3xl">{p.avatar}</span>
                    <span className="font-bold truncate text-lg text-white">{p.name}</span>
                 </div>
               ))}
             </div>
          )}
        </div>

        <button 
          onClick={startGame}
          disabled={players.length === 0}
          className={`mt-8 px-12 py-4 text-2xl font-black rounded-full shadow-xl transition-all transform hover:scale-105 ${players.length === 0 ? 'bg-gray-600 opacity-50' : 'bg-yellow-500 hover:bg-yellow-400 text-red-900 border-b-4 border-orange-700'}`}
        >
          Start de Quiz! 🍻
        </button>
        <button onClick={onExit} className="mt-4 text-red-400 hover:text-white">Afsluiten</button>
      </div>
    );
  }

  const currentQ = quiz.questions[currentQuestionIndex];

  // Shared background style
  const bgStyle = currentQ.backgroundImage ? {
      backgroundImage: `url(${currentQ.backgroundImage})`,
      backgroundSize: 'cover',
      backgroundPosition: 'center'
  } : undefined;

  const overlayClass = currentQ.backgroundImage ? "bg-black/70 backdrop-blur-sm" : "";

  if (phase === GamePhase.QUESTION_INTRO) {
    return (
       <div className="flex flex-col items-center justify-center min-h-screen bg-red-900 relative overflow-hidden" style={bgStyle}>
          <div className={`absolute inset-0 ${overlayClass}`}></div>
          
          <div className="relative z-10 flex flex-col items-center">
            <h3 className="text-2xl font-bold text-yellow-400 mb-6 bg-black/50 px-4 py-1 rounded-full">
                Vraag {currentQuestionIndex + 1}
            </h3>
            
            <div className="bg-white text-black p-10 rounded-3xl text-center shadow-2xl max-w-3xl mx-4 transform scale-110 transition-transform duration-500 border-b-8 border-gray-300">
               {currentQ.type === QuestionType.OPEN_TASK && <span className="block text-lg font-bold text-orange-600 mb-4 uppercase tracking-wider">⚠️ Doe Opdracht ⚠️</span>}
               {currentQ.type === QuestionType.RANDOM_PLAYER && <span className="block text-lg font-bold text-purple-600 mb-4 uppercase tracking-wider">🎲 Rad van Fortuin 🎲</span>}
               <h1 className="text-5xl font-black leading-tight text-red-900">{currentQ.text}</h1>
            </div>
            
            <div className="mt-12 flex items-center gap-4 bg-black/60 p-4 rounded-2xl backdrop-blur-md border border-yellow-500/50">
                <span className="text-yellow-400 text-4xl">⚠️</span>
                <div className="text-left">
                    <span className="block text-sm text-slate-300 uppercase font-bold">Straf voor fout:</span>
                    <span className="block text-3xl font-black text-white">+{currentQ.sips} {currentQ.sips === 1 ? 'Slok' : 'Slokken'}</span>
                </div>
            </div>

            <div className="mt-10">
                <div className="w-16 h-16 border-4 border-yellow-400 border-t-transparent rounded-full animate-spin"></div>
            </div>
          </div>
       </div>
    );
  }

  if (phase === GamePhase.ANSWERING) {
    return (
      <div className="flex flex-col min-h-screen relative bg-red-950" style={bgStyle}>
        <div className={`absolute inset-0 ${overlayClass}`}></div>
        
        <div className="relative z-10 flex flex-col h-screen">
            <div className="flex justify-between items-center p-6 bg-black/40 backdrop-blur-md border-b border-white/10">
            <span className="font-bold text-xl text-white/80">Vraag {currentQuestionIndex + 1}/{quiz.questions.length}</span>
            <div className="flex flex-col items-center">
                {currentQ.type !== QuestionType.RANDOM_PLAYER && (
                     <span className={`text-5xl font-black font-mono ${timer < 5 ? 'text-red-500 animate-pulse' : 'text-white'}`}>{timer}</span>
                )}
            </div>
            <div className="flex items-center gap-2 bg-yellow-500 text-red-900 px-4 py-2 rounded-lg">
                <span className="font-bold text-xl">{answersReceived}</span>
                <span className="text-sm font-bold opacity-80">Antwoorden</span>
            </div>
            </div>

            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
            <div className="mb-8">
                <span className="bg-red-600 text-white font-black px-3 py-1 rounded text-sm uppercase mb-2 inline-block shadow-lg">
                    Straf: +{currentQ.sips} Slokken
                </span>
                <h2 className="text-4xl md:text-5xl font-bold max-w-5xl leading-tight drop-shadow-lg text-white">{currentQ.text}</h2>
            </div>

            {currentQ.type === QuestionType.MULTIPLE_CHOICE && (
                <div className="grid grid-cols-2 gap-6 w-full max-w-5xl">
                {currentQ.options?.map((opt) => (
                    <div key={opt.id} className={`${opt.color} rounded-2xl flex items-center justify-center p-8 shadow-xl border-b-8 border-black/20 transform transition-all`}>
                        <span className="text-3xl font-bold text-white shadow-black drop-shadow-md">{opt.text}</span>
                    </div>
                ))}
                </div>
            )}

            {currentQ.type === QuestionType.OPEN_TASK && (
                <div className="bg-orange-600/90 backdrop-blur p-12 rounded-3xl animate-pulse border-4 border-yellow-400 max-w-2xl">
                    <p className="text-3xl font-bold text-white">🔥 Voer de opdracht uit! 🔥</p>
                    <p className="mt-4 text-orange-100 text-xl">Te laat = Drinken!</p>
                </div>
            )}

            {currentQ.type === QuestionType.RANDOM_PLAYER && (
                 <div className="flex flex-col items-center">
                     <div className="text-xl mb-4 uppercase tracking-widest text-yellow-300">Het lot bepaalt...</div>
                     <div className="bg-white text-black text-7xl font-black px-16 py-8 rounded-2xl shadow-[0_0_50px_rgba(255,200,0,0.5)] border-8 border-yellow-500 transform scale-110">
                         {rouletteName}
                     </div>
                     {timer === 0 && (
                         <div className="mt-8 text-3xl text-red-600 font-bold animate-bounce bg-white px-6 py-2 rounded-full">
                             DRINKEN!
                         </div>
                     )}
                 </div>
            )}
            </div>
            
            {/* Timer bar */}
            <div className="h-4 bg-red-900 w-full overflow-hidden">
                <div className={`h-full transition-all duration-1000 ease-linear ${timer < 5 ? 'bg-red-500' : 'bg-yellow-500'}`} style={{width: `${(timer / currentQ.timeLimit) * 100}%`}}></div>
            </div>
        </div>
      </div>
    );
  }

  if (phase === GamePhase.LEADERBOARD || phase === GamePhase.FINAL_RESULTS) {
    // SORT ASCENDING (Lowest score first)
    const sortedPlayers = [...players].sort((a, b) => a.score - b.score);
    const isFinal = phase === GamePhase.FINAL_RESULTS;

    return (
      <div className="flex flex-col items-center min-h-screen p-6 bg-gradient-to-b from-red-900 to-red-950">
        <h1 className="text-4xl md:text-6xl font-black mb-4 text-yellow-400 uppercase tracking-widest drop-shadow-lg text-center">
            {isFinal ? '🎉 De Nuchterste 🎉' : '🍻 Tussenstand 🍻'}
        </h1>
        <p className="text-orange-200 mb-8 text-xl">Minste slokken = Beste speler!</p>
        
        <div className="flex-1 w-full max-w-5xl flex items-end justify-center gap-2 md:gap-6 pb-12 px-4">
          {sortedPlayers.slice(0, 5).map((p, idx) => {
             // Calculate height inverse logic for visuals? 
             // Actually, visually big bar for winners (low sips) is weird.
             // Let's keep standard podium but labels show low sips.
             // Let's make the bars relative to "safety". 
             // Simple visual: 1st place (lowest sips) is highest bar.
             
             const heightMap = [400, 300, 220, 160, 120];
             const height = heightMap[idx] || 100;
             
             const isWinner = idx === 0;
             
             return (
               <div key={p.id} className="flex flex-col items-center group w-1/5">
                  <div className="mb-3 text-center">
                    <div className={`text-4xl md:text-6xl mb-2 ${isWinner ? 'animate-bounce' : ''}`}>{p.avatar}</div>
                    <div className="font-bold text-white text-sm md:text-xl truncate w-full">{p.name}</div>
                    <div className="bg-red-800 px-3 py-1 rounded-lg text-yellow-400 font-black mt-1 inline-block border border-red-700">
                        {p.score} 🍺
                    </div>
                  </div>
                  <div 
                    style={{ height: `${height}px` }} 
                    className={`w-full rounded-t-2xl shadow-2xl transition-all duration-1000 flex items-end justify-center pb-4 text-black/40 font-black text-4xl border-t border-white/20
                        ${isWinner ? 'bg-gradient-to-b from-green-400 to-green-600' : 
                          idx === 1 ? 'bg-gradient-to-b from-yellow-400 to-yellow-600' : 
                          'bg-gradient-to-b from-orange-400 to-orange-700'}`}
                  >
                    {idx + 1}
                  </div>
               </div>
             )
          })}
        </div>

        <div className="bg-black/30 rounded-xl p-6 w-full max-w-2xl mb-8">
             <h3 className="text-red-300 font-bold mb-2 uppercase text-sm">De rest (De zuipschuiten):</h3>
             <div className="grid grid-cols-2 gap-2">
                 {sortedPlayers.slice(5).map((p, i) => (
                     <div key={p.id} className="flex justify-between items-center text-red-200 text-sm border-b border-red-800 pb-1">
                         <span>{i + 6}. {p.name}</span>
                         <span className="font-bold text-red-400">{p.score} 🍺</span>
                     </div>
                 ))}
             </div>
        </div>

        <button 
          onClick={isFinal ? onExit : nextQuestion}
          className="px-16 py-6 bg-yellow-500 hover:bg-yellow-400 text-red-950 text-2xl font-black rounded-full shadow-[0_0_30px_rgba(255,200,0,0.3)] hover:scale-105 transition-transform hover:shadow-[0_0_50px_rgba(255,200,0,0.5)] border-b-8 border-orange-700"
        >
          {isFinal ? 'Afsluiten' : 'Volgende Vraag ➔'}
        </button>
      </div>
    );
  };

  return <div>Loading...</div>;
};

export default HostGame;