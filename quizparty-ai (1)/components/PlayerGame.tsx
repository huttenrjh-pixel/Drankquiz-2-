import React, { useEffect, useState } from 'react';
import { Player, GameEvent, GamePhase, Question, QuestionType } from '../types';
import { COLORS, AVATARS } from '../constants';

// Helper UUID if library fails in strict env
const getUuid = () => Math.random().toString(36).substring(2) + Date.now().toString(36);

interface PlayerGameProps {
  roomCode: string;
  channel: BroadcastChannel;
  onLeave: () => void;
}

const PlayerGame: React.FC<PlayerGameProps> = ({ roomCode, channel, onLeave }) => {
  const [player, setPlayer] = useState<Player | null>(null);
  const [name, setName] = useState('');
  const [avatar, setAvatar] = useState(AVATARS[0]);
  const [phase, setPhase] = useState<GamePhase>(GamePhase.LOBBY);
  const [currentQuestion, setCurrentQuestion] = useState<Question | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [message, setMessage] = useState('Wachten op start...');
  const [score, setScore] = useState(0);
  const [rank, setRank] = useState(0);
  const [randomWinnerId, setRandomWinnerId] = useState<string | undefined>(undefined);

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      const data = event.data as GameEvent;
      
      if (data.type === 'START_GAME') {
        setPhase(GamePhase.QUESTION_INTRO);
        setMessage("Maak je klaar!");
      } else if (data.type === 'NEXT_QUESTION') {
        setPhase(GamePhase.ANSWERING);
        setCurrentQuestion(data.payload.question);
        setRandomWinnerId(data.payload.randomWinnerId);
        setSubmitted(false);
      } else if (data.type === 'SHOW_LEADERBOARD' || data.type === 'END_GAME') {
        setPhase(data.type === 'SHOW_LEADERBOARD' ? GamePhase.LEADERBOARD : GamePhase.FINAL_RESULTS);
        if (player) {
           // Find me in the payload
           const allPlayers = data.payload as Player[];
           const me = allPlayers.find(p => p.id === player.id);
           // SORT ASCENDING for Rank (Lower is better)
           const myRank = allPlayers.sort((a,b) => a.score - b.score).findIndex(p => p.id === player.id) + 1;
           if (me) setScore(me.score);
           setRank(myRank);
        }
      }
    };

    channel.addEventListener('message', handleMessage);
    return () => channel.removeEventListener('message', handleMessage);
  }, [channel, player]);

  const joinGame = () => {
    if (!name.trim()) return;
    const newPlayer: Player = {
      id: getUuid(),
      name: name.substring(0, 12),
      avatar,
      score: 0
    };
    setPlayer(newPlayer);
    channel.postMessage({ type: 'PLAYER_JOIN', payload: newPlayer });
  };

  const submitAnswer = (answerId?: string) => {
    if (submitted || !player) return;
    setSubmitted(true);
    
    channel.postMessage({ 
      type: 'SUBMIT_ANSWER', 
      payload: { 
        playerId: player.id, 
        answerId,
        timeRemaining: currentQuestion?.timeLimit || 20 
      } 
    });
  };

  if (!player) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen p-6 bg-red-900">
        <h1 className="text-3xl font-black mb-8 text-white">Party Join! 🍻</h1>
        <div className="bg-white p-6 rounded-2xl w-full max-w-sm shadow-2xl">
           <label className="block text-sm font-bold text-gray-600 mb-1">Naam</label>
           <input 
             type="text" 
             className="w-full bg-gray-100 p-4 rounded-xl font-bold text-lg mb-6 text-black focus:ring-4 ring-yellow-400 outline-none"
             placeholder="Jouw naam"
             value={name}
             onChange={e => setName(e.target.value)}
           />
           
           <label className="block text-sm font-bold text-gray-600 mb-2">Kies een Icoon</label>
           <div className="grid grid-cols-4 gap-2 mb-8 h-32 overflow-y-auto">
             {AVATARS.map(a => (
               <button 
                 key={a} 
                 onClick={() => setAvatar(a)}
                 className={`text-2xl p-2 rounded-lg transition-transform ${avatar === a ? 'bg-yellow-200 scale-110 ring-2 ring-yellow-500' : 'hover:bg-gray-50'}`}
               >
                 {a}
               </button>
             ))}
           </div>

           <button 
             onClick={joinGame}
             disabled={!name}
             className="w-full bg-red-950 text-white py-4 rounded-xl font-black text-xl shadow-lg hover:bg-red-800 disabled:opacity-50 border-b-4 border-black"
           >
             Let's Drink!
           </button>
        </div>
        <p className="mt-6 text-red-300 text-sm">PIN: {roomCode}</p>
      </div>
    );
  }

  // Lobby Waiting
  if (phase === GamePhase.LOBBY) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-yellow-500 p-6 text-center text-red-950">
        <h2 className="text-3xl font-bold mb-2">Je zit erin!</h2>
        <p className="text-xl opacity-80 mb-8">Pak alvast wat te drinken.</p>
        <div className="bg-white/20 backdrop-blur-md p-8 rounded-full mb-8 ring-4 ring-red-900">
           <span className="text-6xl animate-bounce block">{player.avatar}</span>
        </div>
        <p className="font-bold text-2xl">{player.name}</p>
        <div className="loader mt-8 border-red-900"></div>
      </div>
    );
  }

  // Question Intro (Get Ready)
  if (phase === GamePhase.QUESTION_INTRO) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-red-600">
         <h1 className="text-5xl font-black animate-pulse text-center text-white">Kijk naar het scherm!</h1>
      </div>
    );
  }

  // Answering Phase
  if (phase === GamePhase.ANSWERING && currentQuestion) {
    
    if (currentQuestion.type === QuestionType.RANDOM_PLAYER) {
        const isMe = randomWinnerId === player.id;
        return (
            <div className={`flex flex-col items-center justify-center min-h-screen p-4 ${isMe ? 'bg-red-600' : 'bg-purple-900'}`}>
                <div className="text-center">
                    <div className="text-6xl mb-6">🎲</div>
                    <h2 className="text-3xl font-bold mb-4 text-white">{currentQuestion.text}</h2>
                    <p className="text-xl opacity-80 animate-pulse text-white">Kijk naar het grote scherm!</p>
                    {isMe && <p className="mt-4 text-yellow-300 font-bold text-2xl animate-bounce">JIJ BENT DE SJAAK!</p>}
                </div>
            </div>
        );
    }

    if (submitted) {
      return (
        <div className="flex flex-col items-center justify-center min-h-screen bg-red-800">
          <div className="text-6xl mb-4">🤞</div>
          <h2 className="text-3xl font-bold text-center text-white">Antwoord verstuurd!</h2>
          <p className="text-red-200 mt-2 text-center">Hopelijk was het goed...</p>
        </div>
      );
    }

    if (currentQuestion.type === QuestionType.OPEN_TASK) {
      return (
        <div className="flex flex-col min-h-screen bg-red-900 p-4">
           <div className="flex-1 flex flex-col items-center justify-center text-center">
             <div className="bg-white/10 p-4 rounded-lg mb-4">
                <span className="block text-red-300 font-bold uppercase text-sm">Straf</span>
                <span className="text-2xl font-black text-white">+{currentQuestion.sips} Slokken</span>
             </div>
             <h2 className="text-2xl font-bold mb-8 text-white">{currentQuestion.text}</h2>
             <button 
               onClick={() => submitAnswer('DONE')}
               className="w-full max-w-xs aspect-square rounded-full bg-gradient-to-br from-green-500 to-green-700 shadow-2xl flex items-center justify-center active:scale-95 transition-transform border-8 border-green-900"
             >
               <span className="text-3xl font-black text-white">GEDAAN!</span>
             </button>
           </div>
        </div>
      );
    }

    // Multiple Choice
    return (
      <div className="grid grid-cols-2 gap-4 p-4 h-screen bg-red-950">
        {currentQuestion.options?.map((opt) => (
          <button
            key={opt.id}
            onClick={() => submitAnswer(opt.id)}
            className={`${opt.color} rounded-xl shadow-lg active:scale-95 transition-transform flex flex-col items-center justify-center gap-2`}
          >
             <div className="w-12 h-12 bg-white/20 rounded-full flex items-center justify-center font-bold text-white text-xl">
               ?
             </div>
          </button>
        ))}
      </div>
    );
  }

  // Leaderboard / End
  if (phase === GamePhase.LEADERBOARD || phase === GamePhase.FINAL_RESULTS) {
    return (
      <div className={`flex flex-col items-center justify-center min-h-screen p-6 ${rank <= 3 ? 'bg-green-600 text-white' : 'bg-red-900 text-white'}`}>
        <span className="text-sm font-bold opacity-70 uppercase tracking-widest mb-2 text-center">Jouw Schade</span>
        <div className="bg-black/30 px-6 py-2 rounded-lg mb-8 border border-white/20">
           <span className="text-5xl font-black text-white">{score} 🍺</span>
        </div>

        {rank === 1 && <div className="text-6xl mb-4 animate-bounce">🏆</div>}
        <h2 className="text-3xl font-bold mb-2 text-center">
          {rank === 1 ? "Je staat 1e (Nuchterst)!" : rank === 2 ? "2e Plaats!" : rank === 3 ? "3e Plaats!" : `Je bent ${rank}e`}
        </h2>
        <p className="opacity-60 text-sm mt-2">Minder slokken = Beter!</p>
        
        {phase === GamePhase.FINAL_RESULTS && (
          <button onClick={onLeave} className="mt-12 bg-white text-black px-8 py-3 rounded-full font-bold shadow-lg">
            Verlaat Spel
          </button>
        )}
      </div>
    );
  }

  return <div>Loading...</div>;
};

export default PlayerGame;