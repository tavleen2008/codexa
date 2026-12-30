export interface AISettings {
  enabled: boolean;
  url: string;
  model: string;
  temperature: number;
  timeoutSec: number;
}

const STORAGE_KEY = 'codexa_ai_settings';

export class AIService {
  private static instance: AIService;

  private constructor() {}

  public static getInstance(): AIService {
    if (!AIService.instance) {
      AIService.instance = new AIService();
    }
    return AIService.instance;
  }

  public getSettings(): AISettings {
    const defaults: AISettings = {
      enabled: false,
      url: 'http://127.0.0.1:8080/v1/chat/completions',
      model: 'qwen',
      temperature: 0.1,
      timeoutSec: 60,
    };
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      return saved ? { ...defaults, ...JSON.parse(saved) } : defaults;
    } catch {
      return defaults;
    }
  }

  public saveSettings(settings: AISettings): void {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  }

  /**
   * Asks the user's OpenAI-compatible server for JSON.
   * Throws if AI is off, the request fails or it times out.
   */
  public async generateJson(
    systemPrompt: string,
    userMessage: string,
    settings: AISettings = this.getSettings(),
    maxTokens?: number,
  ): Promise<string> {
    if (!settings.enabled) {
      throw new Error('AI is turned off. Enable it in Preferences.');
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), settings.timeoutSec * 1000);
    const send = (jsonMode: boolean) =>
      fetch(settings.url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: settings.model,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userMessage },
          ],
          temperature: settings.temperature,
          ...(maxTokens ? { max_tokens: maxTokens } : {}),
          ...(jsonMode ? { response_format: { type: 'json_object' } } : {}),
        }),
        signal: controller.signal,
      });

    try {
      let response = await send(true);
      // Some servers reject response_format; the prompts already ask for JSON.
      if (response.status === 400) response = await send(false);
      if (!response.ok) {
        throw new Error(`AI Request Failed: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();
      const content: string | undefined = data.choices?.[0]?.message?.content;
      if (!content) throw new Error('AI returned empty response.');

      // Strip a ```json fence if the model added one.
      const fenced = /^\s*```(?:json)?\s*([\s\S]*?)\s*```\s*$/.exec(content);
      return fenced ? fenced[1] : content;
    } catch (err: any) {
      if (err.name === 'AbortError') {
        throw new Error(`AI took longer than ${settings.timeoutSec} seconds.`);
      }
      throw err;
    } finally {
      clearTimeout(timeoutId);
    }
  }
}

export const aiService = AIService.getInstance();
