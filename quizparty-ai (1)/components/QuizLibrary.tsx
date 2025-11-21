import React from 'react';
import { Quiz, QuestionType } from '../types';

interface QuizLibraryProps {
  quizzes: Quiz[];
  onPlay: (quiz: Quiz) => void;
  onDelete: (id: string) => void;
  onBack: () => void;
}

const QuizLibrary: React.FC<QuizLibraryProps> = ({ quizzes, onPlay, onDelete, onBack }) => {
  return (
    <div className="flex flex-col items-center min-h-screen p-6 bg-red-900 text-white animate-fade-in">
      <div className="w-full max-w-4xl">
        <div className="flex justify-between items-center mb-8">
          <h2 className="text-3xl md:text-4xl font-black text-yellow-400 drop-shadow-md">📚 Mijn Quiz Bibliotheek</h2>
          <button 
            onClick={onBack}
            className="px-4 py-2 text-red-300 hover:text-white font-bold border border-red-700 hover:border-red-500 rounded-lg transition-colors"
          >
            Terug
          </button>
        </div>

        {quizzes.length === 0 ? (
          <div className="text-center py-20 bg-red-950/50 rounded-3xl border-2 border-dashed border-red-800">
            <div className="text-6xl mb-4 opacity-50">🕸️</div>
            <h3 className="text-2xl font-bold text-red-300 mb-2">Nog geen quizzen opgeslagen</h3>
            <p className="text-red-400 mb-6">Maak er eentje met AI of handmatig!</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {quizzes.map((quiz) => (
              <div key={quiz.id} className="bg-red-950 rounded-2xl p-6 shadow-xl border border-red-800 hover:border-yellow-500/50 transition-all transform hover:-translate-y-1 relative group">
                
                <div className="flex justify-between items-start mb-4">
                  <h3 className="text-xl font-bold text-white line-clamp-2 h-14">{quiz.title}</h3>
                  <button 
                    onClick={(e) => { e.stopPropagation(); onDelete(quiz.id); }}
                    className="text-red-500 hover:text-red-400 p-2 -mr-2 -mt-2 opacity-0 group-hover:opacity-100 transition-opacity"
                    title="Verwijder Quiz"
                  >
                    🗑️
                  </button>
                </div>

                <div className="flex items-center gap-4 mb-6 text-sm text-red-300">
                  <div className="flex items-center gap-1">
                    <span>❓</span>
                    <span>{quiz.questions.length} Vragen</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <span>☠️</span>
                    <span>{quiz.questions.reduce((acc, q) => acc + (q.type === QuestionType.RANDOM_PLAYER ? 0 : q.sips), 0)} Slokken totaal</span>
                  </div>
                </div>

                <button 
                  onClick={() => onPlay(quiz)}
                  className="w-full py-3 bg-yellow-500 hover:bg-yellow-400 text-red-950 font-black rounded-xl shadow-lg border-b-4 border-orange-700 active:border-b-0 active:translate-y-1 transition-all"
                >
                  SPELEN ▶
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default QuizLibrary;