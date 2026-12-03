import path from 'path';
import fs from 'fs-extra';
import { spawn } from 'child_process';

export interface GitFileStatus {
  path: string;
  indexStatus: string; // 'M' | 'A' | 'D' | 'R' | '?' | ' '
  workingTreeStatus: string;
  isStaged: boolean;
}

export interface GitRepoStatus {
  isRepo: boolean;
  branch: string;
  ahead: number;
  behind: number;
  files: GitFileStatus[];
  stagedCount: number;
  unstagedCount: number;
  untrackedCount: number;
  isClean: boolean;
  remoteUrl?: string;
}

export interface GitCommitEntry {
  hash: string;
  author: string;
  date: string;
  message: string;
}

const PROJECTS_DIR = path.resolve(process.cwd(), '../projects');

export class GitService {
  private getProjectPath(projectId: string): string {
    return path.join(PROJECTS_DIR, projectId);
  }

  private runGit(cwd: string, args: string[]): Promise<{ stdout: string; stderr: string; exitCode: number }> {
    return new Promise((resolve) => {
      const proc = spawn('git', args, { cwd, shell: false });
      let stdout = '';
      let stderr = '';

      proc.stdout?.on('data', (d) => {
        stdout += d.toString();
      });
      proc.stderr?.on('data', (d) => {
        stderr += d.toString();
      });

      proc.on('close', (code) => {
        resolve({ stdout, stderr, exitCode: code || 0 });
      });

      proc.on('error', (err) => {
        resolve({ stdout: '', stderr: err.message, exitCode: 1 });
      });
    });
  }

  public async isRepo(projectId: string): Promise<boolean> {
    const projDir = this.getProjectPath(projectId);
    return await fs.pathExists(path.join(projDir, '.git'));
  }

  public async initRepo(projectId: string): Promise<{ success: boolean; message: string }> {
    const projDir = this.getProjectPath(projectId);
    if (!(await fs.pathExists(projDir))) {
      throw new Error(`Project ${projectId} not found`);
    }

    // Create .gitignore if not exists
    const gitignorePath = path.join(projDir, '.gitignore');
    if (!(await fs.pathExists(gitignorePath))) {
      await fs.writeFile(
        gitignorePath,
        `build/\n*.bin\n*.hex\n*.elf\n*.map\n.vscode/\n.idea/\n.DS_Store\n`,
        'utf-8'
      );
    }

    const res = await this.runGit(projDir, ['init', '-b', 'main']);
    return {
      success: res.exitCode === 0,
      message: res.stdout || res.stderr
    };
  }

  public async getStatus(projectId: string): Promise<GitRepoStatus> {
    const projDir = this.getProjectPath(projectId);
    const isGit = await this.isRepo(projectId);

    if (!isGit) {
      return {
        isRepo: false,
        branch: 'main',
        ahead: 0,
        behind: 0,
        files: [],
        stagedCount: 0,
        unstagedCount: 0,
        untrackedCount: 0,
        isClean: true
      };
    }

    const res = await this.runGit(projDir, ['status', '--porcelain=v1', '-b']);
    const lines = res.stdout.split('\n');

    let branch = 'main';
    let ahead = 0;
    let behind = 0;
    const files: GitFileStatus[] = [];

    for (const rawLine of lines) {
      const line = rawLine.replace(/\r$/, '');
      if (!line) continue;

      if (line.startsWith('## ')) {
        const branchLine = line.substring(3).trim();
        const branchMatch = branchLine.match(/^([^\.\s]+)/);
        if (branchMatch) branch = branchMatch[1];

        const aheadMatch = branchLine.match(/ahead\s+(\d+)/);
        if (aheadMatch) ahead = parseInt(aheadMatch[1], 10);

        const behindMatch = branchLine.match(/behind\s+(\d+)/);
        if (behindMatch) behind = parseInt(behindMatch[1], 10);
      } else {
        const x = line[0];
        const y = line[1];
        const filePath = line.substring(3).trim();

        const isStaged = x !== ' ' && x !== '?';
        files.push({
          path: filePath,
          indexStatus: x,
          workingTreeStatus: y,
          isStaged
        });
      }
    }

    const remotes = await this.getRemotes(projectId);
    const remoteUrl = remotes.length > 0 ? remotes[0].url : undefined;

    const stagedCount = files.filter((f) => f.isStaged).length;
    const untrackedCount = files.filter((f) => f.indexStatus === '?').length;
    const unstagedCount = files.length - stagedCount;

    return {
      isRepo: true,
      branch,
      ahead,
      behind,
      files,
      stagedCount,
      unstagedCount,
      untrackedCount,
      isClean: files.length === 0,
      remoteUrl
    };
  }

