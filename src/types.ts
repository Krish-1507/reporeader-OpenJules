export type Repo = {
  id: string;
  name: string;
  url: string;
  status: 'indexing' | 'ready' | 'failed';
  lastIndexed: string;
  defaultBranch?: string;
};

export type Message = {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
};
