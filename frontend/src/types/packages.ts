export interface BoardPlatform {
  id: string;
  name: string;
  architecture: string;
  category: string;
  version: string;
  versions: string[];
  maintainer: string;
  website: string;
  url: string;
  archiveFileName: string;
  checksum: string;
  size: number;
  boards: { name: string; fqbn: string }[];
  toolsDependencies?: { name: string; version: string; packager: string }[];
  status: 'installed' | 'available' | 'installing' | 'error';
  progressPercent?: number;
  statusMessage?: string;
  installedPath?: string;
  isCustom?: boolean;
}

export interface ArduinoLibrary {
  name: string;
  version: string;
  author: string;
  maintainer: string;
  sentence: string;
  paragraph: string;
  website: string;
  category: string;
  architectures: string[];
  types: string[];
  url: string;
  archiveFileName: string;
  size: number;
  checksum: string;
  dependencies?: { name: string; version?: string }[];
  versions: string[];
  installedVersion?: string;
  isInstalled?: boolean;
}
