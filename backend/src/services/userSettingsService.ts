import path from 'path';
import fs from 'fs-extra';

export interface UserSettings {
  theme: 'dark' | 'tokyo-night' | 'cyberpunk' | 'light' | 'high-contrast';
  accentColor: string;
  editorFontSize: number;
  editorTabSize: number;
  monacoTheme: string;
  githubToken?: string;
  githubUser?: {
    login: string;
    avatar_url: string;
    name: string;
  };
}

const SETTINGS_FILE = path.resolve(process.cwd(), 'cache/user_settings.json');

const DEFAULT_SETTINGS: UserSettings = {
  theme: 'dark',
  accentColor: '#58a6ff',
  editorFontSize: 13,
  editorTabSize: 4,
  monacoTheme: 'vs-dark'
};

export class UserSettingsService {
  private settings: UserSettings = { ...DEFAULT_SETTINGS };

  constructor() {
    this.load();
  }

  private async load() {
    try {
      if (await fs.pathExists(SETTINGS_FILE)) {
        const saved = await fs.readJson(SETTINGS_FILE);
        this.settings = { ...DEFAULT_SETTINGS, ...saved };
      }
    } catch {
      this.settings = { ...DEFAULT_SETTINGS };
    }
  }

  public getSettings(): UserSettings {
    return { ...this.settings };
  }

  public async updateSettings(updates: Partial<UserSettings>): Promise<UserSettings> {
    this.settings = { ...this.settings, ...updates };
    try {
      await fs.ensureDir(path.dirname(SETTINGS_FILE));
      await fs.writeJson(SETTINGS_FILE, this.settings, { spaces: 2 });
    } catch (err) {
      console.error('Failed to save user settings:', err);
    }
    return this.getSettings();
  }
}

export const userSettingsService = new UserSettingsService();
