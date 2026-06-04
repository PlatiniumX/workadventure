import { beforeEach, describe, expect, it, vi } from "vitest";
import { writable } from "svelte/store";
import { subscribeToConversationAnalytics } from "../../../src/front/WebRtc/ConversationAnalytics";

describe("subscribeToConversationAnalytics", () => {
    beforeEach(() => {
        vi.useFakeTimers();
    });

    it("does not emit heartbeats without the generic analytics capability", async () => {
        window.capabilities = {};
        const sendReport = vi.fn();
        const inConversation = writable(true);

        subscribeToConversationAnalytics(inConversation, sendReport);
        await vi.advanceTimersByTimeAsync(5_000);

        expect(sendReport).not.toHaveBeenCalled();
    });

    it("emits conversation heartbeats while the user is in a conversation", async () => {
        window.capabilities = {
            "api/analytics/events-batch": "v1",
        };
        const sendReport = vi.fn();
        const inConversation = writable(false);

        subscribeToConversationAnalytics(inConversation, sendReport);
        inConversation.set(true);
        await vi.advanceTimersByTimeAsync(5_000);

        expect(sendReport).toHaveBeenCalledWith({
            events: [
                expect.objectContaining({
                    eventName: "conversation.heartbeat",
                    source: "front",
                    eventId: expect.stringContaining("conversation-heartbeat"),
                    properties: expect.objectContaining({
                        conversationType: "remote",
                        participantCount: 2,
                        sampleDurationSeconds: 5,
                    }),
                }),
            ],
        });
    });
});
