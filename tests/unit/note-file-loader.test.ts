import { TopicPath } from "src/data/data-structures/deck/topic-path";
import { DEFAULT_SETTINGS } from "src/data/settings";
import { Note } from "src/note/note";
import { NoteFileLoader } from "src/note/note-file-loader";
import { TextDirection } from "src/utils/strings";

import { UnitTestSRFile } from "./helpers/unit-test-file";
import { unitTestSetupStandardDataStoreAlgorithm } from "./helpers/unit-test-setup";

const noteFileLoader: NoteFileLoader = new NoteFileLoader(DEFAULT_SETTINGS);

beforeAll(() => {
    unitTestSetupStandardDataStoreAlgorithm(DEFAULT_SETTINGS);
});

describe("load", () => {
    test("parses ordinary flashcards without an uncached read", async () => {
        const file = new UnitTestSRFile("#flashcards/test\nQ::A");
        const cachedRead = jest.spyOn(file, "cachedRead");
        const read = jest.spyOn(file, "read");

        const note = await noteFileLoader.load(file, TextDirection.Ltr, TopicPath.emptyPath);

        expect(note.questionList).toHaveLength(1);
        expect(cachedRead).toHaveBeenCalledTimes(1);
        expect(read).not.toHaveBeenCalled();
    });

    test("rechecks a cached schedule repair against the current note", async () => {
        const file = new UnitTestSRFile("#flashcards/test\nUpdated::A");
        jest.spyOn(file, "cachedRead").mockResolvedValue(
            "#flashcards/test\nOld::A\n<!--SR:!2023-09-02,4,270!2023-09-02,5,270-->",
        );
        const read = jest.spyOn(file, "read");

        const note = await noteFileLoader.load(file, TextDirection.Ltr, TopicPath.emptyPath);

        expect(read).toHaveBeenCalledTimes(1);
        expect(note.hasChanged).toBe(false);
        expect(note.questionList[0].cards[0].front).toBe("Updated");
    });

    test("Multiple questions, none with too many schedule details", async () => {
        const noteText: string = `#flashcards/test
Q1::A1
#flashcards Q2::A2
<!--SR:!2023-09-02,4,270-->
Q3:::A3
<!--SR:!2023-09-02,4,270-->
`;
        const file: UnitTestSRFile = new UnitTestSRFile(noteText);
        const note: Note = await noteFileLoader.load(file, TextDirection.Ltr, TopicPath.emptyPath);
        expect(note.hasChanged).toEqual(false);
    });

    test("Multiple questions, some with too many schedule details", async () => {
        const noteText: string = `#flashcards/test
Q1::A1
#flashcards Q2::A2
<!--SR:!2023-09-02,4,270!2023-09-02,4,270-->
Q3:::A3
<!--SR:!2023-09-02,4,270-->
`;
        const file: UnitTestSRFile = new UnitTestSRFile(noteText);
        const note: Note = await noteFileLoader.load(file, TextDirection.Ltr, TopicPath.emptyPath);
        expect(note.hasChanged).toEqual(true);
    });
});
