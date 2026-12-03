// fft.ts
// Fast Fourier Transform (Cooley-Tukey) for real-valued signals

/**
 * Computes the FFT of a real-valued signal.
 * The input array length MUST be a power of 2.
 * @param realIn The input signal array.
 * @returns Array of magnitude values (length N/2).
 */
export function computeRealFFTMagnitude(realIn: number[]): number[] {
  const N = realIn.length;
  if (N <= 1 || (N & (N - 1)) !== 0) {
    throw new Error('FFT input length must be a power of 2.');
  }

  // Bit reversal permutation
  const real = new Float64Array(N);
  const imag = new Float64Array(N);
  const shift = 32 - Math.log2(N);
  
  for (let i = 0; i < N; i++) {
    const j = reverseBits(i, shift);
    real[j] = realIn[i];
    imag[j] = 0;
  }

  // Cooley-Tukey decimation-in-time radix-2 FFT
  for (let size = 2; size <= N; size *= 2) {
    const halfSize = size / 2;
    const tabStep = N / size;
    for (let i = 0; i < N; i += size) {
      for (let j = i, k = 0; j < i + halfSize; j++, k += tabStep) {
        const l = j + halfSize;
        const angle = -2 * Math.PI * k / N;
        const tcos = Math.cos(angle);
        const tsin = Math.sin(angle);
        
        const tReal = real[l] * tcos - imag[l] * tsin;
        const tImag = real[l] * tsin + imag[l] * tcos;
        
        real[l] = real[j] - tReal;
        imag[l] = imag[j] - tImag;
        real[j] += tReal;
        imag[j] += tImag;
      }
    }
  }

  // Calculate magnitude for positive frequencies
  const magnitudes = new Array(N / 2);
  for (let i = 0; i < N / 2; i++) {
    // Magnitude is sqrt(re^2 + im^2)
    // Normalize by N/2 (except DC which is normalized by N)
    const mag = Math.sqrt(real[i] * real[i] + imag[i] * imag[i]);
    magnitudes[i] = i === 0 ? mag / N : mag / (N / 2);
  }

  return magnitudes;
}

function reverseBits(x: number, shift: number): number {
  x = ((x & 0x55555555) << 1) | ((x & 0xAAAAAAAA) >>> 1);
  x = ((x & 0x33333333) << 2) | ((x & 0xCCCCCCCC) >>> 2);
  x = ((x & 0x0F0F0F0F) << 4) | ((x & 0xF0F0F0F0) >>> 4);
  x = ((x & 0x00FF00FF) << 8) | ((x & 0xFF00FF00) >>> 8);
  x = ((x & 0x0000FFFF) << 16) | ((x & 0xFFFF0000) >>> 16);
  return x >>> shift;
}

/**
 * Helper to find the nearest power of 2
 */
export function nextPowerOf2(n: number): number {
  return Math.pow(2, Math.ceil(Math.log2(n)));
}
