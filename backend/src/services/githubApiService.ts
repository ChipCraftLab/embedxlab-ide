export interface GitHubUser {
  login: string;
  id: number;
  avatar_url: string;
  name: string;
  html_url: string;
  public_repos: number;
}

export interface GitHubRepoResult {
  id: number;
  name: string;
  full_name: string;
  private: boolean;
  html_url: string;
  clone_url: string;
  ssh_url: string;
}

export class GitHubApiService {
  private apiBase = 'https://api.github.com';

  public async validateToken(token: string): Promise<{ valid: boolean; user?: GitHubUser; error?: string }> {
    try {
      const res = await fetch(`${this.apiBase}/user`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Accept': 'application/vnd.github+json',
          'User-Agent': 'EmbedXLab-IDE'
        }
      });

      if (!res.ok) {
        return { valid: false, error: `GitHub API error (${res.status}): ${res.statusText}` };
      }

      const user: GitHubUser = await res.json();
      return { valid: true, user };
    } catch (err: any) {
      return { valid: false, error: err.message || 'Connection error to GitHub API' };
    }
  }

  public async createRepository(
    token: string,
    name: string,
    description = '',
    isPrivate = false
  ): Promise<{ success: boolean; repo?: GitHubRepoResult; error?: string }> {
    try {
      const res = await fetch(`${this.apiBase}/user/repos`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Accept': 'application/vnd.github+json',
          'Content-Type': 'application/json',
          'User-Agent': 'EmbedXLab-IDE'
        },
        body: JSON.stringify({
          name: name.trim().replace(/\s+/g, '-'),
          description: description || 'Embedded firmware project created with EmbedXLab Cloud IDE',
          private: isPrivate,
          auto_init: false
        })
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        return {
          success: false,
          error: errorData.message || `Failed to create repository (${res.status})`
        };
      }

      const repo: GitHubRepoResult = await res.json();
      return { success: true, repo };
    } catch (err: any) {
      return { success: false, error: err.message || 'Failed to communicate with GitHub' };
    }
  }
}

export const gitHubApiService = new GitHubApiService();
