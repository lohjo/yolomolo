import { describe, it, expect } from "vitest"
import { readFileSync, readdirSync } from "node:fs"
import { join } from "node:path"

const STDLIB = new Set([
  "argparse",
  "asyncio",
  "base64",
  "collections",
  "contextlib",
  "dataclasses",
  "functools",
  "hashlib",
  "io",
  "itertools",
  "json",
  "logging",
  "math",
  "os",
  "pathlib",
  "random",
  "re",
  "sys",
  "threading",
  "time",
  "typing",
])

// Import name on the left, PyPI distribution name on the right.
const DISTRIBUTION: Record<string, string> = { PIL: "pillow" }

function importedModules(dir: string): Set<string> {
  const files = readdirSync(dir).filter((f) => f.endsWith(".py"))
  const local = new Set(files.map((f) => f.replace(/\.py$/, "")))
  const found = new Set<string>()

  for (const file of files) {
    const source = readFileSync(join(dir, file), "utf8")
    for (const line of source.split("\n")) {
      const match = line.match(/^\s*(?:import|from)\s+([A-Za-z_][\w]*)/)
      if (!match) continue
      const root = match[1]
      if (STDLIB.has(root) || local.has(root)) continue
      found.add(DISTRIBUTION[root] ?? root)
    }
  }
  return found
}

function declaredDistributions(path: string): Set<string> {
  return new Set(
    readFileSync(path, "utf8")
      .split("\n")
      .map((l) => l.split("#")[0].trim())
      .filter(Boolean)
      .map((l) => l.split(/[<>=!\[]/)[0].trim().toLowerCase()),
  )
}

describe.each([
  ["backend", "backend/requirements.txt"],
  ["training", "training/requirements.txt"],
])("%s imports are declared", (dir, requirements) => {
  it(`every third-party module imported in ${dir}/ appears in ${requirements}`, () => {
    const declared = declaredDistributions(requirements)
    const missing = [...importedModules(dir)].filter(
      (m) => !declared.has(m.toLowerCase()),
    )

    expect(
      missing,
      `${dir}/ imports these but ${requirements} does not declare them: ` +
        `${missing.join(", ")}. Add them, or pip install -r will not give a ` +
        `working environment.`,
    ).toEqual([])
  })
})
