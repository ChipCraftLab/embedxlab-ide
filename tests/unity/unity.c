#include "unity.h"

UnityStorageType Unity;

void UnityBegin(const char* filename) {
    Unity.NumberOfTests = 0;
    Unity.TestFailures = 0;
    Unity.TestIgnores = 0;
    Unity.CurrentTestFailed = 0;
    Unity.CurrentTestIgnored = 0;
    printf("\n=======================================================\n");
    printf("🧪 [UNITY TEST SUITE START] %s\n", filename);
    printf("=======================================================\n");
}

int UnityEnd(void) {
    printf("-------------------------------------------------------\n");
    printf("🎯 Test Execution Summary:\n");
    printf("   Total Tests Run : %u\n", (unsigned int)Unity.NumberOfTests);
    printf("   Passed Tests    : %u\n", (unsigned int)(Unity.NumberOfTests - Unity.TestFailures - Unity.TestIgnores));
    printf("   Failed Tests    : %u\n", (unsigned int)Unity.TestFailures);
    printf("   Ignored Tests   : %u\n", (unsigned int)Unity.TestIgnores);
    printf("=======================================================\n");
    if (Unity.TestFailures == 0) {
        printf("✅ [ALL TESTS PASSED SUCCESSFULLY]\n\n");
    } else {
        printf("❌ [TEST FAILURES DETECTED: %u]\n\n", (unsigned int)Unity.TestFailures);
    }
    return (int)Unity.TestFailures;
}

void UnityDefaultTestRun(UnityTestFunction Func, const char* FuncName, const int FuncLineNum) {
    Unity.CurrentTestName = FuncName;
    Unity.CurrentTestLineNumber = (uint32_t)FuncLineNum;
    Unity.NumberOfTests++;
    Unity.CurrentTestFailed = 0;
    Unity.CurrentTestIgnored = 0;

    setUp();
    Func();
    tearDown();

    if (!Unity.CurrentTestFailed) {
        printf("  ✓ PASS: %s (line %u)\n", FuncName, (unsigned int)FuncLineNum);
    } else {
        Unity.TestFailures++;
    }
}

void UnityAssertEqualNumber(int32_t expected, int32_t actual, const char* msg, uint32_t line) {
    if (expected != actual) {
        Unity.CurrentTestFailed = 1;
        printf("  ✗ FAIL: %s (line %u): Expected 0x%08X (%d) was 0x%08X (%d)",
               Unity.CurrentTestName ? Unity.CurrentTestName : "TEST",
               (unsigned int)line,
               (unsigned int)expected, (int)expected,
               (unsigned int)actual, (int)actual);
        if (msg) printf(" -> %s", msg);
        printf("\n");
    }
}

void UnityAssertBits(uint32_t mask, uint32_t expected, uint32_t actual, const char* msg, uint32_t line) {
    if ((expected & mask) != (actual & mask)) {
        Unity.CurrentTestFailed = 1;
        printf("  ✗ FAIL: %s (line %u): Bitmask check 0x%08X failed (Expected 0x%08X, Actual 0x%08X)\n",
               Unity.CurrentTestName ? Unity.CurrentTestName : "TEST",
               (unsigned int)line, (unsigned int)mask, (unsigned int)expected, (unsigned int)actual);
    }
}

void UnityAssertTrue(int condition, const char* msg, uint32_t line) {
    if (!condition) {
        Unity.CurrentTestFailed = 1;
        printf("  ✗ FAIL: %s (line %u): Expected TRUE was FALSE (%s)\n",
               Unity.CurrentTestName ? Unity.CurrentTestName : "TEST", (unsigned int)line, msg ? msg : "");
    }
}

void UnityAssertFalse(int condition, const char* msg, uint32_t line) {
    if (condition) {
        Unity.CurrentTestFailed = 1;
        printf("  ✗ FAIL: %s (line %u): Expected FALSE was TRUE (%s)\n",
               Unity.CurrentTestName ? Unity.CurrentTestName : "TEST", (unsigned int)line, msg ? msg : "");
    }
}

void UnityAssertNull(const void* pointer, const char* msg, uint32_t line) {
    if (pointer != NULL) {
        Unity.CurrentTestFailed = 1;
        printf("  ✗ FAIL: %s (line %u): Expected NULL pointer (%s)\n",
               Unity.CurrentTestName ? Unity.CurrentTestName : "TEST", (unsigned int)line, msg ? msg : "");
    }
}

void UnityAssertNotNull(const void* pointer, const char* msg, uint32_t line) {
    if (pointer == NULL) {
        Unity.CurrentTestFailed = 1;
        printf("  ✗ FAIL: %s (line %u): Expected NOT NULL pointer (%s)\n",
               Unity.CurrentTestName ? Unity.CurrentTestName : "TEST", (unsigned int)line, msg ? msg : "");
    }
}
