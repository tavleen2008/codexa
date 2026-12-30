import { useState } from 'react';
import { aiService, type AISettings } from '../../services/ai.service';
import { SectionTitle } from '../common/SectionTitle';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';

const PRESETS = [
  { name: 'llama-server', url: 'http://127.0.0.1:8080/v1/chat/completions' },
  { name: 'Ollama', url: 'http://127.0.0.1:11434/v1/chat/completions' },
  { name: 'LM Studio', url: 'http://127.0.0.1:1234/v1/chat/completions' },
];

export function AISettingsSection() {
  const [settings, setSettings] = useState(() => aiService.getSettings());
  const [status, setStatus] = useState('');
  const [testing, setTesting] = useState(false);

  // Every change is saved immediately.
  const update = (change: Partial<AISettings>) => {
    const next = { ...settings, ...change };
    setSettings(next);
    setStatus('');
    aiService.saveSettings(next);
  };

  const testConnection = async () => {
    setTesting(true);
    setStatus('Testing...');
    const startedAt = Date.now();
    try {
      const reply = await aiService.generateJson('Reply only with JSON.', 'Return {"ok": true}', {
        ...settings,
        enabled: true,
      });
      JSON.parse(reply);
      setStatus(`Connected. Replied in ${((Date.now() - startedAt) / 1000).toFixed(1)} s.`);
    } catch (error) {
      setStatus(`Failed: ${error instanceof Error ? error.message : String(error)}`);
    } finally {
      setTesting(false);
    }
  };

  return (
    <section>
      <SectionTitle title="AI Features" description="Optional. Use a model running on your own machine." />
      <div className="space-y-4 max-w-md">
        <label className="flex items-center gap-2 text-sm font-medium text-primary">
          <input type="checkbox" checked={settings.enabled} onChange={(e) => update({ enabled: e.target.checked })} />
          Enable AI (review, notes, parsing fallback)
        </label>
        <div className="flex gap-2">
          {PRESETS.map((preset) => (
            <Button key={preset.name} size="sm" variant={settings.url === preset.url ? 'default' : 'outline'} onClick={() => update({ url: preset.url })}>
              {preset.name}
            </Button>
          ))}
        </div>
        <label className="flex flex-col gap-1.5 text-sm font-medium text-primary">
          Server URL
          <Input value={settings.url} onChange={(e) => update({ url: e.target.value })} />
        </label>
        <label className="flex flex-col gap-1.5 text-sm font-medium text-primary">
          Model name
          <Input value={settings.model} onChange={(e) => update({ model: e.target.value })} />
        </label>
        <label className="flex flex-col gap-1.5 text-sm font-medium text-primary">
          Timeout (seconds)
          <Input type="number" min={10} value={settings.timeoutSec} onChange={(e) => update({ timeoutSec: Number(e.target.value) || 60 })} />
        </label>
        <Button size="sm" variant="outline" disabled={testing} onClick={testConnection}>Test Connection</Button>
        {status && <p className="text-xs text-muted">{status}</p>}
      </div>
    </section>
  );
}
