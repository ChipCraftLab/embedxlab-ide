import { v4 as uuidv4 } from 'uuid';
import os from 'os';
import { BuildJob } from '../types';
import { projectManager } from './projectManager';
import { mbedBuilder } from './mbedBuilder';

export type JobLogListener = (jobId: string, logChunk: string) => void;
export type JobStateListener = (job: BuildJob) => void;

export class BuildQueueService {
  private jobsMap = new Map<string, BuildJob>();
  private queue: string[] = [];
  private activeJobsCount = 0;
  private maxConcurrentWorkers: number;

  private logListeners: JobLogListener[] = [];
  private stateListeners: JobStateListener[] = [];

  constructor() {
    // Set max concurrency to CPU count - 1 (min 1, max 4)
    this.maxConcurrentWorkers = Math.max(1, Math.min(4, os.cpus().length - 1));
  }

  public onLog(listener: JobLogListener): void {
    this.logListeners.push(listener);
  }

  public onStateChange(listener: JobStateListener): void {
    this.stateListeners.push(listener);
  }

  private notifyLog(jobId: string, chunk: string): void {
    for (const listener of this.logListeners) {
      try {
        listener(jobId, chunk);
      } catch (e) {
        console.error('Error in log listener:', e);
      }
    }
  }

  private notifyState(job: BuildJob): void {
    for (const listener of this.stateListeners) {
      try {
        listener(job);
      } catch (e) {
        console.error('Error in state listener:', e);
      }
    }
  }

  public async submitBuildJob(
    projectId: string,
    target: string,
    buildType: 'Develop' | 'Debug' | 'Release'
  ): Promise<BuildJob> {
    const meta = await projectManager.getProjectMetadata(projectId);
    if (!meta) throw new Error(`Project ${projectId} not found`);

    const jobId = uuidv4();
    const job: BuildJob = {
      id: jobId,
      projectId,
      projectName: meta.name,
      target,
      framework: meta.framework,
      buildType,
      status: 'queued',
      outputLog: '',
      diagnostics: [],
      artifacts: []
    };

    this.jobsMap.set(jobId, job);
    this.queue.push(jobId);

    this.notifyState(job);
    this.processNextInQueue();

    return job;
  }

  private async processNextInQueue(): Promise<void> {
    if (this.activeJobsCount >= this.maxConcurrentWorkers || this.queue.length === 0) {
      return;
    }

    const jobId = this.queue.shift();
    if (!jobId) return;

    const job = this.jobsMap.get(jobId);
    if (!job || job.status === 'cancelled') {
      this.processNextInQueue();
      return;
    }

    this.activeJobsCount++;
    job.status = 'building';
    job.startTime = new Date().toISOString();
    this.notifyState(job);

    const projectDir = projectManager.getProjectPath(job.projectId);

    // Timeout controller (3 minute limit per compile job)
    const abortController = new AbortController();
    const timeoutTimer = setTimeout(() => {
      abortController.abort();
    }, 180000);

    try {
      const result = await mbedBuilder.compileProject(
        job.projectId,
        projectDir,
        job.target,
        job.buildType,
        job.framework,
        (chunk) => {
          job.outputLog += chunk;
          this.notifyLog(jobId, chunk);
        },
        abortController.signal
      );

      clearTimeout(timeoutTimer);
      job.endTime = new Date().toISOString();
      job.durationMs = result.durationMs;
      job.exitCode = result.exitCode;
      job.diagnostics = result.diagnostics;
      job.artifacts = result.artifacts;
      job.memoryMap = result.memoryMap;
      job.status = result.success ? 'successful' : 'failed';
      if (result.errorSummary) job.errorSummary = result.errorSummary;
    } catch (err: any) {
      clearTimeout(timeoutTimer);
      job.endTime = new Date().toISOString();
      if (abortController.signal.aborted) {
        job.status = 'timeout';
        job.errorSummary = 'Build process timed out after 3 minutes';
      } else {
        job.status = 'failed';
        job.errorSummary = err?.message || 'Build execution error';
      }
    } finally {
      this.activeJobsCount--;
      this.notifyState(job);
      this.processNextInQueue();
    }
  }

  public getJob(jobId: string): BuildJob | undefined {
    return this.jobsMap.get(jobId);
  }

  public getAllJobs(): BuildJob[] {
    return Array.from(this.jobsMap.values()).sort((a, b) => b.id.localeCompare(a.id));
  }

  public cancelJob(jobId: string): boolean {
    const job = this.jobsMap.get(jobId);
    if (job && job.status === 'queued') {
      job.status = 'cancelled';
      job.errorSummary = 'Job cancelled by user';
      this.notifyState(job);
      return true;
    }
    return false;
  }
}

export const buildQueue = new BuildQueueService();
