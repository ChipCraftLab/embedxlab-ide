#include "unity.h"
#include <stdint.h>
#include <stdbool.h>

// Firmware State Machine Definition
typedef enum {
    FSM_STATE_INIT = 0,
    FSM_STATE_IDLE,
    FSM_STATE_SAMPLING,
    FSM_STATE_TRANSMITTING,
    FSM_STATE_FAULT
} FsmState_t;

typedef enum {
    FSM_EVENT_START = 0,
    FSM_EVENT_TRIGGER_SAMPLE,
    FSM_EVENT_SAMPLE_COMPLETE,
    FSM_EVENT_TX_COMPLETE,
    FSM_EVENT_ERROR_OCCURRED,
    FSM_EVENT_RESET
} FsmEvent_t;

typedef struct {
    FsmState_t currentState;
    uint32_t sampleCount;
    uint32_t errorCount;
} FirmwareFsm_t;

static FirmwareFsm_t g_fsm;

void fsm_init(FirmwareFsm_t* fsm) {
    fsm->currentState = FSM_STATE_INIT;
    fsm->sampleCount = 0;
    fsm->errorCount = 0;
}

bool fsm_process_event(FirmwareFsm_t* fsm, FsmEvent_t event) {
    switch (fsm->currentState) {
        case FSM_STATE_INIT:
            if (event == FSM_EVENT_START) {
                fsm->currentState = FSM_STATE_IDLE;
                return true;
            }
            break;

        case FSM_STATE_IDLE:
            if (event == FSM_EVENT_TRIGGER_SAMPLE) {
                fsm->currentState = FSM_STATE_SAMPLING;
                return true;
            }
            break;

        case FSM_STATE_SAMPLING:
            if (event == FSM_EVENT_SAMPLE_COMPLETE) {
                fsm->sampleCount++;
                fsm->currentState = FSM_STATE_TRANSMITTING;
                return true;
            } else if (event == FSM_EVENT_ERROR_OCCURRED) {
                fsm->errorCount++;
                fsm->currentState = FSM_STATE_FAULT;
                return true;
            }
            break;

        case FSM_STATE_TRANSMITTING:
            if (event == FSM_EVENT_TX_COMPLETE) {
                fsm->currentState = FSM_STATE_IDLE;
                return true;
            }
            break;

        case FSM_STATE_FAULT:
            if (event == FSM_EVENT_RESET) {
                fsm->currentState = FSM_STATE_IDLE;
                return true;
            }
            break;
    }
    return false;
}

void setUp(void) {
    fsm_init(&g_fsm);
}

void tearDown(void) {}

void test_fsm_initial_state_should_be_init(void) {
    TEST_ASSERT_EQUAL(FSM_STATE_INIT, g_fsm.currentState);
    TEST_ASSERT_EQUAL(0, g_fsm.sampleCount);
    TEST_ASSERT_EQUAL(0, g_fsm.errorCount);
}

void test_fsm_transition_init_to_idle_on_start(void) {
    bool handled = fsm_process_event(&g_fsm, FSM_EVENT_START);
    TEST_ASSERT_TRUE(handled);
    TEST_ASSERT_EQUAL(FSM_STATE_IDLE, g_fsm.currentState);
}

void test_fsm_sampling_and_transmission_cycle(void) {
    fsm_process_event(&g_fsm, FSM_EVENT_START);

    // Trigger sample
    bool res1 = fsm_process_event(&g_fsm, FSM_EVENT_TRIGGER_SAMPLE);
    TEST_ASSERT_TRUE(res1);
    TEST_ASSERT_EQUAL(FSM_STATE_SAMPLING, g_fsm.currentState);

    // Complete sample
    bool res2 = fsm_process_event(&g_fsm, FSM_EVENT_SAMPLE_COMPLETE);
    TEST_ASSERT_TRUE(res2);
    TEST_ASSERT_EQUAL(FSM_STATE_TRANSMITTING, g_fsm.currentState);
    TEST_ASSERT_EQUAL(1, g_fsm.sampleCount);

    // Complete TX -> Return to IDLE
    bool res3 = fsm_process_event(&g_fsm, FSM_EVENT_TX_COMPLETE);
    TEST_ASSERT_TRUE(res3);
    TEST_ASSERT_EQUAL(FSM_STATE_IDLE, g_fsm.currentState);
}

void test_fsm_fault_recovery_path(void) {
    fsm_process_event(&g_fsm, FSM_EVENT_START);
    fsm_process_event(&g_fsm, FSM_EVENT_TRIGGER_SAMPLE);

    // Inject Error during sampling
    bool errorHandled = fsm_process_event(&g_fsm, FSM_EVENT_ERROR_OCCURRED);
    TEST_ASSERT_TRUE(errorHandled);
    TEST_ASSERT_EQUAL(FSM_STATE_FAULT, g_fsm.currentState);
    TEST_ASSERT_EQUAL(1, g_fsm.errorCount);

    // Reset from fault state
    bool resetHandled = fsm_process_event(&g_fsm, FSM_EVENT_RESET);
    TEST_ASSERT_TRUE(resetHandled);
    TEST_ASSERT_EQUAL(FSM_STATE_IDLE, g_fsm.currentState);
}

int main(void) {
    UNITY_BEGIN();
    RUN_TEST(test_fsm_initial_state_should_be_init);
    RUN_TEST(test_fsm_transition_init_to_idle_on_start);
    RUN_TEST(test_fsm_sampling_and_transmission_cycle);
    RUN_TEST(test_fsm_fault_recovery_path);
    return UNITY_END();
}
