import { Minimatch } from "minimatch";

export function isSupportedFileType(path: string): boolean {
    return path.split(".").pop().toLowerCase() === "md";
}

// Reuse the compiled glob across files, keeping literal prefix matches cheap.
export function createPathMatcher(pattern: string): (path: string) => boolean {
    let glob: Minimatch | undefined;
    return (path) => {
        if (path.startsWith(pattern)) return true;
        glob ??= new Minimatch(pattern);
        return glob.match(path);
    };
}

export function pathMatchesPattern(path: string, pattern: string): boolean {
    return createPathMatcher(pattern)(path);
}
