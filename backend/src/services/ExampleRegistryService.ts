import fs from 'fs-extra';
import path from 'path';
import { FrameworkType } from '../types';

export interface VerifiedExample {
  id: string;
  title: string;
  category: string;
  target?: string;
  targetHint?: string;
  framework?: FrameworkType;
  language?: 'cpp' | 'c' | 'python';
  description: string;
  code: string;
  tags?: string[];
  verified: boolean;
  difficulty?: 'Beginner' | 'Intermediate' | 'Advanced';
}

export interface ExampleCategoryGroup {
  category: string;
  targetHint?: string;
  framework?: FrameworkType;
  examples: VerifiedExample[];
}

export class ExampleRegistryService {
  private examples: VerifiedExample[] = [];
  private categories: ExampleCategoryGroup[] = [];
  private initialized = false;

  constructor() {
    this.init();
  }

  private init(): void {
    if (this.initialized) return;

    try {
      const candidates = [
        path.resolve(__dirname, '../templates/manifests/verified_examples.json'),
        path.resolve(__dirname, '../../src/templates/manifests/verified_examples.json'),
        path.resolve(process.cwd(), 'src/templates/manifests/verified_examples.json'),
        path.resolve(process.cwd(), 'templates/manifests/verified_examples.json'),
        path.resolve(process.cwd(), '../backend/src/templates/manifests/verified_examples.json')
      ];

      for (const p of candidates) {
        if (fs.existsSync(p)) {
          const raw = fs.readJsonSync(p);
          this.categories = raw.categories || [];
          this.examples = this.categories.flatMap(cat => cat.examples);
          this.initialized = true;
          break;
        }
      }
    } catch (err) {
      console.warn('Could not load verified_examples.json manifest:', err);
    }
  }

  public getAllCategories(): ExampleCategoryGroup[] {
    this.init();
    return this.categories;
  }

  public getAllExamples(): VerifiedExample[] {
    this.init();
    return this.examples;
  }

  public getExampleById(id: string): VerifiedExample | undefined {
    this.init();
    return this.examples.find(ex => ex.id === id);
  }

  /**
   * Filters examples by target board and framework with intelligent fallback
   */
  public filterExamples(filters: {
    target?: string;
    framework?: string;
    category?: string;
    search?: string;
  }): VerifiedExample[] {
    this.init();
    const { target, framework, category, search } = filters;

    return this.examples.filter(ex => {
      // 1. Target match
      if (target && target !== 'ALL') {
        const tUpper = target.toUpperCase();
        const exTarget = (ex.target || '').toUpperCase();
        const hint = (ex.targetHint || '').toUpperCase();

        const isEsp8266 = tUpper.includes('ESP8266') || tUpper.includes('NODEMCU');
        const isEsp32 = (tUpper.includes('ESP32') || tUpper.includes('ESP_')) && !isEsp8266;
        const isAvr = tUpper.startsWith('ARDUINO_');
        const isStm32 = tUpper.includes('F401') || tUpper.includes('F429') || tUpper.includes('F407') || tUpper.includes('NUCLEO') || tUpper.includes('DISCO');
        const isKl = tUpper.includes('KL25') || tUpper.includes('KL27') || tUpper.includes('FRDM');
        const isPico = tUpper.includes('RP2040') || tUpper.includes('PICO');
        const isLpc = tUpper.includes('LPC1768') || tUpper.includes('LPC');

        if (ex.target) {
          if (exTarget !== tUpper) {
            // Check family matching
            if (isEsp8266 && (exTarget.includes('ESP8266') || exTarget.includes('NODEMCU'))) {
              // Match
            } else if (isEsp32 && exTarget.includes('ESP32') && !exTarget.includes('ESP8266')) {
              // Match
            } else if (isAvr && exTarget.startsWith('ARDUINO_')) {
              // Match
            } else if (isStm32 && (exTarget.includes('NUCLEO') || exTarget.includes('F401') || exTarget.includes('F429') || exTarget.includes('DISCO'))) {
              // Match
            } else if (isKl && (exTarget.includes('KL25') || exTarget.includes('KL27') || exTarget.includes('FRDM'))) {
              // Match
            } else if (isPico && (exTarget.includes('RP2040') || exTarget.includes('PICO'))) {
              // Match
            } else if (isLpc && exTarget.includes('LPC')) {
              // Match
            } else {
              return false;
            }
          }
        } else if (hint) {
          // Check hint compatibility
          if (isEsp8266 && !hint.includes('ESP8266')) return false;
          if (isEsp32 && !hint.includes('ESP32')) return false;
          if (isAvr && !hint.includes('ARDUINO') && !hint.includes('AVR')) return false;
        }
      }

      // 2. Framework match
      if (framework && framework !== 'ALL') {
        const fLower = framework.toLowerCase();
        const exFramework = (ex.framework || '').toLowerCase();
        if (exFramework && exFramework !== fLower) {
          return false;
        }
      }

      // 3. Category match
      if (category && category !== 'ALL') {
        if (!ex.category.toLowerCase().includes(category.toLowerCase())) {
          return false;
        }
      }

      // 4. Search query
      if (search && search.trim()) {
        const q = search.toLowerCase();
        const inTitle = ex.title.toLowerCase().includes(q);
        const inDesc = ex.description.toLowerCase().includes(q);
        const inTags = (ex.tags || []).some(t => t.toLowerCase().includes(q));
        const inTarget = (ex.target || '').toLowerCase().includes(q);
        if (!inTitle && !inDesc && !inTags && !inTarget) {
          return false;
        }
      }

      return true;
    });
  }
}

export const exampleRegistry = new ExampleRegistryService();
