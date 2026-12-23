import type { OsrCore } from "src/data/core";
import { Deck } from "src/data/data-structures/deck/deck";
import { DEFAULT_SETTINGS } from "src/data/settings";
import type SRPlugin from "src/main";
import { FlashcardReviewMode } from "src/scheduling/flashcard-review-sequencer";
import { ReviewQueueLoader } from "src/ui/review-queue-loader";

import { unitTestSetupStandardDataStoreAlgorithm } from "../helpers/unit-test-setup";

test("opening uses the synced decks and subsequent reloads use fresh decks", async () => {
    unitTestSetupStandardDataStoreAlgorithm(DEFAULT_SETTINGS);
    const initial = new Deck("root", null);
    const core = { reviewableDeckTree: initial, remainingDeckTree: new Deck("root", null) };
    const sync = jest.fn(() => {
        core.reviewableDeckTree = new Deck("root", null);
        return Promise.resolve();
    });
    const plugin = {
        dataManager: { osrCore: core, sync, syncLock: false, data: { settings: DEFAULT_SETTINGS } },
    } as unknown as SRPlugin;
    const loader = new ReviewQueueLoader(plugin, core as OsrCore, null, FlashcardReviewMode.Review);

    const opened = await loader.buildReviewQueue();
    expect(opened.originalDeckTree).toBe(initial);
    expect(sync).not.toHaveBeenCalled();

    loader.setReviewMode(FlashcardReviewMode.Cram);
    const switched = await loader.reloadReviewQueue();
    expect(sync).toHaveBeenCalledTimes(1);
    expect(switched.originalDeckTree).toBe(core.reviewableDeckTree);
    expect(switched.originalDeckTree).not.toBe(initial);

    const refreshed = await loader.reloadReviewQueue();
    expect(sync).toHaveBeenCalledTimes(2);
    expect(refreshed.originalDeckTree).not.toBe(switched.originalDeckTree);
});
