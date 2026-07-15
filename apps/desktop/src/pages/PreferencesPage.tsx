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
