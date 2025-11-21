import React, { useState } from 'react';
import { generateQuizWithAI } from '../services/geminiService';
import { Question, Quiz, QuestionType } from '../types';
import { COLORS } from '../constants';

interface CreateQuizProps {
  onQuizCreated: (quiz: Quiz) => void;
  onCancel: () => void;
}

const CreateQuiz: React.FC<CreateQuizProps> = ({ onQuizCreated, onCancel }) => {
  const [mode, setMode] = useState<'MENU' | 'AI' | 'MANUAL'>('MENU');
  const [topic, setTopic] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [manualQuestions, setManualQuestions] = useState<Question[]>([]);
  const [quizTitle, setQuizTitle] = useState('');

  const handleAIGenerate = async () => {
    if (!topic) return;
    setIsLoading(true);
    try {
      const questions = await generateQuizWithAI(topic);
      const newQuiz: Quiz = {
        id: Math.random().toString(36).substring(7),
        title: topic,
        questions: questions
      };
      onQuizCreated(newQuiz);
    } catch (error) {
      console.error(error);
      alert("Fout bij het genereren van de quiz. Probeer het opnieuw.");
    } finally {
      setIsLoading(false);
    }
  };

  const addManualQuestion = () => {
    const newQ: Question = {
      id: Math.random().toString(36).substring(7),
      type: QuestionType.MULTIPLE_CHOICE,
      text: '',
      timeLimit: 20,
      sips: 1,
      options: COLORS.map((c, i) => ({
        id: Math.random().toString(36).substring(7),
        text: '',
        isCorrect: i === 0, // Default first is correct
        color: c.value
      }))
    };
    setManualQuestions([...manualQuestions, newQ]);
  };

  const updateQuestion = (index: number, updates: Partial<Question>) => {
    const updated = [...manualQuestions];
    updated[index] = { ...updated[index], ...updates };
    setManualQuestions(updated);
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>, index: number) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        updateQuestion(index, { backgroundImage: reader.result as string });
      };
      reader.readAsDataURL(file);
    }
  };

  const saveManualQuiz = () => {
    if (!quizTitle || manualQuestions.length === 0) return;
    onQuizCreated({
      id: Math.random().toString(36).substring(7),
      title: quizTitle,
      questions: manualQuestions
    });
  };

  if (mode === 'MENU') {
    return (
      <div className="flex flex-col gap-6 items-center justify-center h-full p-6 animate-float">
        <h2 className="text-3xl font-bold mb-4 text-yellow-400">Maak een Quiz</h2>
        <button 
          onClick={() => setMode('AI')}
          className="w-full max-w-md p-6 bg-yellow-500 text-red-900 rounded-2xl shadow-xl hover:bg-yellow-400 transition-all transform hover:scale-105 flex items-center justify-center gap-3 border-b-4 border-orange-600"
        >
          <span className="text-4xl">✨</span>
          <div className="text-left">
            <div className="text-xl font-black">Genereer met AI</div>
            <div className="text-red-800 text-sm font-medium">Typ een onderwerp en start direct</div>
          </div>
        </button>
        
        <button 
          onClick={() => setMode('MANUAL')}
          className="w-full max-w-md p-6 bg-red-800 rounded-2xl shadow-xl hover:bg-red-700 transition-all transform hover:scale-105 flex items-center justify-center gap-3 border-b-4 border-red-950"
        >
          <span className="text-4xl">✏️</span>
          <div className="text-left">
            <div className="text-xl font-bold">Handmatig maken</div>
            <div className="text-red-200 text-sm">Bouw je eigen vragen</div>
          </div>
        </button>

        <button onClick={onCancel} className="text-red-300 hover:text-white mt-4">
          Terug
        </button>
      </div>
    );
  }

  if (mode === 'AI') {
    return (
      <div className="flex flex-col items-center justify-center h-full p-6">
        <div className="w-full max-w-md bg-red-900 p-8 rounded-3xl shadow-2xl border border-red-700">
          <h2 className="text-2xl font-bold mb-6 text-center text-yellow-400">🤖 AI Quiz Generator</h2>
          
          <label className="block text-sm font-medium text-red-200 mb-2">Onderwerp</label>
          <input
            type="text"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="bv. Bierfeest, Foute Muziek, De Jaren 90..."
            className="w-full p-4 bg-red-950 rounded-xl border border-red-700 focus:border-yellow-500 focus:outline-none text-white mb-6"
            autoFocus
          />

          <button
            onClick={handleAIGenerate}
            disabled={isLoading || !topic}
            className={`w-full py-4 rounded-xl font-bold text-lg shadow-lg transition-all border-b-4 border-orange-800 text-red-950 ${isLoading ? 'bg-red-700 cursor-wait' : 'bg-gradient-to-r from-yellow-500 to-orange-600 hover:from-yellow-400 hover:to-orange-500'}`}
          >
            {isLoading ? 'Bezig met genereren...' : 'Genereer Quiz ✨'}
          </button>

          <button onClick={() => setMode('MENU')} className="w-full mt-4 py-2 text-red-300 hover:text-white">
            Annuleren
          </button>
        </div>
      </div>
    );
  }

  // Manual Mode
  return (
    <div className="h-full overflow-y-auto p-6 max-w-3xl mx-auto">
      <h2 className="text-2xl font-bold mb-6 text-yellow-400">Nieuwe Quiz</h2>
      
      <input
        type="text"
        placeholder="Naam van de quiz"
        className="w-full p-4 text-2xl font-bold bg-transparent border-b-2 border-red-700 focus:border-yellow-500 outline-none mb-8 placeholder-red-700/50"
        value={quizTitle}
        onChange={(e) => setQuizTitle(e.target.value)}
      />

      {manualQuestions.map((q, qIdx) => (
        <div key={q.id} className="bg-red-900/50 p-6 rounded-xl mb-6 border border-red-800">
          <div className="flex justify-between items-center mb-4">
            <span className="font-bold text-red-300">Vraag {qIdx + 1}</span>
            <button onClick={() => setManualQuestions(manualQuestions.filter((_, i) => i !== qIdx))} className="text-red-400 hover:text-red-300">
              Verwijder
            </button>
          </div>

          {/* Main Question Inputs */}
          <div className="space-y-4 mb-6">
             <input
               className="w-full p-3 bg-red-950 rounded-lg text-lg border border-red-800 focus:border-yellow-500 focus:outline-none"
               placeholder="Typ je vraag..."
               value={q.text}
               onChange={(e) => updateQuestion(qIdx, { text: e.target.value })}
             />
             
             {/* Background Image Upload */}
             <div className="flex items-center gap-4 bg-red-950/50 p-3 rounded-lg border border-red-800">
                {q.backgroundImage ? (
                   <div className="relative w-16 h-16 shrink-0">
                      <img src={q.backgroundImage} alt="bg" className="w-full h-full object-cover rounded" />
                      <button 
                        onClick={() => updateQuestion(qIdx, { backgroundImage: undefined })}
                        className="absolute -top-2 -right-2 bg-red-500 rounded-full w-5 h-5 flex items-center justify-center text-xs"
                      >✕</button>
                   </div>
                ) : (
                   <div className="w-16 h-16 bg-red-800 rounded flex items-center justify-center text-2xl shrink-0">📷</div>
                )}
                <div className="flex-1">
                   <label className="block text-xs text-red-300 mb-1">Achtergrond Foto</label>
                   <input 
                      type="file" 
                      accept="image/*"
                      className="text-sm text-red-300 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-yellow-500 file:text-red-900 hover:file:bg-yellow-400"
                      onChange={(e) => handleImageUpload(e, qIdx)}
                   />
                </div>
             </div>
          </div>

          <div className="flex flex-wrap gap-4 mb-4 bg-red-950 p-3 rounded-lg items-center">
             <select 
                className="bg-red-800 border border-red-700 p-2 rounded focus:outline-none focus:border-yellow-500"
                value={q.type}
                onChange={(e) => updateQuestion(qIdx, { type: e.target.value as QuestionType })}
             >
                <option value={QuestionType.MULTIPLE_CHOICE}>Meerkeuze</option>
                <option value={QuestionType.OPEN_TASK}>Opdracht (Open)</option>
                <option value={QuestionType.RANDOM_PLAYER}>Rad van Fortuin (Shotje)</option>
             </select>
             
             <div className="flex items-center gap-2">
               <span className="text-sm text-red-300">Tijd:</span>
               <input 
                 type="number" 
                 className="bg-red-800 border border-red-700 p-2 rounded w-20 focus:outline-none focus:border-yellow-500" 
                 value={q.timeLimit} 
                 onChange={(e) => updateQuestion(qIdx, { timeLimit: parseInt(e.target.value) })}
               />
               <span className="text-sm">sec</span>
             </div>

             <div className="flex items-center gap-2">
               <span className="text-sm text-red-300">Inzet:</span>
               <div className="flex bg-red-800 rounded-lg p-1 gap-1">
                 {[1, 3, 5, 10].map(sips => (
                   <button
                     key={sips}
                     onClick={() => updateQuestion(qIdx, { sips })}
                     className={`w-8 h-8 rounded flex items-center justify-center text-sm font-bold transition-colors ${q.sips === sips ? 'bg-yellow-500 text-black' : 'bg-red-700 text-red-300 hover:bg-red-600'}`}
                   >
                     {sips}
                   </button>
                 ))}
               </div>
               <span className="text-sm">Slokken 🍺</span>
             </div>
          </div>

          {q.type === QuestionType.MULTIPLE_CHOICE && q.options && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-4">
              {q.options.map((opt, oIdx) => (
                <div key={opt.id} className="flex items-center gap-2">
                  <div 
                    onClick={() => {
                      // Set this as correct, others incorrect
                      const newOptions = q.options!.map((o, i) => ({ ...o, isCorrect: i === oIdx }));
                      updateQuestion(qIdx, { options: newOptions });
                    }}
                    className={`w-8 h-8 shrink-0 rounded-full cursor-pointer border-2 flex items-center justify-center transition-colors ${opt.isCorrect ? 'bg-green-500 border-green-500' : 'border-red-600 hover:border-red-400'}`}
                  >
                    {opt.isCorrect && '✓'}
                  </div>
                  <input
                    className={`flex-1 p-3 rounded-lg ${opt.color} bg-opacity-20 border ${opt.color.replace('bg-', 'border-')} focus:outline-none focus:ring-2`}
                    placeholder={`Antwoord ${oIdx + 1}`}
                    value={opt.text}
                    onChange={(e) => {
                      const newOptions = [...q.options!];
                      newOptions[oIdx] = { ...newOptions[oIdx], text: e.target.value };
                      updateQuestion(qIdx, { options: newOptions });
                    }}
                  />
                </div>
              ))}
            </div>
          )}
          {q.type === QuestionType.RANDOM_PLAYER && (
              <div className="bg-purple-900/50 p-4 rounded-lg border border-purple-500 text-purple-200 text-sm">
                  🎲 Bij dit type vraag kiest het spel automatisch een willekeurige speler uit de lijst van deelnemers. De winnaar (of verliezer) krijgt de slokken toegewezen.
              </div>
          )}
        </div>
      ))}

      <button onClick={addManualQuestion} className="w-full py-4 bg-red-900 hover:bg-red-800 rounded-xl mb-8 text-red-200 font-bold border-2 border-dashed border-red-700 flex items-center justify-center gap-2">
        <span className="text-xl">+</span> Voeg vraag toe
      </button>

      <div className="flex gap-4 pb-10">
        <button onClick={() => setMode('MENU')} className="flex-1 py-4 bg-red-800 hover:bg-red-700 rounded-xl font-bold text-red-200">Annuleren</button>
        <button onClick={saveManualQuiz} className="flex-1 py-4 bg-yellow-500 hover:bg-yellow-400 text-red-950 rounded-xl font-bold shadow-lg border-b-4 border-orange-700">Opslaan & Spelen</button>
      </div>
    </div>
  );
};

export default CreateQuiz;