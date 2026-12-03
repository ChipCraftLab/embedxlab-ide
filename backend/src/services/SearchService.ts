import * as fs from 'fs-extra';
import * as path from 'path';
import { projectManager } from './projectManager';

export interface SearchResult {
  file: string;
  line: number;
  content: string;
}

export class SearchService {
  public async searchProject(projectId: string, query: string, isRegex: boolean = false, matchCase: boolean = false): Promise<SearchResult[]> {
    const project = await projectManager.getProject(projectId);
    if (!project) throw new Error('Project not found');

    const projectDir = path.join(projectManager.getProjectsDir(), projectId);
    const results: SearchResult[] = [];

    const flags = matchCase ? 'g' : 'gi';
    // If not regex, escape special characters
    const safeQuery = isRegex ? query : query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(safeQuery, flags);

    await this.walkDir(projectDir, async (filePath) => {
      // Skip binary files and build directories
      if (filePath.includes('.git') || filePath.includes('BUILD') || filePath.endsWith('.o') || filePath.endsWith('.elf') || filePath.endsWith('.bin') || filePath.endsWith('.hex')) {
        return;
      }

      try {
        const content = await fs.readFile(filePath, 'utf-8');
        const lines = content.split(/\r?\n/);

        for (let i = 0; i < lines.length; i++) {
          const line = lines[i];
          if (regex.test(line)) {
            // Re-test to reset lastIndex if global, but we just use string.match or test again
            // Just push the line
            results.push({
              file: path.relative(projectDir, filePath).replace(/\\/g, '/'),
              line: i + 1,
              content: line.trim().substring(0, 200) // truncate very long lines
            });
            if (results.length > 500) return; // hard cap
          }
        }
      } catch (e) {
        // Ignore read errors for binary files or permissions
      }
    });

    return results;
  }

  private async walkDir(dir: string, callback: (filePath: string) => Promise<void>) {
    const files = await fs.readdir(dir);
    for (const file of files) {
      const filePath = path.join(dir, file);
      const stat = await fs.stat(filePath);
      if (stat.isDirectory()) {
        await this.walkDir(filePath, callback);
      } else {
        await callback(filePath);
      }
    }
  }
}

export const searchService = new SearchService();
