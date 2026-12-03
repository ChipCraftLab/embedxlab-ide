import { CompilerDiagnostic } from '../types';
import path from 'path';

/**
 * Parses stdout/stderr output from CMake, Ninja, and ARM GCC into structured diagnostics.
 */
export function parseCompilerDiagnostics(output: string, projectRootPath: string): CompilerDiagnostic[] {
  const diagnostics: CompilerDiagnostic[] = [];
  const lines = output.split(/\r?\n/);

  // Regex pattern matching GCC output:
  // e.g.: "main.cpp:8:5: error: 'x' was not declared in this scope"
  // or "C:\path\to\main.cpp:12:10: warning: unused variable 'y' [-Wunused-variable]"
  const gccPattern = /^(?:([a-zA-Z]:[\\/][^:]+|[^\s:]+)):(\d+):(\d+):\s+(error|warning|fatal error|note):\s+(.*)$/i;

  // Regex for CMake errors:
  // e.g. "CMake Error at CMakeLists.txt:15 (add_executable):"
  const cmakePattern = /^CMake (Error|Warning)(?: at (.*?):(\d+))?:\s*(.*)$/i;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;

    const gccMatch = line.match(gccPattern);
    if (gccMatch) {
      let rawFilePath = gccMatch[1];
      const lineNum = parseInt(gccMatch[2], 10);
      const colNum = parseInt(gccMatch[3], 10);
      let severityStr = gccMatch[4].toLowerCase();
      const message = gccMatch[5];

      let severity: CompilerDiagnostic['severity'] = 'error';
      if (severityStr.includes('warning')) {
        severity = 'warning';
      } else if (severityStr.includes('note')) {
        severity = 'note';
      } else if (severityStr.includes('error')) {
        severity = 'error';
      }

      // Normalize file path relative to project root if possible
      let fileBasename = rawFilePath;
      if (path.isAbsolute(rawFilePath)) {
        fileBasename = path.relative(projectRootPath, rawFilePath);
      }
      fileBasename = fileBasename.replace(/\\/g, '/');

      diagnostics.push({
        file: fileBasename,
        line: lineNum,
        column: colNum,
        severity,
        message,
        raw: line
      });
      continue;
    }

    const cmakeMatch = line.match(cmakePattern);
    if (cmakeMatch) {
      const type = cmakeMatch[1].toLowerCase();
      const rawFile = cmakeMatch[2] || 'CMakeLists.txt';
      const lineNum = cmakeMatch[3] ? parseInt(cmakeMatch[3], 10) : 1;
      const msg = cmakeMatch[4] || line;

      diagnostics.push({
        file: rawFile.replace(/\\/g, '/'),
        line: lineNum,
        column: 1,
        severity: type === 'warning' ? 'warning' : 'error',
        message: msg,
        raw: line
      });
    }
  }

  return diagnostics;
}
