import re

with open("src/components/Chat.tsx", "r") as f:
    content = f.read()

# Replace imports
content = content.replace("import { motion } from 'motion/react';", "import { motion, AnimatePresence } from 'motion/react';\nimport { FileCode2, ChevronUp, X, Check } from 'lucide-react';")

# Add state variables
state_vars = """  const [isTyping, setIsTyping] = useState(false);
  const [repoFiles, setRepoFiles] = useState<string[]>([]);
  const [selectedFiles, setSelectedFiles] = useState<string[]>([]);
  const [showFilePicker, setShowFilePicker] = useState(false);
  const [fileSearch, setFileSearch] = useState('');"""
content = content.replace("  const [isTyping, setIsTyping] = useState(false);", state_vars)

# Update useEffect
use_effect = """  useEffect(() => {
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
  }, [repoId]);"""
content = re.sub(r"  useEffect\(\(\) => \{.*?  \}, \[repoId\]\);", use_effect, content, flags=re.DOTALL)

# Update handleSend to include selectedFiles
content = content.replace("body: JSON.stringify({ message: text })", "body: JSON.stringify({ message: text, selectedFiles })")

# Add toggleFile function
toggle_func = """  const toggleFile = (file: string) => {
    setSelectedFiles(prev => prev.includes(file) ? prev.filter(f => f !== file) : [...prev, file]);
  };
  const filteredFiles = repoFiles.filter(f => f.toLowerCase().includes(fileSearch.toLowerCase())).slice(0, 50);

  if (!repoId) {"""
content = content.replace("  if (!repoId) {", toggle_func)

# Replace the input form to add the file picker
form_html = """        <div className="mb-3 relative">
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
          <input"""

content = content.replace("""        <form onSubmit={(e) => { e.preventDefault(); handleSend(input); }} className="relative flex items-center">
          <div className="absolute left-4 text-muted-foreground pointer-events-none flex items-center gap-1.5">
            <Command className="w-4 h-4" />
          </div>
          <input""", form_html)

with open("src/components/Chat.tsx", "w") as f:
    f.write(content)
