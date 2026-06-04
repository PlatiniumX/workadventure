import type { Readable, Unsubscriber } from "svelte/store";
import type { AnalyticsEventReportMessage } from "@workadventure/messages";
import { hasCapability } from "../Connection/Capabilities";

const ANALYTICS_EVENTS_CAPABILITY = "api/analytics/events-batch";
const CONVERSATION_ANALYTICS_SEND_INTERVAL_MS = 5_000;

export function subscribeToConversationAnalytics(
    inConversationStore: Readable<boolean>,
    sendReport: (message: AnalyticsEventReportMessage) => void,
    sendIntervalMs = CONVERSATION_ANALYTICS_SEND_INTERVAL_MS
): Unsubscriber {
    if (hasCapability(ANALYTICS_EVENTS_CAPABILITY) !== "v1") {
        return () => {};
    }

    let inConversation = false;
    const unsubscribe = inConversationStore.subscribe((value) => {
        inConversation = value;
    });

    const interval = setInterval(() => {
        if (!inConversation) {
            return;
        }

        const now = Date.now();
        sendReport({
            events: [
                {
                    eventName: "conversation.heartbeat",
                    source: "front",
                    clientEventTimeMs: now,
                    eventId: `conversation-heartbeat:${now}`,
                    properties: {
                        conversationType: "remote",
                        participantCount: 2,
                        sampleDurationSeconds: Math.round(sendIntervalMs / 1000),
                    },
                },
            ],
        });
    }, sendIntervalMs);

    return () => {
        clearInterval(interval);
        unsubscribe();
    };
}
