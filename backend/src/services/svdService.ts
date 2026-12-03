import fs from 'fs-extra';
import path from 'path';
import { debugService } from './debugService';

export interface SvdField {
  name: string;
  description?: string;
  bitOffset: number;
  bitWidth: number;
  value?: number;
}

export interface SvdRegister {
  name: string;
  description?: string;
  addressOffset: number;
  absoluteAddress: number;
  size: number;
  access: 'read-only' | 'write-only' | 'read-write';
  resetValue: number;
  currentValue?: number;
  fields: SvdField[];
}

export interface SvdPeripheral {
  name: string;
  description?: string;
  groupName?: string;
  baseAddress: number;
  registers: SvdRegister[];
}

export interface SvdDevice {
  name: string;
  vendor?: string;
  description?: string;
  peripherals: SvdPeripheral[];
}

export class SvdService {
  private svdDir: string;
  private cache: Map<string, SvdDevice> = new Map();

  constructor() {
    this.svdDir = path.resolve(__dirname, '../../svd');
  }

  public getSvdFileNameForTarget(target: string): string {
    const t = target.toUpperCase();
    if (t.includes('RENESAS') || t.includes('UNOR4') || t.includes('RA4M1')) return 'R7FA4M1AB.svd';
    if (t.includes('F401') || t.includes('STM32') || t.includes('NUCLEO')) return 'STM32F401.svd';
    if (t.includes('KL27') || t.includes('KL25') || t.includes('FRDM')) return 'MKL27Z4.svd';
    if (t.includes('LPC1768') || t.includes('LPC')) return 'LPC176x.svd';
    if (t.includes('RP2040') || t.includes('PICO')) return 'RP2040.svd';
    return 'STM32F401.svd';
  }

  public async getPeripheralsForTarget(target: string): Promise<SvdPeripheral[]> {
    const filename = this.getSvdFileNameForTarget(target);
    if (this.cache.has(filename)) {
      return this.cache.get(filename)!.peripherals;
    }

    const filePath = path.join(this.svdDir, filename);
    if (!(await fs.pathExists(filePath))) {
      return [];
    }

    const xmlContent = await fs.readFile(filePath, 'utf-8');
    const device = this.parseSvdXml(xmlContent, filename);
    this.cache.set(filename, device);
    return device.peripherals;
  }

  private parseSvdXml(xml: string, defaultName: string): SvdDevice {
    const deviceNameMatch = xml.match(/<name>([^<]+)<\/name>/);
    const vendorMatch = xml.match(/<vendor>([^<]+)<\/vendor>/);
    const descMatch = xml.match(/<description>([^<]+)<\/description>/);

    const device: SvdDevice = {
      name: deviceNameMatch ? deviceNameMatch[1] : defaultName.replace('.svd', ''),
      vendor: vendorMatch ? vendorMatch[1] : undefined,
      description: descMatch ? descMatch[1] : undefined,
      peripherals: []
    };

    // Regex parsing of SVD peripherals
    const peripheralRegex = /<peripheral>([\s\S]*?)<\/peripheral>/g;
    let periphMatch: RegExpExecArray | null;

    while ((periphMatch = peripheralRegex.exec(xml)) !== null) {
      const pBlock = periphMatch[1];
      const pName = this.extractTag(pBlock, 'name') || 'UNKNOWN';
      const pDesc = this.extractTag(pBlock, 'description');
      const pGroup = this.extractTag(pBlock, 'groupName');
      const baseAddrStr = this.extractTag(pBlock, 'baseAddress') || '0x0';
      const baseAddress = this.parseHexOrDec(baseAddrStr);

      const registers: SvdRegister[] = [];
      const registerRegex = /<register>([\s\S]*?)<\/register>/g;
      let regMatch: RegExpExecArray | null;

      while ((regMatch = registerRegex.exec(pBlock)) !== null) {
        const rBlock = regMatch[1];
        const rName = this.extractTag(rBlock, 'name') || 'REG';
        const rDesc = this.extractTag(rBlock, 'description');
        const offsetStr = this.extractTag(rBlock, 'addressOffset') || '0x0';
        const addressOffset = this.parseHexOrDec(offsetStr);
        const sizeStr = this.extractTag(rBlock, 'size') || '32';
        const size = parseInt(sizeStr, 10) || 32;
        const accessStr = this.extractTag(rBlock, 'access') || 'read-write';
        const resetValStr = this.extractTag(rBlock, 'resetValue') || '0x0';
        const resetValue = this.parseHexOrDec(resetValStr);

        const fields: SvdField[] = [];
        const fieldRegex = /<field>([\s\S]*?)<\/field>/g;
        let fieldMatch: RegExpExecArray | null;

        while ((fieldMatch = fieldRegex.exec(rBlock)) !== null) {
          const fBlock = fieldMatch[1];
          const fName = this.extractTag(fBlock, 'name') || 'FIELD';
          const fDesc = this.extractTag(fBlock, 'description');
          const bitOffset = parseInt(this.extractTag(fBlock, 'bitOffset') || '0', 10);
          const bitWidth = parseInt(this.extractTag(fBlock, 'bitWidth') || '1', 10);

          fields.push({
            name: fName,
            description: fDesc,
            bitOffset,
            bitWidth
          });
        }

        registers.push({
          name: rName,
          description: rDesc,
          addressOffset,
          absoluteAddress: baseAddress + addressOffset,
          size,
          access: accessStr as any,
          resetValue,
          fields
        });
      }

      device.peripherals.push({
        name: pName,
        description: pDesc,
        groupName: pGroup,
        baseAddress,
        registers
      });
    }

    return device;
  }

  private extractTag(block: string, tagName: string): string | undefined {
    const match = block.match(new RegExp(`<${tagName}>([^<]+)<\/${tagName}>`));
    return match ? match[1].trim() : undefined;
  }

  private parseHexOrDec(valStr: string): number {
    valStr = valStr.trim();
    if (valStr.startsWith('0x') || valStr.startsWith('0X')) {
      return parseInt(valStr, 16);
    }
    return parseInt(valStr, 10) || 0;
  }

  public async readLiveRegister(address: number, sizeBytes = 4): Promise<number | null> {
    if (!debugService.getState().isActive) {
      return null;
    }
    return await debugService.readMemoryAddress(address, sizeBytes);
  }

  public async writeLiveRegister(address: number, value: number, sizeBytes = 4): Promise<boolean> {
    if (!debugService.getState().isActive) {
      return false;
    }
    return await debugService.writeMemoryAddress(address, value, sizeBytes);
  }
}

export const svdService = new SvdService();
