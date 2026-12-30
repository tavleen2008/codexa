import React from 'react';
import { PageHeader } from '../components/common/PageHeader';
import { SectionTitle } from '../components/common/SectionTitle';
import { AISettingsSection } from '../components/preferences/AISettingsSection';

export function PreferencesPage() {
  return (
    <div className="flex flex-col h-full max-w-3xl w-full p-6 overflow-y-auto">
      <PageHeader 
        title="Preferences" 
        description="Manage your application settings and preferences."
        className="border-b border-border mb-8"
      />

      <div className="space-y-10">
    
        <AISettingsSection />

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
