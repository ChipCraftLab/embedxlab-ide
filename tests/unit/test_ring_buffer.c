#include "unity.h"
#include <stdint.h>
#include <stdbool.h>

#define RING_BUF_SIZE 8

typedef struct {
    uint8_t buffer[RING_BUF_SIZE];
    uint16_t head;
    uint16_t tail;
    uint16_t count;
} RingBuffer_t;

static RingBuffer_t g_ring;

void ring_init(RingBuffer_t* rb) {
    rb->head = 0;
    rb->tail = 0;
    rb->count = 0;
    memset(rb->buffer, 0, sizeof(rb->buffer));
}

bool ring_put(RingBuffer_t* rb, uint8_t byte) {
    if (rb->count >= RING_BUF_SIZE) {
        return false; // Buffer full
    }
    rb->buffer[rb->head] = byte;
    rb->head = (rb->head + 1) % RING_BUF_SIZE;
    rb->count++;
    return true;
}

bool ring_get(RingBuffer_t* rb, uint8_t* outByte) {
    if (rb->count == 0) {
        return false; // Buffer empty
    }
    *outByte = rb->buffer[rb->tail];
    rb->tail = (rb->tail + 1) % RING_BUF_SIZE;
    rb->count--;
    return true;
}

void setUp(void) {
    ring_init(&g_ring);
}

void tearDown(void) {}

void test_ring_buffer_init_empty(void) {
    TEST_ASSERT_EQUAL(0, g_ring.count);
    TEST_ASSERT_EQUAL(0, g_ring.head);
    TEST_ASSERT_EQUAL(0, g_ring.tail);

    uint8_t dummy = 0;
    TEST_ASSERT_FALSE(ring_get(&g_ring, &dummy));
}

void test_ring_buffer_put_and_get_fifo_order(void) {
    TEST_ASSERT_TRUE(ring_put(&g_ring, 0xAA));
    TEST_ASSERT_TRUE(ring_put(&g_ring, 0xBB));
    TEST_ASSERT_TRUE(ring_put(&g_ring, 0xCC));
    TEST_ASSERT_EQUAL(3, g_ring.count);

    uint8_t val = 0;
    TEST_ASSERT_TRUE(ring_get(&g_ring, &val));
    TEST_ASSERT_EQUAL_HEX32(0xAA, val);

    TEST_ASSERT_TRUE(ring_get(&g_ring, &val));
    TEST_ASSERT_EQUAL_HEX32(0xBB, val);

    TEST_ASSERT_TRUE(ring_get(&g_ring, &val));
    TEST_ASSERT_EQUAL_HEX32(0xCC, val);

    TEST_ASSERT_EQUAL(0, g_ring.count);
}

void test_ring_buffer_overflow_protection(void) {
    for (int i = 0; i < RING_BUF_SIZE; i++) {
        TEST_ASSERT_TRUE(ring_put(&g_ring, (uint8_t)(i + 1)));
    }
    TEST_ASSERT_EQUAL(RING_BUF_SIZE, g_ring.count);

    // 9th byte should fail overflow protection
    TEST_ASSERT_FALSE(ring_put(&g_ring, 0xFF));
    TEST_ASSERT_EQUAL(RING_BUF_SIZE, g_ring.count);
}

void test_ring_buffer_circular_wrap_around(void) {
    // Fill 6 bytes, drain 4 bytes, write 4 bytes to force circular wrap
    for (int i = 0; i < 6; i++) {
        ring_put(&g_ring, (uint8_t)(i + 0x10));
    }
    for (int i = 0; i < 4; i++) {
        uint8_t val;
        ring_get(&g_ring, &val);
    }
    for (int i = 0; i < 4; i++) {
        TEST_ASSERT_TRUE(ring_put(&g_ring, (uint8_t)(i + 0x50)));
    }

    uint8_t out;
    ring_get(&g_ring, &out);
    TEST_ASSERT_EQUAL_HEX32(0x14, out);

    ring_get(&g_ring, &out);
    TEST_ASSERT_EQUAL_HEX32(0x15, out);

    ring_get(&g_ring, &out);
    TEST_ASSERT_EQUAL_HEX32(0x50, out);
}

int main(void) {
    UNITY_BEGIN();
    RUN_TEST(test_ring_buffer_init_empty);
    RUN_TEST(test_ring_buffer_put_and_get_fifo_order);
    RUN_TEST(test_ring_buffer_overflow_protection);
    RUN_TEST(test_ring_buffer_circular_wrap_around);
    return UNITY_END();
}
