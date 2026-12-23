import { Question } from "src/data/data-structures/card/questions/question";
import { Deck } from "src/data/data-structures/deck/deck";
import { ISRNoteTFile } from "src/data/data-structures/file/note-file";
import { SRSettings } from "src/data/settings";
import { cyrb53 } from "src/utils/strings";

export class NoteChangedError extends Error {}

export class Note {
    private sourceHash: string;
    file: ISRNoteTFile;
    questionList: Question[];

    get hasChanged(): boolean {
        return this.questionList.some((question) => question.hasChanged);
    }

    get filePath(): string {
        return this.file.path;
    }

    constructor(file: ISRNoteTFile, questionList: Question[], sourceText: string) {
        this.sourceHash = cyrb53(sourceText ?? "");
        this.file = file;
        this.questionList = questionList;
        questionList.forEach((question) => (question.note = this));
    }

    appendCardsToDeck(deck: Deck): void {
        for (const question of this.questionList) {
            for (const card of question.cards) {
                deck.appendRepItem(question.topicPathList, card);
            }
        }
    }

    debugLogToConsole(desc: string = "") {
        let str: string = `Note: ${desc}: ${this.questionList.length} questions\r\n`;
        for (let i = 0; i < this.questionList.length; i++) {
            const q: Question = this.questionList[i];
            str += `[${i}]: ${q.questionType}: ${q.lineNo}: ${q.topicPathList?.format("|")}: ${
                q.questionText.original
            }\r\n`;
        }
        console.debug(str);
    }

    // A cached question can still be a substring of a newer answer or schedule.
    // Compare inside Vault.process so the check and the write use the same text.
    async update(updateText: (text: string) => string): Promise<void> {
        const updated = await this.file.process((current) => {
            if (cyrb53(current) !== this.sourceHash) throw new NoteChangedError();
            return updateText(current);
        });
        this.sourceHash = cyrb53(updated);
    }

    async writeNoteFile(settings: SRSettings): Promise<void> {
        try {
            await this.update((text) => {
                for (const question of this.questionList) {
                    if (question.hasChanged) {
                        text = question.updateQuestionWithinNoteText(text, settings);
                    }
                }
                return text;
            });
            this.questionList.forEach((question) => (question.hasChanged = false));
        } catch (error) {
            // Defer automatic repairs to the next scan if an external edit won the race.
            if (!(error instanceof NoteChangedError)) throw error;
        }
    }
}
