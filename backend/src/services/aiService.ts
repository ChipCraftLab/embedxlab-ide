import path from 'path';
import fs from 'fs-extra';
import { AIContextBuilder, EmbeddedAIContext } from './aiContextBuilder';
import { offlineExpertEngine } from './ai/OfflineExpertEngine';

export type AIProviderType = 'gemini' | 'openai' | 'anthropic' | 'ollama' | 'offline' | 'offline-expert';

export interface AISettingsConfig {
  provider: AIProviderType;
  model: string;
  apiKey?: string;
  ollamaUrl?: string;
  temperature?: number;
  maxTokens?: number;
}

export interface AIChatRequest {
  query: string;
  context?: EmbeddedAIContext;
  history?: Array<{ role: 'user' | 'assistant'; content: string }>;
  provider?: AIProviderType;
  model?: string;
}

export interface AIChatResponse {
  success: boolean;
  message: string;
  provider: AIProviderType;
  model: string;
  isOffline?: boolean;
  source?: string;
  error?: string;
}

export class AIService {
  private settingsFile = path.resolve(process.cwd(), 'cache/ai_settings.json');
  private currentSettings: AISettingsConfig = {
    provider: 'offline',
    model: 'embedded-expert-v1',
    ollamaUrl: 'http://localhost:11434',
    temperature: 0.2,
    maxTokens: 2048
  };

  constructor() {
    this.loadSettings();
  }

  private loadSettings(): void {
    try {
      if (fs.existsSync(this.settingsFile)) {
        const saved = fs.readJsonSync(this.settingsFile);
        this.currentSettings = { ...this.currentSettings, ...saved };
      }
    } catch (err) {
      console.warn('Could not load AI settings, using defaults:', err);
    }
  }

  public saveSettings(settings: Partial<AISettingsConfig>): AISettingsConfig {
    this.currentSettings = { ...this.currentSettings, ...settings };
    try {
      fs.ensureDirSync(path.dirname(this.settingsFile));
      fs.writeJsonSync(this.settingsFile, this.currentSettings, { spaces: 2 });
    } catch (err) {
      console.error('Failed to write AI settings:', err);
    }
    return this.getSettings();
  }

  public getSettings(): AISettingsConfig {
    return { ...this.currentSettings };
  }

  /**
   * Main completion router across providers with hybrid zero-token local intercept
   */
  public async generateChatCompletion(req: AIChatRequest): Promise<AIChatResponse> {
    const provider = req.provider || this.currentSettings.provider;
    const model = req.model || this.currentSettings.model;
    const context = req.context || {};

    // 1. Direct offline mode
    if (provider === 'offline' || provider === 'offline-expert') {
      return this.generateOfflineResponse(req.query, context);
    }

    // 2. Hybrid intercept: if user query is a specific register/pin/build error, resolve instantly with 0 tokens
    if (offlineExpertEngine.canHandleLocally(req.query, context)) {
      const localResult = offlineExpertEngine.resolve(req.query, context);
      if (localResult.handled && localResult.confidence === 'exact') {
        return {
          success: true,
          message: localResult.markdown,
          provider: 'offline',
          model: 'offline-expert-heuristic',
          isOffline: true,
          source: 'Zero-Token Offline KB Intercept'
        };
      }
    }

    const systemPrompt = AIContextBuilder.buildSystemPrompt(context);
    const userMessage = AIContextBuilder.buildUserMessage(req.query, context);

    try {
      switch (provider) {
        case 'gemini':
          return await this.callGemini(userMessage, systemPrompt, model, req.history);
        case 'openai':
          return await this.callOpenAI(userMessage, systemPrompt, model, req.history);
        case 'anthropic':
          return await this.callAnthropic(userMessage, systemPrompt, model, req.history);
        case 'ollama':
          return await this.callOllama(userMessage, systemPrompt, model, req.history);
        default:
          return this.generateOfflineResponse(req.query, context);
      }
    } catch (err: any) {
      console.error(`AI Provider error (${provider}):`, err);
      // Seamless fallback to offline embedded expert
      const fallback = this.generateOfflineResponse(req.query, context);
      fallback.error = `Provider ${provider} failed (${err.message}). Showing offline embedded expert recommendation.`;
      return fallback;
    }
  }

  /**
   * Google Gemini completion with intelligent model alias resolution and automatic fallbacks
   */
  private async callGemini(
    userMessage: string,
    systemPrompt: string,
    modelName: string = 'gemini-1.5-flash-latest',
    history?: Array<{ role: 'user' | 'assistant'; content: string }>
  ): Promise<AIChatResponse> {
    const apiKey = this.currentSettings.apiKey || process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error('Gemini API key is not configured. Please enter your API key in AI Settings.');
    }

