import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { FileCode2, ChevronUp, X, Check } from 'lucide-react';
import { Send, Bot, User, Code2, Sparkles, Command } from 'lucide-react';
import { apiFetch } from "../utils/api";
import ReactMarkdown from 'react-markdown';
import { Message } from '../types';
import { cn } from '../lib/utils';

interface ChatProps {
  repoId: string | null;
}

export function Chat({ repoId }: ChatProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [repoFiles, setRepoFiles] = useState<string[]>([]);
  const [selectedFiles, setSelectedFiles] = useState<string[]>([]);
  const [showFilePicker, setShowFilePicker] = useState(false);
  const [fileSearch, setFileSearch] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (repoId) {
      apiFetch(`/api/repos/${repoId}/chat`)
        .then(res => res.json())
        .then(data => setMessages(data || []));
      apiFetch(`/api/repos/${repoId}/tree`)
        .then(res => res.json())
        .then(data => {
          if (data.tree) {
             setRepoFiles(data.tree.filter((t: any) => t.type === 'blob').map((t: any) => t.path));
          }
        });
    } else {
      setMessages([]);
      setRepoFiles([]);
      setSelectedFiles([]);
    }
  }, [repoId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  const suggestedQuestions = [
    "Where is JWT authentication implemented?",
    "Explain the payment flow.",
    "Which APIs are unused?",
    "Show every middleware."
  ];

  const handleSend = async (text: string) => {
    if (!text.trim() || !repoId) return;

    const userMsg: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: text,
      timestamp: new Date().toISOString()
    };

    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsTyping(true);

    try {
      const res = await apiFetch(`/api/repos/${repoId}/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: text, selectedFiles })
      });
      const data = await res.json();
      if (data.error) {
        throw new Error(data.error);
      }
      setMessages(prev => [...prev, data]);
    } catch (err: any) {
      setMessages(prev => [...prev, {
        id: Date.now().toString(),
        role: 'assistant',
        content: `Error: ${err.message}`,
        timestamp: new Date().toISOString()
      }]);
    } finally {
      setIsTyping(false);
    }
  };

  const toggleFile = (file: string) => {
    setSelectedFiles(prev => prev.includes(file) ? prev.filter(f => f !== file) : [...prev, file]);
  };
  const filteredFiles = repoFiles.filter(f => f.toLowerCase().includes(fileSearch.toLowerCase())).slice(0, 50);

  if (!repoId) {
    return (
      <div className="flex-1 flex items-center justify-center text-muted-foreground p-8 text-sm">
        Please select a repository from the dashboard to start chatting.
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full w-full max-w-4xl mx-auto">
      <div className="flex-1 overflow-y-auto p-8 space-y-6">
        {messages.map((msg) => (
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            key={msg.id} 
            className={cn("flex gap-4", msg.role === 'user' ? "flex-row-reverse" : "flex-row")}
          >
            <div className={cn("w-8 h-8 rounded-md flex items-center justify-center shrink-0", 
              msg.role === 'user' ? "bg-primary text-primary-foreground" : "bg-panel border border-panel-border")}>
              {msg.role === 'user' ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
            </div>
            <div className={cn(
              "px-4 py-3 rounded max-w-[80%] text-sm overflow-x-auto",
              msg.role === 'user' ? "bg-accent border border-border-hover" : "bg-panel border border-panel-border"
            )}>
              {msg.role === 'assistant' ? (
                <div className="prose prose-invert prose-sm max-w-none prose-pre:bg-accent prose-pre:border prose-pre:border-border">
                  <ReactMarkdown>{msg.content}</ReactMarkdown>
                </div>
              ) : (
                msg.content
              )}
            </div>
          </motion.div>
        ))}
        {isTyping && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex gap-4">
            <div className="w-8 h-8 rounded-md bg-panel border border-panel-border flex items-center justify-center shrink-0">
              <Bot className="w-4 h-4" />
            </div>
            <div className="px-4 py-3 flex items-center gap-1">
              <div className="w-1.5 h-1.5 rounded-full bg-muted-foreground animate-bounce" style={{ animationDelay: '0ms' }} />
              <div className="w-1.5 h-1.5 rounded-full bg-muted-foreground animate-bounce" style={{ animationDelay: '150ms' }} />
              <div className="w-1.5 h-1.5 rounded-full bg-muted-foreground animate-bounce" style={{ animationDelay: '300ms' }} />
            </div>
          </motion.div>
        )}
        <div ref={messagesEndRef} />
      </div>

      <div className="p-4 bg-background">
        {messages.length === 1 && (
          <div className="flex flex-wrap gap-2 mb-4">
            {suggestedQuestions.map((q, i) => (
              <button 
                key={i}
                onClick={() => handleSend(q)}
                className="text-xs px-3 py-1.5 rounded-full bg-accent/50 border border-border hover:bg-accent text-muted-foreground hover:text-foreground transition-colors flex items-center gap-1.5"
              >
                <Sparkles className="w-3 h-3" />
                {q}
              </button>
            ))}
          </div>
        )}
        <div className="mb-3 relative">
           {selectedFiles.length > 0 && (
             <div className="flex flex-wrap gap-2 mb-3">
               {selectedFiles.map(file => (
                 <div key={file} className="flex items-center gap-1.5 bg-accent border border-border px-2 py-1 rounded text-[11px] text-muted-foreground">
                   <FileCode2 className="w-3 h-3" />
                   <span className="truncate max-w-[200px]">{file.split('/').pop()}</span>
                   <button type="button" onClick={() => toggleFile(file)} className="hover:text-foreground ml-1">
                     <X className="w-3 h-3" />
                   </button>
                 </div>
               ))}
               <button 
                 type="button"
                 onClick={() => setSelectedFiles([])}
                 className="text-[11px] text-muted-foreground hover:text-foreground underline ml-2"
               >
                 Clear Context
               </button>
             </div>
           )}

           <AnimatePresence>
             {showFilePicker && (
               <motion.div 
                 initial={{ opacity: 0, y: 10 }}
                 animate={{ opacity: 1, y: 0 }}
                 exit={{ opacity: 0, y: 10 }}
                 className="absolute bottom-full left-0 mb-2 w-[400px] bg-panel border border-border rounded-lg shadow-xl z-50 overflow-hidden flex flex-col"
               >
                 <div className="p-2 border-b border-border">
                    <input 
                      type="text" 
                      autoFocus
                      placeholder="Search files to include in context..." 
                      className="w-full bg-background border border-border rounded px-3 py-1.5 text-xs focus:outline-none text-foreground"
                      value={fileSearch}
                      onChange={e => setFileSearch(e.target.value)}
                    />
                 </div>
                 <div className="max-h-60 overflow-y-auto p-1">
                    {filteredFiles.length === 0 ? (
                      <div className="p-4 text-center text-xs text-muted-foreground">No files found</div>
                    ) : (
                      filteredFiles.map(file => {
                        const isSelected = selectedFiles.includes(file);
                        return (
                          <button 
                            type="button"
                            key={file}
                            onClick={() => toggleFile(file)}
                            className={cn(
                              "w-full text-left px-3 py-2 text-xs flex items-center justify-between rounded-md transition-colors",
                              isSelected ? "bg-primary/10 text-primary" : "hover:bg-accent text-foreground"
                            )}
                          >
                            <span className="truncate">{file}</span>
                            {isSelected && <Check className="w-3 h-3" />}
                          </button>
                        );
                      })
                    )}
                 </div>
               </motion.div>
             )}
           </AnimatePresence>
        </div>

        <form onSubmit={(e) => { e.preventDefault(); handleSend(input); setShowFilePicker(false); }} className="relative flex items-center">
          <button 
            type="button"
            onClick={() => setShowFilePicker(!showFilePicker)}
            className="absolute left-3 text-muted-foreground hover:text-foreground transition-colors p-1 rounded hover:bg-accent flex items-center gap-1 z-10"
            title="Attach File Context"
          >
            <Code2 className="w-4 h-4" />
          </button>
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask anything about your repository..."
            className="w-full bg-accent border border-border-hover rounded pl-12 pr-12 py-3 text-sm focus:outline-none focus:border-border transition-all text-foreground placeholder:text-muted-foreground"
          />
          <button 
            type="submit"
            disabled={!input.trim() || isTyping}
            className="absolute right-2 p-1.5 rounded bg-primary text-primary-foreground disabled:opacity-50 hover:bg-primary/90 transition-colors"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
        <div className="text-center mt-2">
          <span className="text-[10px] text-muted-foreground">RepoReader uses AI. Check for accuracy before applying changes.</span>
        </div>
      </div>
    </div>
  );
}
