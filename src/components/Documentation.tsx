import { apiFetch } from "../utils/api";
import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { FileText, Download, Code, GitPullRequest, Loader2 } from 'lucide-react';
import Markdown from 'react-markdown';

export function Documentation({ repoId }: { repoId: string | null }) {
  const [content, setContent] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const generateDocs = () => {
    if (!repoId) return;
    setLoading(true);
    apiFetch(`/api/repos/${repoId}/analyze`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'docs' })
    })
    .then(res => res.json().then(data => ({ status: res.status, data })))
    .then(({ status, data }) => {
      if (status !== 200) {
        setContent(`**Error:** ${data.error || 'Failed to generate documentation.'}`);
      } else {
        setContent(data.content || 'Failed to generate documentation.');
      }
      setLoading(false);
    })
    .catch(err => {
      console.error(err);
      setContent('**Network Error:** Could not reach the server.');
      setLoading(false);
    });
  };

  useEffect(() => {
    if (repoId && !content && !loading) {
      generateDocs();
    }
  }, [repoId]);

  if (!repoId) return <div className="flex-1 flex items-center justify-center text-muted-foreground p-8 text-sm">Please select a repository.</div>;

  return (
    <div className="flex flex-col h-full w-full max-w-6xl mx-auto p-8 overflow-y-auto">
      <div className="mb-8 flex items-center justify-between shrink-0">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight mb-2">Documentation Generation</h1>
          <p className="text-muted-foreground text-sm">AI-generated documentation based on codebase analysis.</p>
        </div>
        <button 
          onClick={generateDocs}
          disabled={loading}
          className="px-4 py-2 text-sm font-medium border border-transparent rounded bg-primary text-primary-foreground hover:bg-primary/90 transition-colors flex items-center gap-2 disabled:opacity-50"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileText className="w-4 h-4" />}
          Regenerate README
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 h-[calc(100%-100px)]">
        {/* Document List */}
        <div className="col-span-1 space-y-3 overflow-y-auto">
          <h2 className="text-sm font-medium text-muted-foreground uppercase tracking-wider mb-2">Available Docs</h2>
          
          <motion.div 
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            className="flex items-center justify-between p-4 rounded-xl border border-primary bg-accent transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <FileText className="w-5 h-5 text-blue-400" />
              <div>
                <div className="font-medium text-sm">README.md</div>
                <div className="text-xs text-muted-foreground">Markdown</div>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <span className={`text-[10px] uppercase tracking-wider font-medium px-2 py-0.5 rounded ${content ? 'bg-green-500/10 text-green-500' : 'bg-yellow-500/10 text-yellow-500'}`}>
                {content ? 'Generated' : 'Pending'}
              </span>
            </div>
          </motion.div>

          <motion.div 
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.1 }}
            className="flex items-center justify-between p-4 rounded-xl border border-panel-border bg-panel opacity-50"
          >
            <div className="flex items-center gap-3">
              <FileText className="w-5 h-5 text-gray-400" />
              <div>
                <div className="font-medium text-sm">API_Reference.md</div>
                <div className="text-xs text-muted-foreground">Markdown</div>
              </div>
            </div>
            <span className="text-[10px] uppercase tracking-wider font-medium px-2 py-0.5 rounded bg-panel border border-panel-border">Soon</span>
          </motion.div>
        </div>

        {/* Preview Pane */}
        <div className="col-span-2 border border-panel-border rounded-xl bg-panel flex flex-col overflow-hidden h-full">
          <div className="p-3 border-b border-panel-border bg-accent flex items-center justify-between">
            <span className="text-sm font-mono text-muted-foreground">README.md preview</span>
          </div>
          <div className="p-6 flex-1 overflow-y-auto prose prose-invert prose-sm max-w-none">
            {loading ? (
              <div className="flex items-center justify-center h-full text-muted-foreground flex-col gap-4">
                <Loader2 className="w-6 h-6 animate-spin" />
                <p>Generating documentation...</p>
              </div>
            ) : content ? (
              <div className="markdown-body">
                <Markdown>{content}</Markdown>
              </div>
            ) : (
              <div className="flex items-center justify-center h-full text-muted-foreground">
                Click regenerate to build README.md
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
