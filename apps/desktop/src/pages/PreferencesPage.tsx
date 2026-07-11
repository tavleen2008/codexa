import React from 'react';
import { PageHeader } from '../components/common/PageHeader';
import { SectionTitle } from '../components/common/SectionTitle';
import { Input } from '../components/ui/Input';

export function PreferencesPage() {
  return (
    <div className="flex flex-col h-full max-w-3xl w-full p-6 overflow-y-auto">
      <PageHeader 
        title="Preferences" 
        description="Manage your application settings and preferences."
        className="border-b border-border mb-8"
      />

      <div className="space-y-10">
        <section>
          <SectionTitle title="Appearance" description="Customize the look and feel of Codexa." />
          <div className="space-y-4 max-w-md">
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-primary">Theme</label>
              <select className="flex h-10 w-full rounded-md border border-border bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-border">
                <option>System (Default)</option>
                <option>Dark</option>
                <option>Light</option>
              </select>
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-primary">UI Font Size</label>
              <select className="flex h-10 w-full rounded-md border border-border bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-border">
                <option>Small</option>
                <option>Medium</option>
                <option>Large</option>
              </select>
            </div>
          </div>
        </section>

        <section>
          <SectionTitle title="Editor" description="Configure the code editor behavior." />
          <div className="space-y-4 max-w-md">
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-primary">Editor Font Family</label>
              <Input defaultValue="JetBrains Mono, monospace" />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-primary">Tab Size</label>
              <select className="flex h-10 w-full rounded-md border border-border bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-border">
                <option>2 Spaces</option>
                <option>4 Spaces</option>
              </select>
            </div>
            <div className="flex items-center gap-2 mt-4">
              <input type="checkbox" id="autosave" defaultChecked className="rounded border-border bg-background text-primary focus:ring-1 focus:ring-border" />
              <label htmlFor="autosave" className="text-sm text-primary">Enable Auto Save</label>
            </div>
            <div className="flex items-center gap-2">
              <input type="checkbox" id="wordwrap" className="rounded border-border bg-background text-primary focus:ring-1 focus:ring-border" />
              <label htmlFor="wordwrap" className="text-sm text-primary">Enable Word Wrap</label>
            </div>
            <div className="flex items-center gap-2">
              <input type="checkbox" id="minimap" className="rounded border-border bg-background text-primary focus:ring-1 focus:ring-border" />
              <label htmlFor="minimap" className="text-sm text-primary">Show Minimap</label>
            </div>
          </div>
        </section>

        <section>
          <SectionTitle title="Offline Judge" description="Configure offline execution settings." />
          <div className="space-y-4 max-w-md">
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-primary">Java Path</label>
              <Input placeholder="/usr/bin/java" />
              <p className="text-xs text-muted">Path to the Java executable. Leave blank to use system default.</p>
            </div>
          </div>
        </section>

        <section>
          <SectionTitle title="AI Features" description="Configure AI API keys for code review and summaries." />
          <div className="space-y-4 max-w-md">
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-primary">Gemini API Key</label>
              <Input type="password" placeholder="AIzaSy..." />
            </div>
          </div>
        </section>

        <section>
          <SectionTitle title="Storage" description="Manage your local data." />
          <div className="space-y-2">
            <p className="text-sm text-secondary">Database Location: <span className="font-mono text-muted text-xs">~/.codexa/data.db</span></p>
            <div className="flex gap-3 pt-2">
              <button className="text-sm text-accent hover:underline">Export Backup</button>
              <span className="text-border">|</span>
              <button className="text-sm text-accent hover:underline">Import Backup</button>
            </div>
          </div>
        </section>

        <section className="pb-8">
          <SectionTitle title="About Codexa" />
          <div className="space-y-2 text-sm text-secondary">
            <p>Version: 0.1.0</p>
            <p><a href="#" className="text-accent hover:underline">View on GitHub</a></p>
            <p><a href="#" className="text-accent hover:underline">License</a></p>
          </div>
        </section>
      </div>
    </div>
  );
}