  public async stageFiles(projectId: string, filePaths: string[]): Promise<{ success: boolean; message: string }> {
    const projDir = this.getProjectPath(projectId);
    const targets = filePaths.length > 0 ? filePaths : ['.'];
    const res = await this.runGit(projDir, ['add', ...targets]);
    return { success: res.exitCode === 0, message: res.stdout || res.stderr };
  }

  public async unstageFiles(projectId: string, filePaths: string[]): Promise<{ success: boolean; message: string }> {
    const projDir = this.getProjectPath(projectId);
    const targets = filePaths.length > 0 ? filePaths : ['.'];
    const res = await this.runGit(projDir, ['reset', 'HEAD', ...targets]);
    return { success: res.exitCode === 0, message: res.stdout || res.stderr };
  }

  public async commit(projectId: string, message: string): Promise<{ success: boolean; message: string }> {
    const projDir = this.getProjectPath(projectId);
    const res = await this.runGit(projDir, ['commit', '-m', message]);
    return { success: res.exitCode === 0, message: res.stdout || res.stderr };
  }

  public async getDiff(projectId: string, filePath?: string, staged = false): Promise<string> {
    const projDir = this.getProjectPath(projectId);
    const args = ['diff'];
    if (staged) args.push('--cached');
    if (filePath) args.push(filePath);

    const res = await this.runGit(projDir, args);
    return res.stdout || res.stderr;
  }

  public async getRemotes(projectId: string): Promise<{ name: string; url: string }[]> {
    const projDir = this.getProjectPath(projectId);
    const res = await this.runGit(projDir, ['remote', '-v']);
    const lines = res.stdout.split('\n');
    const result: { name: string; url: string }[] = [];
    const seen = new Set<string>();

    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line) continue;
      const parts = line.split(/\s+/);
      if (parts.length >= 2) {
        const name = parts[0];
        const url = parts[1];
        if (!seen.has(name)) {
          seen.add(name);
          result.push({ name, url });
        }
      }
    }
    return result;
  }

  public async setRemote(projectId: string, name: string, url: string): Promise<{ success: boolean; message: string }> {
    const projDir = this.getProjectPath(projectId);
    const existing = await this.getRemotes(projectId);
    const hasRemote = existing.some((r) => r.name === name);

    let res;
    if (hasRemote) {
      res = await this.runGit(projDir, ['remote', 'set-url', name, url]);
    } else {
      res = await this.runGit(projDir, ['remote', 'add', name, url]);
    }
    return { success: res.exitCode === 0, message: res.stdout || res.stderr };
  }

  public async push(
    projectId: string,
    remote = 'origin',
    branch = 'main',
    token?: string
  ): Promise<{ success: boolean; message: string }> {
    const projDir = this.getProjectPath(projectId);

    // If token provided, dynamically format authenticated remote URL
    if (token) {
      const remotes = await this.getRemotes(projectId);
      const origin = remotes.find((r) => r.name === remote);
      if (origin && origin.url.includes('github.com')) {
        const cleanUrl = origin.url.replace(/^https:\/\/[^@]+@/, 'https://');
        const authUrl = cleanUrl.replace('https://github.com', `https://${token}@github.com`);
        await this.setRemote(projectId, remote, authUrl);
      }
    }

    const res = await this.runGit(projDir, ['push', '-u', remote, branch]);
    return { success: res.exitCode === 0, message: res.stdout || res.stderr };
  }

  public async pull(projectId: string, remote = 'origin', branch = 'main'): Promise<{ success: boolean; message: string }> {
    const projDir = this.getProjectPath(projectId);
    const res = await this.runGit(projDir, ['pull', remote, branch]);
    return { success: res.exitCode === 0, message: res.stdout || res.stderr };
  }

  public async getCommitHistory(projectId: string, limit = 10): Promise<GitCommitEntry[]> {
    const projDir = this.getProjectPath(projectId);
    const isGit = await this.isRepo(projectId);
    if (!isGit) return [];

    const res = await this.runGit(projDir, [
      'log',
      `-${limit}`,
      '--pretty=format:%h|%an|%ad|%s',
      '--date=short'
    ]);

    if (res.exitCode !== 0 || !res.stdout.trim()) return [];

    return res.stdout
      .split('\n')
      .map((line) => {
        const [hash, author, date, message] = line.trim().split('|');
        return { hash, author, date, message };
      })
      .filter((c) => !!c.hash);
  }
}

export const gitService = new GitService();
