import fs from 'fs-extra';
import path from 'path';

export interface MemorySection {
  name: string;
  address: string;
  size: number;
  type: 'flash' | 'ram';
}

export interface SymbolEntry {
  name: string;
  size: number;
  address: string;
  file?: string;
}

export interface MemoryMapAnalysis {
  target: string;
  totalFlash: number;
  usedFlash: number;
  freeFlash: number;
  flashPercent: number;

  totalRam: number;
  usedRam: number;
  freeRam: number;
  ramPercent: number;

  sections: MemorySection[];
  topSymbols: SymbolEntry[];
}

export class MapParserService {
  private targetLimits: { [key: string]: { flash: number; ram: number } } = {
    NUCLEO_F401RE: { flash: 512 * 1024, ram: 96 * 1024 },
    FRDM_KL27Z: { flash: 64 * 1024, ram: 16 * 1024 },
    FRDM_KL25Z: { flash: 128 * 1024, ram: 16 * 1024 },
    LPC1768: { flash: 512 * 1024, ram: 64 * 1024 },
    RP2040: { flash: 2048 * 1024, ram: 264 * 1024 },
    PICO: { flash: 2048 * 1024, ram: 264 * 1024 }
  };

  public getTargetLimits(target: string): { flash: number; ram: number } {
    const key = Object.keys(this.targetLimits).find(k => target.toUpperCase().includes(k)) || 'NUCLEO_F401RE';
    return this.targetLimits[key];
  }

  public async parseMapFile(mapFilePath: string, target = 'NUCLEO_F401RE'): Promise<MemoryMapAnalysis | null> {
    if (!(await fs.pathExists(mapFilePath))) {
      return null;
    }

    const content = await fs.readFile(mapFilePath, 'utf-8');
    const limits = this.getTargetLimits(target);

    let textBytes = 0;
    let rodataBytes = 0;
    let dataBytes = 0;
    let bssBytes = 0;

    const sections: MemorySection[] = [];
    const symbols: SymbolEntry[] = [];

    // Parse sections from memory map
    // Matches patterns like:
    // .text           0x08000000     0x12a0
    // .rodata         0x080012a0      0x340
    // .data           0x20000000      0x100
    // .bss            0x20000100      0x500
    const sectionRegex = /^\s*(\.[a-zA-Z0-9_\.]+)\s+(0x[0-9a-fA-F]+)\s+(0x[0-9a-fA-F]+)/gm;
    let match: RegExpExecArray | null;

    while ((match = sectionRegex.exec(content)) !== null) {
      const name = match[1];
      const address = match[2];
      const size = parseInt(match[3], 16);

      if (size > 0) {
        if (name === '.text' || name.startsWith('.text.')) {
          textBytes += size;
        } else if (name === '.rodata' || name.startsWith('.rodata.')) {
          rodataBytes += size;
        } else if (name === '.data' || name.startsWith('.data.')) {
          dataBytes += size;
        } else if (name === '.bss' || name.startsWith('.bss.')) {
          bssBytes += size;
        }

        if (['.text', '.rodata', '.data', '.bss', '.heap', '.stack'].includes(name)) {
          sections.push({
            name,
            address,
            size,
            type: (name === '.text' || name === '.rodata') ? 'flash' : 'ram'
          });
        }
      }
    }

    // Parse top symbols
    // Patterns: 0x08000140   0x48 main.cpp.o: main
    const symbolRegex = /^\s+(0x[0-9a-fA-F]+)\s+(0x[0-9a-fA-F]+)\s+([^\r\n]+)/gm;
    while ((match = symbolRegex.exec(content)) !== null) {
      const address = match[1];
      const size = parseInt(match[2], 16);
      const rest = match[3].trim();

      if (size >= 16 && !rest.startsWith('*fill*') && !rest.startsWith('.')) {
        const parts = rest.split(/\s+/);
        const name = parts[parts.length - 1];
        const file = parts.length > 1 ? parts[0] : undefined;

        symbols.push({
          name,
          size,
          address,
          file
        });
      }
    }

    // Sort symbols by descending size
    symbols.sort((a, b) => b.size - a.size);
    const topSymbols = symbols.slice(0, 30);

    // If main sections weren't caught as whole blocks, fallback to summed blocks
    if (!sections.some(s => s.name === '.text') && textBytes > 0) {
      sections.push({ name: '.text (Code)', address: '0x00000000', size: textBytes, type: 'flash' });
    }
    if (!sections.some(s => s.name === '.rodata') && rodataBytes > 0) {
      sections.push({ name: '.rodata (Constants)', address: '0x00000000', size: rodataBytes, type: 'flash' });
    }
    if (!sections.some(s => s.name === '.data') && dataBytes > 0) {
      sections.push({ name: '.data (Initialized)', address: '0x20000000', size: dataBytes, type: 'ram' });
    }
    if (!sections.some(s => s.name === '.bss') && bssBytes > 0) {
      sections.push({ name: '.bss (Zeroed)', address: '0x20000000', size: bssBytes, type: 'ram' });
    }

    const usedFlash = textBytes + rodataBytes + dataBytes;
    const usedRam = dataBytes + bssBytes;

    const totalFlash = limits.flash;
    const totalRam = limits.ram;

    const freeFlash = Math.max(0, totalFlash - usedFlash);
    const freeRam = Math.max(0, totalRam - usedRam);

    const flashPercent = Math.min(100, Math.round((usedFlash / totalFlash) * 1000) / 10);
    const ramPercent = Math.min(100, Math.round((usedRam / totalRam) * 1000) / 10);

    return {
      target,
      totalFlash,
      usedFlash,
      freeFlash,
      flashPercent,
      totalRam,
      usedRam,
      freeRam,
      ramPercent,
      sections,
      topSymbols
    };
  }
}

export const mapParserService = new MapParserService();
