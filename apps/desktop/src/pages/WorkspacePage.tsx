import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Play, Sparkles, Copy, ExternalLink, ChevronDown, ChevronRight, Pin, MoreVertical, Star, X, Plus } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '../components/ui/Tabs';
import { EditorPanel } from '../components/workspace/EditorPanel';
import { cn } from '../lib/utils';

export function WorkspacePage() {
  const navigate = useNavigate();
  const [statementCollapsed, setStatementCollapsed] = useState(false);

  return (
    <div className="flex flex-col h-full w-full bg-background overflow-hidden">
      {/* Top Navigation / Toolbar */}
      <header className="flex items-center justify-between px-4 h-14 border-b border-border shrink-0 bg-sidebar/50">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigate('/library')} className="h-8 w-8 text-secondary">
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <div className="flex items-center gap-3">
            <h1 className="font-semibold text-primary text-base">Two Sum</h1>
            <Star className="w-4 h-4 text-muted cursor-pointer hover:text-primary" />
            <Badge variant="success" className="bg-success/20 text-success rounded-full px-3 py-0.5 font-medium">Easy</Badge>
            <span className="text-xs text-muted flex items-center gap-1.5 hover:text-primary cursor-pointer transition-colors">
              <ExternalLink className="w-3.5 h-3.5" />
              LeetCode
            </span>
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" className="h-9 px-4 gap-2 border-border/80 bg-surface hover:bg-surface-elevated">
            <Play className="w-4 h-4 text-primary" />
            <div className="flex flex-col items-start leading-none gap-0.5">
              <span className="text-sm font-medium">Run</span>
              <span className="text-[9px] text-muted font-mono">Ctrl + Enter</span>
            </div>
          </Button>
          <Button variant="outline" size="sm" className="h-9 px-4 gap-2 border-border/80 bg-surface hover:bg-surface-elevated">
            <Sparkles className="w-4 h-4 text-accent" />
            <div className="flex flex-col items-start leading-none gap-0.5">
              <span className="text-sm font-medium">AI Review</span>
              <span className="text-[9px] text-muted font-mono">Ctrl + Shift + Enter</span>
            </div>
          </Button>
          <div className="w-px h-6 bg-border mx-1" />
          <Button variant="ghost" size="sm" className="h-9 gap-2 text-secondary hover:text-primary">
            <Copy className="w-4 h-4" />
            Copy Solution
          </Button>
          <Button variant="ghost" size="sm" className="h-9 gap-2 text-secondary hover:text-primary">
            <ExternalLink className="w-4 h-4" />
            Open Original
          </Button>
          <Button variant="ghost" size="icon" className="h-9 w-9 text-secondary">
            <MoreVertical className="w-4 h-4" />
          </Button>
        </div>
      </header>

      {/* Main Workspace Area */}
      <div className="flex flex-1 min-h-0 p-2 gap-2 bg-background">
        
        {/* Left Column: Problem Statement Panel */}
        <div className={cn(
          "flex flex-col bg-surface border border-border rounded-lg overflow-hidden shrink-0 transition-all duration-300 ease-in-out",
          statementCollapsed ? "w-12" : "w-[42%]"
        )}>
          <div 
            className="flex items-center justify-between px-3 h-11 border-b border-border bg-surface/50 cursor-pointer hover:bg-surface-elevated/50 select-none"
            onClick={() => setStatementCollapsed(!statementCollapsed)}
          >
            {!statementCollapsed && (
              <div className="flex items-center gap-2 text-sm font-medium text-secondary">
                <ChevronDown className="w-4 h-4" />
                Problem Statement
              </div>
            )}
            {statementCollapsed && (
              <ChevronRight className="w-4 h-4 mx-auto text-secondary" />
            )}
            {!statementCollapsed && <Pin className="w-3.5 h-3.5 text-muted" />}
          </div>
          
          {!statementCollapsed && (
            <div className="flex-1 p-5 overflow-y-auto prose prose-sm prose-invert max-w-none text-secondary">
              <p>Given an array of integers <code className="bg-surface-elevated px-1.5 py-0.5 rounded text-primary">nums</code> and an integer <code className="bg-surface-elevated px-1.5 py-0.5 rounded text-primary">target</code>, return indices of the two numbers such that they add up to <code className="bg-surface-elevated px-1.5 py-0.5 rounded text-primary">target</code>.</p>
              <p>You may assume that each input would have <strong>exactly one solution</strong>, and you may not use the same element twice.</p>
              
              <h4 className="text-primary mt-6 mb-3 font-medium text-sm">Example 1:</h4>
              <pre className="bg-surface-elevated/50 border border-border/50 p-4 rounded-md text-secondary font-mono text-xs mb-6">
                <span className="text-primary font-medium">Input:</span> nums = [2,7,11,15], target = 9<br/>
                <span className="text-primary font-medium">Output:</span> [0,1]<br/>
                <span className="text-primary font-medium">Explanation:</span> Because nums[0] + nums[1] == 9, we return [0, 1].
              </pre>
              
              <h4 className="text-primary mt-6 mb-3 font-medium text-sm">Example 2:</h4>
              <pre className="bg-surface-elevated/50 border border-border/50 p-4 rounded-md text-secondary font-mono text-xs mb-6">
                <span className="text-primary font-medium">Input:</span> nums = [3,2,4], target = 6<br/>
                <span className="text-primary font-medium">Output:</span> [1,2]<br/>
              </pre>
              
              <div className="mt-8 flex items-center gap-3">
                <span className="text-xs text-muted">Constraints:</span>
                <div className="flex flex-wrap gap-2">
                  <span className="bg-surface-elevated px-2 py-1 rounded border border-border/50 text-[10px] font-mono">2 &lt;= nums.length &lt;= 10^4</span>
                  <span className="bg-surface-elevated px-2 py-1 rounded border border-border/50 text-[10px] font-mono">-10^9 &lt;= nums[i] &lt;= 10^9</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Editor & Tabs */}
        <div className="flex-1 flex flex-col min-w-0 gap-2">
          
          {/* Top Half: Editor Panel */}
          <div className="flex flex-col h-[60%] bg-surface border border-border rounded-lg overflow-hidden shadow-sm">
            {/* Editor Tabs/Header */}
            <div className="flex items-center h-10 border-b border-border bg-surface/50 px-2 gap-1 overflow-x-auto">
              <div className="flex items-center gap-1.5 px-3 py-1 text-xs bg-surface-elevated border border-border rounded-md text-primary cursor-pointer hover:bg-border/50 transition-colors mr-2">
                Java <ChevronDown className="w-3.5 h-3.5 text-muted" />
              </div>
              <div className="flex items-center gap-2 px-4 py-1.5 text-xs text-primary border-r border-border/50 bg-background/50 rounded-t-md">
                Solution.java <X className="w-3.5 h-3.5 text-muted hover:text-primary cursor-pointer" />
              </div>
              <div className="flex items-center justify-center w-8 h-8 rounded hover:bg-surface-elevated cursor-pointer">
                <Plus className="w-4 h-4 text-muted" />
              </div>
            </div>
            <EditorPanel />
          </div>

          {/* Bottom Half: Tabs */}
          <div className="flex flex-col flex-1 bg-surface border border-border rounded-lg overflow-hidden shadow-sm">
            <Tabs defaultValue="testcases" className="flex flex-col h-full">
              <div className="flex items-center justify-between border-b border-border bg-surface/50 pr-4">
                <TabsList className="bg-transparent h-10 p-0 rounded-none">
                  <TabsTrigger value="testcases" className="text-xs h-10 px-6 data-[state=active]:bg-background data-[state=active]:border-t-2 data-[state=active]:border-accent rounded-none shadow-none text-secondary data-[state=active]:text-primary border-t-2 border-transparent">
                    <span className="flex items-center gap-2">
                      <span className="text-accent/70 font-mono text-[10px]">T</span> Test Cases
                    </span>
                  </TabsTrigger>
                  <TabsTrigger value="output" className="text-xs h-10 px-6 data-[state=active]:bg-background data-[state=active]:border-t-2 data-[state=active]:border-accent rounded-none shadow-none text-secondary data-[state=active]:text-primary border-t-2 border-transparent">
                    <span className="flex items-center gap-2">
                      <span className="text-muted font-mono text-[10px]">O</span> Output
                    </span>
                  </TabsTrigger>
                  <TabsTrigger value="ai-review" className="text-xs h-10 px-6 data-[state=active]:bg-background data-[state=active]:border-t-2 data-[state=active]:border-accent rounded-none shadow-none text-secondary data-[state=active]:text-primary border-t-2 border-transparent">
                    <span className="flex items-center gap-2">
                      <Sparkles className="w-3.5 h-3.5 text-accent/70" /> AI Review
                    </span>
                  </TabsTrigger>
                  <TabsTrigger value="notes" className="text-xs h-10 px-6 data-[state=active]:bg-background data-[state=active]:border-t-2 data-[state=active]:border-accent rounded-none shadow-none text-secondary data-[state=active]:text-primary border-t-2 border-transparent">
                    <span className="flex items-center gap-2">
                      <span className="text-muted font-mono text-[10px]">N</span> Notes
                    </span>
                  </TabsTrigger>
                </TabsList>
                
                <div className="flex items-center gap-2">
                  <Button variant="ghost" size="sm" className="h-7 text-xs text-secondary hover:text-primary bg-surface-elevated border border-border/50">
                    <Plus className="w-3.5 h-3.5 mr-1.5" />
                    Add Custom Test Case
                  </Button>
                </div>
              </div>
              
              <div className="flex-1 overflow-hidden bg-background">
                <TabsContent value="testcases" className="h-full m-0 overflow-hidden flex">
                  <div className="w-48 flex flex-col border-r border-border p-2 gap-1 bg-surface/30">
                    <button className="flex items-center px-3 py-2 text-xs font-medium bg-surface-elevated text-primary rounded-md border border-border/50 text-left">
                      <div className="w-2 h-2 rounded-full bg-success mr-2.5" />
                      Testcase 1
                    </button>
                    <button className="flex items-center px-3 py-2 text-xs font-medium text-secondary hover:bg-surface-elevated/50 hover:text-primary rounded-md text-left transition-colors">
                      <div className="w-2 h-2 rounded-full bg-muted mr-2.5" />
                      Testcase 2
                    </button>
                    <button className="flex items-center px-3 py-2 text-xs font-medium text-secondary hover:bg-surface-elevated/50 hover:text-primary rounded-md text-left transition-colors">
                      <div className="w-2 h-2 rounded-full bg-muted mr-2.5" />
                      Testcase 3
                    </button>
                  </div>
                  <div className="flex-1 flex flex-col p-5 gap-5 overflow-y-auto">
                    <div className="flex flex-col gap-2">
                      <label className="text-xs font-medium text-secondary">Input</label>
                      <div className="flex flex-col gap-3">
                        <div className="bg-surface border border-border/50 p-3 rounded-md text-xs font-mono text-primary flex flex-col gap-1">
                          <span className="text-muted">nums =</span>
                          <span>[2,7,11,15]</span>
                        </div>
                        <div className="bg-surface border border-border/50 p-3 rounded-md text-xs font-mono text-primary flex flex-col gap-1">
                          <span className="text-muted">target =</span>
                          <span>9</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex flex-col gap-2">
                      <label className="text-xs font-medium text-secondary">Expected Output</label>
                      <div className="bg-surface border border-border/50 p-3 rounded-md text-xs font-mono text-primary">
                        [0,1]
                      </div>
                    </div>
                  </div>
                </TabsContent>
                
                <TabsContent value="output" className="h-full m-0 p-5 overflow-y-auto">
                  <div className="flex flex-col h-full max-w-2xl">
                    <div className="flex justify-between items-center mb-6">
                      <h3 className="text-sm font-medium text-primary">Output</h3>
                      <span className="text-success text-xs font-medium flex items-center gap-1.5"><div className="w-1.5 h-1.5 rounded-full bg-success"></div> Accepted</span>
                    </div>
                    <div className="flex flex-col gap-4">
                      <div>
                        <label className="text-xs text-secondary mb-1.5 block">Your Output</label>
                        <div className="bg-surface p-3 rounded-md border border-border text-xs font-mono text-primary">[0, 1]</div>
                      </div>
                      <div>
                        <label className="text-xs text-secondary mb-1.5 block">Expected Output</label>
                        <div className="bg-surface p-3 rounded-md border border-border text-xs font-mono text-primary">[0, 1]</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-12 mt-8 text-xs">
                      <div>
                        <span className="text-muted block mb-1">Runtime</span>
                        <span className="text-primary font-medium">3 ms</span>
                      </div>
                      <div>
                        <span className="text-muted block mb-1">Memory</span>
                        <span className="text-primary font-medium">42.1 MB</span>
                      </div>
                    </div>
                  </div>
                </TabsContent>

                <TabsContent value="ai-review" className="h-full m-0 p-5 overflow-y-auto">
                  <div className="flex flex-col max-w-2xl h-full">
                    <div className="flex justify-between items-center mb-6">
                      <h3 className="text-sm font-medium text-primary">AI Review</h3>
                      <Button variant="outline" size="sm" className="h-7 text-xs bg-surface-elevated border-border/50">New Review</Button>
                    </div>
                    <div className="space-y-4">
                      <p className="text-sm text-success font-medium">Great job! 🎉</p>
                      <p className="text-sm text-secondary leading-relaxed">
                        Your solution is correct and optimal. You used a HashMap to store the numbers and their indices, which gives O(n) time complexity and O(n) space complexity.
                      </p>
                      
                      <div className="mt-4">
                        <h4 className="text-sm text-primary mb-2">Complexity</h4>
                        <ul className="list-disc pl-5 text-sm text-secondary space-y-1">
                          <li>Time: <code className="font-mono text-xs">O(n)</code></li>
                          <li>Space: <code className="font-mono text-xs">O(n)</code></li>
                        </ul>
                      </div>
                      
                      <div className="mt-4">
                        <h4 className="text-sm text-primary mb-2">Suggestions</h4>
                        <ul className="list-disc pl-5 text-sm text-secondary space-y-1">
                          <li>Consider adding null/empty array checks for better robustness.</li>
                        </ul>
                      </div>
                    </div>
                  </div>
                </TabsContent>

                <TabsContent value="notes" className="h-full m-0 p-5 overflow-y-auto">
                  <textarea 
                    className="w-full h-full bg-transparent resize-none outline-none text-sm text-secondary placeholder:text-muted"
                    placeholder="Write your notes for this problem here... (Markdown supported)"
                  />
                </TabsContent>
              </div>
            </Tabs>
          </div>
        </div>
      </div>
    </div>
  );
}
