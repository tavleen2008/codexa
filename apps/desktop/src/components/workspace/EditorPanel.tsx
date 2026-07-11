import React from 'react';

export function EditorPanel() {
  return (
    <div className="flex-1 flex flex-col bg-background/50 overflow-hidden relative">
      <div className="flex-1 flex overflow-hidden">
        {/* Line Numbers */}
        <div className="w-12 shrink-0 bg-transparent flex flex-col items-end pr-4 py-4 text-xs font-mono text-muted/70 select-none border-r border-border/30">
          {[...Array(17)].map((_, i) => (
            <div key={i} className="leading-6">{i + 1}</div>
          ))}
        </div>
        
        {/* Code Content */}
        <div className="flex-1 overflow-auto p-4 text-xs font-mono leading-6">
          <div className="text-primary"><span className="text-[#c678dd]">import</span> java.util.*;</div>
          <div><br/></div>
          <div className="text-primary"><span className="text-[#c678dd]">class</span> <span className="text-[#e5c07b]">Solution</span> {'{'}</div>
          <div className="pl-4 text-primary">
            <span className="text-[#c678dd]">public</span> <span className="text-[#e5c07b]">int</span>[] <span className="text-[#61afef]">twoSum</span>(<span className="text-[#e5c07b]">int</span>[] nums, <span className="text-[#e5c07b]">int</span> target) {'{'}
          </div>
          <div className="pl-8 text-primary">
            <span className="text-[#e5c07b]">Map</span>&lt;<span className="text-[#e5c07b]">Integer</span>, <span className="text-[#e5c07b]">Integer</span>&gt; map = <span className="text-[#c678dd]">new</span> <span className="text-[#e5c07b]">HashMap</span>&lt;&gt;();
          </div>
          <div><br/></div>
          <div className="pl-8 text-primary">
            <span className="text-[#c678dd]">for</span> (<span className="text-[#e5c07b]">int</span> i = <span className="text-[#d19a66]">0</span>; i &lt; nums.length; i++) {'{'}
          </div>
          <div className="pl-12 text-primary">
            <span className="text-[#e5c07b]">int</span> complement = target - nums[i];
          </div>
          <div className="pl-12 text-primary">
            <span className="text-[#c678dd]">if</span> (map.<span className="text-[#61afef]">containsKey</span>(complement)) {'{'}
          </div>
          <div className="pl-16 text-primary">
            <span className="text-[#c678dd]">return</span> <span className="text-[#c678dd]">new</span> <span className="text-[#e5c07b]">int</span>[]{'{'}map.<span className="text-[#61afef]">get</span>(complement), i{'}'};
          </div>
          <div className="pl-12 text-primary">{'}'}</div>
          <div className="pl-12 text-primary">
            map.<span className="text-[#61afef]">put</span>(nums[i], i);
          </div>
          <div className="pl-8 text-primary">{'}'}</div>
          <div><br/></div>
          <div className="pl-8 text-primary">
            <span className="text-[#c678dd]">return</span> <span className="text-[#c678dd]">new</span> <span className="text-[#e5c07b]">int</span>[]{'{}'}; <span className="text-muted italic">// should never reach here</span>
          </div>
          <div className="pl-4 text-primary">{'}'}</div>
          <div className="text-primary">{'}'}</div>
        </div>
      </div>
      
      {/* Status bar */}
      <div className="flex justify-end items-center px-4 h-8 bg-surface border-t border-border/50 text-[10px] text-muted font-mono gap-6">
        <span>Ln 1, Col 1</span>
        <span>Spaces: 4</span>
        <span>UTF-8</span>
        <span>LF</span>
        <span>Java</span>
      </div>
    </div>
  );
}
