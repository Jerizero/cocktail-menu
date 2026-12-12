import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");

function findTrackedIgnoredFiles(cwd: string): string[] {
  const output = execFileSync(
    "git",
    ["ls-files", "--cached", "--ignored", "--exclude-standard"],
    { cwd, encoding: "utf8" }
  );

  return output
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
}

describe("git hygiene", () => {
  const hasGitMetadata = existsSync(join(REPO_ROOT, ".git"));

  it.skipIf(!hasGitMetadata)(
    "does not track any files that match .gitignore",
    () => {
      const trackedIgnoredFiles = findTrackedIgnoredFiles(REPO_ROOT);

      expect(
        trackedIgnoredFiles,
        `Tracked files matching .gitignore:\n${trackedIgnoredFiles.join("\n")}`
      ).toEqual([]);
    }
  );

  it("detects tracked files that match .gitignore", () => {
    const tempRepo = mkdtempSync(join(tmpdir(), "cocktail-menu-git-hygiene-"));

    try {
      execFileSync("git", ["init", "-q"], { cwd: tempRepo });
      writeFileSync(join(tempRepo, ".gitignore"), "claude-progress.json\n");
      writeFileSync(join(tempRepo, "claude-progress.json"), "{}\n");
      execFileSync("git", ["add", "-f", "claude-progress.json"], {
        cwd: tempRepo,
      });

      expect(findTrackedIgnoredFiles(tempRepo)).toEqual([
        "claude-progress.json",
      ]);
    } finally {
      rmSync(tempRepo, { recursive: true, force: true });
    }
  });
});
