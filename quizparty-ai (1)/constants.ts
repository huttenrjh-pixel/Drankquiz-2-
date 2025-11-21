
import { Quiz, QuestionType } from './types';

export const COLORS = [
  { name: 'Rood', value: 'bg-red-500', border: 'border-red-700', hex: '#ef4444' },
  { name: 'Blauw', value: 'bg-blue-500', border: 'border-blue-700', hex: '#3b82f6' },
  { name: 'Geel', value: 'bg-yellow-500', border: 'border-yellow-700', text: 'text-black', hex: '#eab308' },
  { name: 'Groen', value: 'bg-green-500', border: 'border-green-700', hex: '#22c55e' },
];

export const AVATARS = [
  '🍺', '🍷', '🍹', '🍸', '🥂', '🍾', '🥃', '🧊', '🥨', '🌭', '🍋', '🤠', '😎', '🤪', '🥳', '👻'
];

export const SAMPLE_QUIZ: Quiz = {
  id: 'demo',
  title: 'Drankje Erbij Demo',
  questions: [
    {
      id: 'q1',
      type: QuestionType.MULTIPLE_CHOICE,
      text: 'Wie kan het beste tegen zijn verlies?',
      timeLimit: 20,
      sips: 1,
      options: [
        { id: 'o1', text: 'De Host', isCorrect: true, color: 'bg-red-500' },
        { id: 'o2', text: 'Ikzelf', isCorrect: false, color: 'bg-blue-500' },
        { id: 'o3', text: 'Niemand', isCorrect: false, color: 'bg-yellow-500' },
        { id: 'o4', text: 'De Buurman', isCorrect: false, color: 'bg-green-500' },
      ]
    },
    {
      id: 'q2',
      type: QuestionType.RANDOM_PLAYER,
      text: 'Het Rad van Fortuin! Wie moet er een shotje nemen?',
      timeLimit: 10,
      sips: 10,
    },
    {
      id: 'q3',
      type: QuestionType.OPEN_TASK,
      text: 'De eerste die een biertje at, mag 5 slokken uitdelen!',
      timeLimit: 30,
      sips: 5,
    }
  ]
};