    const cleanModel = (modelName || 'gemini-1.5-flash').replace(/^models\//, '').trim();

    const contents: any[] = [];
    if (history && history.length > 0) {
      for (const h of history.slice(-6)) {
        contents.push({
          role: h.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: h.content }]
        });
      }
    }
    contents.push({
      role: 'user',
      parts: [{ text: `${systemPrompt}\n\n${userMessage}` }]
    });

    const bodyPayload = JSON.stringify({
      contents,
      generationConfig: {
        temperature: this.currentSettings.temperature ?? 0.2,
        maxOutputTokens: this.currentSettings.maxTokens ?? 2048
      }
    });

    const candidates = Array.from(
      new Set([
        cleanModel,
        'gemini-3.6-flash',
        'gemini-3.5-flash',
        'gemini-3.7-flash',
        'gemini-flash-latest',
        'gemini-3.1-flash-lite',
        'gemini-pro-latest'
      ])
    );

    let lastError = '';

    for (const cand of candidates) {
      for (const apiVer of ['v1beta', 'v1']) {
        const endpoint = `https://generativelanguage.googleapis.com/${apiVer}/models/${cand}:generateContent?key=${apiKey}`;
        try {
          const response = await fetch(endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: bodyPayload
          });

          if (response.ok) {
            const data = await response.json();
            const candidate = data.candidates?.[0]?.content?.parts?.[0]?.text;
            if (candidate) {
              return {
                success: true,
                message: candidate,
                provider: 'gemini',
                model: cand
              };
            }
          } else {
            const errText = await response.text();
            lastError = `Gemini API error (${response.status}): ${errText}`;
            if (response.status === 404 || errText.includes('not found') || errText.includes('not supported')) {
              continue;
            } else {
              throw new Error(`Gemini API error (${response.status}): ${errText}`);
            }
          }
        } catch (fetchErr: any) {
          if (fetchErr.message && (fetchErr.message.includes('403') || fetchErr.message.includes('API key not valid'))) {
            throw fetchErr;
          }
          lastError = fetchErr.message;
        }
      }
    }

    throw new Error(lastError || `Unable to find a supported Gemini model for your API key. Please check your Google AI Studio key.`);
  }

  /**
   * OpenAI completion
   */
  private async callOpenAI(
    userMessage: string,
    systemPrompt: string,
    modelName: string = 'gpt-4o-mini',
    history?: Array<{ role: 'user' | 'assistant'; content: string }>
  ): Promise<AIChatResponse> {
    const apiKey = this.currentSettings.apiKey || process.env.OPENAI_API_KEY;
    if (!apiKey) {
      throw new Error('OpenAI API key is not configured. Please enter your API key in AI Settings.');
    }

    const messages = [{ role: 'system', content: systemPrompt }];
    if (history && history.length > 0) {
      for (const h of history.slice(-6)) {
        messages.push({ role: h.role, content: h.content });
      }
    }
    messages.push({ role: 'user', content: userMessage });

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: modelName,
        messages,
        temperature: this.currentSettings.temperature || 0.2,
        max_tokens: this.currentSettings.maxTokens || 2048
      })
    });

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`OpenAI API error (${response.status}): ${errText}`);
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content;
    if (!content) {
      throw new Error('Empty response received from OpenAI.');
    }

    return {
      success: true,
      message: content,
      provider: 'openai',
      model: modelName
    };
  }

  /**
   * Anthropic Claude completion
   */
  private async callAnthropic(
    userMessage: string,
    systemPrompt: string,
    modelName: string = 'claude-3-5-sonnet-20240620',
    history?: Array<{ role: 'user' | 'assistant'; content: string }>
  ): Promise<AIChatResponse> {
    const apiKey = this.currentSettings.apiKey || process.env.ANTHROPIC_API_KEY;
    if (!apiKey) {
      throw new Error('Anthropic API key is not configured. Please enter your API key in AI Settings.');
    }

    const messages = [];
    if (history && history.length > 0) {
      for (const h of history.slice(-6)) {
        messages.push({ role: h.role, content: h.content });
      }
    }
    messages.push({ role: 'user', content: userMessage });

    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: modelName,
        system: systemPrompt,
        messages,
        max_tokens: this.currentSettings.maxTokens || 2048
      })
    });

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`Anthropic API error (${response.status}): ${errText}`);
    }

    const data = await response.json();
    const content = data.content?.[0]?.text;
    if (!content) {
      throw new Error('Empty response received from Anthropic.');
    }

    return {
      success: true,
      message: content,
      provider: 'anthropic',
      model: modelName
    };
  }

  /**
   * Local Ollama completion
   */
  private async callOllama(
    userMessage: string,
    systemPrompt: string,
    modelName: string = 'qwen2.5-coder:7b',
    history?: Array<{ role: 'user' | 'assistant'; content: string }>
  ): Promise<AIChatResponse> {
    const baseUrl = this.currentSettings.ollamaUrl || 'http://localhost:11434';
    const endpoint = `${baseUrl.replace(/\/$/, '')}/api/chat`;

    const messages = [{ role: 'system', content: systemPrompt }];
    if (history && history.length > 0) {
      for (const h of history.slice(-6)) {
        messages.push({ role: h.role, content: h.content });
      }
    }
    messages.push({ role: 'user', content: userMessage });

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: modelName,
        messages,
        stream: false,
        options: {
          temperature: this.currentSettings.temperature || 0.2
        }
      })
    });

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`Ollama connection error (${response.status}) at ${baseUrl}: ${errText}`);
    }

    const data = await response.json();
    const content = data.message?.content;
    if (!content) {
      throw new Error('Empty response received from Ollama.');
    }

    return {
      success: true,
      message: content,
      provider: 'ollama',
      model: modelName
    };
  }

  /**
   * Built-in Offline Embedded Engineering Heuristic Generator
   */
  private generateOfflineResponse(query: string, context: EmbeddedAIContext): AIChatResponse {
    const result = offlineExpertEngine.resolve(query, context);
    return {
      success: true,
      message: result.markdown,
      provider: 'offline',
      model: 'offline-expert-v1',
      isOffline: true,
      source: `Offline Embedded KB (${result.mcu || 'Generic Cortex-M'})`
    };
  }

  /**
   * Health check and model list for providers
   */
  public async getAvailableModels(): Promise<{ provider: AIProviderType; models: string[]; connected: boolean }[]> {
    // Query live Gemini models if API key exists
    const geminiKey = this.currentSettings.apiKey || process.env.GEMINI_API_KEY;
    let geminiModels = ['gemini-3.6-flash', 'gemini-3.5-flash', 'gemini-3.7-flash', 'gemini-flash-latest', 'gemini-pro-latest'];
    let geminiConnected = Boolean(geminiKey);

    if (geminiKey) {
      try {
        const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${geminiKey}`, { signal: AbortSignal.timeout(2500) });
        if (res.ok) {
          const data = await res.json();
          const fetched = (data.models || [])
            .filter((m: any) => m.supportedGenerationMethods?.includes('generateContent'))
            .map((m: any) => m.name.replace(/^models\//, ''));
          if (fetched.length > 0) {
            geminiModels = fetched;
            geminiConnected = true;
          }
        }
      } catch {}
    }

    const list: { provider: AIProviderType; models: string[]; connected: boolean }[] = [
      {
        provider: 'offline',
        models: ['embedded-expert-v1 (Built-in)', 'cmsis-baremetal-v1', 'mbed-ce-assistant-v1'],
        connected: true
      },
      {
        provider: 'gemini',
        models: geminiModels,
        connected: geminiConnected
      },
      {
        provider: 'openai',
        models: ['gpt-4o-mini', 'gpt-4o', 'gpt-3.5-turbo'],
        connected: Boolean(this.currentSettings.apiKey || process.env.OPENAI_API_KEY)
      },
      {
        provider: 'anthropic',
        models: ['claude-3-5-sonnet-20240620', 'claude-3-haiku-20240307'],
        connected: Boolean(this.currentSettings.apiKey || process.env.ANTHROPIC_API_KEY)
      }
    ];

    // Check Ollama locally
    try {
      const ollamaUrl = this.currentSettings.ollamaUrl || 'http://localhost:11434';
      const res = await fetch(`${ollamaUrl.replace(/\/$/, '')}/api/tags`, { signal: AbortSignal.timeout(1200) });
      if (res.ok) {
        const data = await res.json();
        const models = (data.models || []).map((m: any) => m.name || m.model);
        list.push({
          provider: 'ollama',
          models: models.length > 0 ? models : ['qwen2.5-coder:7b', 'deepseek-coder:6.7b', 'starcoder2:3b'],
          connected: true
        });
      } else {
        list.push({
          provider: 'ollama',
          models: ['qwen2.5-coder:7b', 'deepseek-coder:6.7b'],
          connected: false
        });
      }
    } catch {
      list.push({
        provider: 'ollama',
        models: ['qwen2.5-coder:7b', 'deepseek-coder:6.7b'],
        connected: false
      });
    }

    return list;
  }
}

export const aiService = new AIService();
