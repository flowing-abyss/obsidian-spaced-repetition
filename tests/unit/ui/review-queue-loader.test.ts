import type { OsrCore } from "src/data/core";
import { Deck } from "src/data/data-structures/deck/deck";
import { DEFAULT_SETTINGS } from "src/data/settings";
import type SRPlugin from "src/main";
import { FlashcardReviewMode } from "src/scheduling/flashcard-review-sequencer";
import { ReviewQueueLoader } from "src/ui/review-queue-loader";

import { unitTestSetupStandardDataStoreAlgorithm } from "../helpers/unit-test-setup";

function setup() {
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

    return { loader, sync, initial, core };
}

test("restoring a tab and changing mode refresh the initial synced decks", async () => {
    const { loader, sync, initial, core } = setup();
    const opened = await loader.loadReviewQueue();
    expect(opened.originalDeckTree).toBe(initial);
    expect(sync).not.toHaveBeenCalled();

    const restored = await loader.loadReviewQueue();
    expect(sync).toHaveBeenCalledTimes(1);
    expect(restored.originalDeckTree).toBe(core.reviewableDeckTree);
    expect(restored.originalDeckTree).not.toBe(initial);

    loader.setReviewMode(FlashcardReviewMode.Cram);
    const refreshed = await loader.loadReviewQueue();
    expect(sync).toHaveBeenCalledTimes(2);
    expect(refreshed.originalDeckTree).not.toBe(restored.originalDeckTree);
});

test("revealing an existing tab expires the unused sync before a later restore", async () => {
    const { loader, sync, initial } = setup();
    loader.invalidateInitialSync();
    const restored = await loader.loadReviewQueue();
    expect(sync).toHaveBeenCalledTimes(1);
    expect(restored.originalDeckTree).not.toBe(initial);
});
