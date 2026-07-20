export interface AISettings {
  url: string;
  model: string;
  temperature: number;
}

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
    const defaultSettings: AISettings = {
      url: 'http://127.0.0.1:8080/v1/chat/completions',
      model: 'qwen', // default
      temperature: 0.1,
    };

    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        const saved = window.localStorage.getItem('codexa_ai_settings');
        if (saved) {
          return { ...defaultSettings, ...JSON.parse(saved) };
        }
      }
    } catch {
      // ignore
    }
    return defaultSettings;
  }

  /**
   * Sends a prompt to the llama-server to generate JSON.
   * Throws an error if the request fails or times out.
   */
  public async generateJson(systemPrompt: string, userMessage: string): Promise<string> {
    const settings = this.getSettings();
    
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 60000); // 15 seconds timeout

    try {
      const response = await fetch(settings.url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: settings.model,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userMessage },
          ],
          temperature: settings.temperature,
          response_format: { type: 'json_object' }
        }),
        signal: controller.signal
      });

      if (!response.ok) {
        throw new Error(`AI Request Failed: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();
      const content = data.choices?.[0]?.message?.content;
      if (!content) {
        throw new Error('AI returned empty response.');
      }

      return content;
    } catch (err: any) {
      if (err.name === 'AbortError') {
        throw new Error('AI Parser Timeout: The request took longer than 60 seconds.');
      }
      throw err;
    } finally {
      clearTimeout(timeoutId);
    }
  }
}

export const aiService = AIService.getInstance();
