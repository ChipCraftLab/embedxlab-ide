#ifndef UNITY_FRAMEWORK_H
#define UNITY_FRAMEWORK_H

#include <stddef.h>
#include <stdint.h>
#include <stdio.h>
#include <string.h>

#ifdef __cplusplus
extern "C" {
#endif

typedef void (*UnityTestFunction)(void);

typedef struct {
    uint32_t NumberOfTests;
    uint32_t TestFailures;
    uint32_t TestIgnores;
    uint32_t CurrentTestFailed;
    uint32_t CurrentTestIgnored;
    const char* CurrentTestName;
    uint32_t CurrentTestLineNumber;
} UnityStorageType;

extern UnityStorageType Unity;

void UnityBegin(const char* filename);
int  UnityEnd(void);
void UnityConcludeTest(void);
void UnityDefaultTestRun(UnityTestFunction Func, const char* FuncName, const int FuncLineNum);

void setUp(void);
void tearDown(void);

void UnityAssertEqualNumber(int32_t expected, int32_t actual, const char* msg, uint32_t line);
void UnityAssertBits(uint32_t mask, uint32_t expected, uint32_t actual, const char* msg, uint32_t line);
void UnityAssertTrue(int condition, const char* msg, uint32_t line);
void UnityAssertFalse(int condition, const char* msg, uint32_t line);
void UnityAssertNull(const void* pointer, const char* msg, uint32_t line);
void UnityAssertNotNull(const void* pointer, const char* msg, uint32_t line);

#define TEST_ASSERT(condition)            UnityAssertTrue((condition), #condition, __LINE__)
#define TEST_ASSERT_TRUE(condition)       UnityAssertTrue((condition), #condition, __LINE__)
#define TEST_ASSERT_FALSE(condition)      UnityAssertFalse((condition), #condition, __LINE__)
#define TEST_ASSERT_NULL(pointer)         UnityAssertNull((pointer), #pointer, __LINE__)
#define TEST_ASSERT_NOT_NULL(pointer)     UnityAssertNotNull((pointer), #pointer, __LINE__)
#define TEST_ASSERT_EQUAL(expected, actual) UnityAssertEqualNumber((int32_t)(expected), (int32_t)(actual), NULL, __LINE__)
#define TEST_ASSERT_EQUAL_INT(expected, actual) UnityAssertEqualNumber((int32_t)(expected), (int32_t)(actual), NULL, __LINE__)
#define TEST_ASSERT_EQUAL_HEX32(expected, actual) UnityAssertEqualNumber((int32_t)(expected), (int32_t)(actual), NULL, __LINE__)
#define TEST_ASSERT_BITS(mask, expected, actual) UnityAssertBits((uint32_t)(mask), (uint32_t)(expected), (uint32_t)(actual), NULL, __LINE__)

#define RUN_TEST(func) UnityDefaultTestRun(func, #func, __LINE__)

#define UNITY_BEGIN() UnityBegin(__FILE__)
#define UNITY_END()   UnityEnd()

#ifdef __cplusplus
}
#endif

#endif /* UNITY_FRAMEWORK_H */
