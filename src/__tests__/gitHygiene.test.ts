import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");

function cleanGitEnv(): NodeJS.ProcessEnv {
  const env: NodeJS.ProcessEnv = { ...process.env };
  for (const key of Object.keys(env)) {
    if (key.startsWith("GIT_")) {
      delete env[key];
    }
  }
  return env;
}

function hasGitBinary(): boolean {
  try {
    execFileSync("git", ["--version"], {
      env: cleanGitEnv(),
      stdio: "ignore",
    });
    return true;
  } catch {
    return false;
  }
}

function findTrackedIgnoredFiles(
  cwd: string,
  env: NodeJS.ProcessEnv = cleanGitEnv()
): string[] {
  const output = execFileSync(
    "git",
    ["ls-files", "--cached", "--ignored", "--exclude-standard"],
    { cwd, encoding: "utf8", env }
  );

  return output
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
}

describe("git hygiene", () => {
  const gitAvailable = hasGitBinary();
  const hasGitMetadata = existsSync(join(REPO_ROOT, ".git"));

  it.skipIf(!gitAvailable || !hasGitMetadata)(
    "does not track any files that match .gitignore",
    () => {
      const trackedIgnoredFiles = findTrackedIgnoredFiles(
        REPO_ROOT,
        cleanGitEnv()
      );

      expect(
        trackedIgnoredFiles,
        `Tracked files matching .gitignore:\n${trackedIgnoredFiles.join("\n")}`
      ).toEqual([]);
    }
  );

  it.skipIf(!gitAvailable)(
    "detects tracked files that match .gitignore",
    () => {
      const tempRepo = mkdtempSync(
        join(tmpdir(), "cocktail-menu-git-hygiene-")
      );
      const env = cleanGitEnv();

      try {
        execFileSync("git", ["init", "-q"], { cwd: tempRepo, env });
        writeFileSync(join(tempRepo, ".gitignore"), "claude-progress.json\n");
        writeFileSync(join(tempRepo, "claude-progress.json"), "{}\n");
        execFileSync("git", ["add", "-f", "claude-progress.json"], {
          cwd: tempRepo,
          env,
        });

        expect(findTrackedIgnoredFiles(tempRepo, env)).toEqual([
          "claude-progress.json",
        ]);
      } finally {
        rmSync(tempRepo, { recursive: true, force: true });
      }
    }
  );
});
