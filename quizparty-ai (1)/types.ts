
export enum QuestionType {
  MULTIPLE_CHOICE = 'MULTIPLE_CHOICE',
  OPEN_TASK = 'OPEN_TASK', // e.g., "Do a dance", "Find a red object"
  RANDOM_PLAYER = 'RANDOM_PLAYER' // Roulette style selection
}

export interface AnswerOption {
  id: string;
  text: string;
  isCorrect: boolean;
  color: string; // For UI visualization (Red, Blue, Yellow, Green)
}

export interface Question {
  id: string;
  type: QuestionType;
  text: string;
  timeLimit: number; // in seconds
  options?: AnswerOption[]; // Only for Multiple Choice
  backgroundImage?: string; // Base64 string or URL
  sips: number; // 1, 3, 5, or 10
}

export interface Quiz {
  id: string;
  title: string;
  questions: Question[];
}

export interface Player {
  id: string;
  name: string;
  score: number; // Represents "Slokken" now
  avatar: string;
}

export enum GamePhase {
  LOBBY = 'LOBBY',
  QUESTION_INTRO = 'QUESTION_INTRO',
  ANSWERING = 'ANSWERING',
  LEADERBOARD = 'LEADERBOARD',
  FINAL_RESULTS = 'FINAL_RESULTS'
}

// Events sent via BroadcastChannel
export type GameEvent = 
  | { type: 'PLAYER_JOIN'; payload: Player }
  | { type: 'START_GAME'; payload: Quiz }
  | { type: 'NEXT_QUESTION'; payload: { question: Question; index: number; total: number; randomWinnerId?: string } }
  | { type: 'SUBMIT_ANSWER'; payload: { playerId: string; answerId?: string; timeRemaining: number } }
  | { type: 'SHOW_LEADERBOARD'; payload: Player[] }
  | { type: 'END_GAME'; payload: Player[] };
