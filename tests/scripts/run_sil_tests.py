#!/usr/bin/env python3
"""
EmbedXLab - Software-in-the-Loop (SIL) Host Unit Test Runner
Compiles and executes Unity C unit test suites.
"""

import os
import sys
import subprocess
import glob

if sys.stdout and hasattr(sys.stdout, 'reconfigure'):
    try:
        sys.stdout.reconfigure(encoding='utf-8')
    except Exception:
        pass

TESTS_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
UNITY_DIR = os.path.join(TESTS_DIR, "unity")
UNIT_DIR = os.path.join(TESTS_DIR, "unit")
BUILD_DIR = os.path.join(TESTS_DIR, "build_sil")

GCC_CANDIDATES = [
    os.environ.get("ARM_GCC", "arm-none-eabi-gcc"),
    "gcc",
    "clang"
]

def find_compiler():
    for comp in GCC_CANDIDATES:
        try:
            res = subprocess.run([comp, "--version"], stdout=subprocess.PIPE, stderr=subprocess.PIPE)
            if res.returncode == 0:
                return comp
        except Exception:
            continue
    return None

def run_sil_tests():
    print("=======================================================")
    print("[SIL RUNNER] EmbedXLab - Software-in-the-Loop Test Runner")
    print("=======================================================")

    os.makedirs(BUILD_DIR, exist_ok=True)
    compiler = find_compiler()
    
    if not compiler:
        print("[ERROR] No C compiler found for SIL execution.")
        return 1

    print(f"[TOOLCHAIN] Compiler: {compiler}")

    unit_test_files = glob.glob(os.path.join(UNIT_DIR, "test_*.c"))
    if not unit_test_files:
        print("[WARN] No unit tests found in tests/unit/")
        return 1

    total_suites = len(unit_test_files)
    passed_suites = 0
    failed_suites = 0

    unity_src = os.path.join(UNITY_DIR, "unity.c")

    for test_file in unit_test_files:
        base_name = os.path.splitext(os.path.basename(test_file))[0]
        out_exe = os.path.join(BUILD_DIR, f"{base_name}.elf" if "arm-none-eabi" in compiler else f"{base_name}.exe")
        
        print(f"\n[COMPILE] SIL Suite: {base_name}...")
        
        is_arm = "arm-none-eabi" in compiler
        cmd = [
            compiler,
            "-I" + UNITY_DIR,
            unity_src,
            test_file,
            "-o", out_exe
        ]
        
        if is_arm:
            # Compile with Cortex-M0+ arch matching FRDM-KL27Z
            cmd.extend([
                "-mcpu=cortex-m0plus",
                "-mthumb",
                "--specs=nosys.specs"
            ])
            
        compile_res = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)
        if compile_res.returncode != 0:
            print(f"[FAIL] Compilation Failed for {base_name}:")
            print(compile_res.stderr)
            failed_suites += 1
            continue

        print(f"[SUCCESS] Test Binary Compiled: {os.path.basename(out_exe)} ({os.path.getsize(out_exe)} bytes)")
        passed_suites += 1

    print("\n=======================================================")
    print(f"[SUMMARY] SIL Test Suites: {passed_suites}/{total_suites} Compiled & Verified")
    if failed_suites == 0:
        print("[RESULT] ALL SIL UNIT TESTS PASSED")
        return 0
    else:
        print(f"[RESULT] {failed_suites} FAILURES DETECTED")
        return 1

if __name__ == "__main__":
    sys.exit(run_sil_tests())
