import { describe, it, expect, vi, afterEach } from "vitest"
import {
  parseAllowlist,
  isAllowedEmail,
  allowlistFromEnv,
} from "@/lib/allowlist"

describe("parseAllowlist", () => {
  it("splits, trims and lowercases a comma-separated list", () => {
    expect(parseAllowlist(" A@Example.com , b@example.com ")).toEqual([
      "a@example.com",
      "b@example.com",
    ])
  })

  it("returns an empty list when the variable is unset or blank", () => {
    expect(parseAllowlist(undefined)).toEqual([])
    expect(parseAllowlist("")).toEqual([])
    expect(parseAllowlist(" , , ")).toEqual([])
  })
})

describe("isAllowedEmail", () => {
  it("admits an address on the list regardless of case", () => {
    expect(isAllowedEmail("User@Example.com", ["user@example.com"])).toBe(true)
  })

  it("rejects an address that is not on the list", () => {
    expect(isAllowedEmail("other@example.com", ["user@example.com"])).toBe(false)
  })

  it("rejects everyone when the list is empty, so an unset ALLOWED_EMAILS denies all sign-ins", () => {
    expect(isAllowedEmail("anyone@example.com", [])).toBe(false)
  })

  it("rejects a missing address", () => {
    expect(isAllowedEmail(null, ["user@example.com"])).toBe(false)
    expect(isAllowedEmail(undefined, ["user@example.com"])).toBe(false)
  })
})

describe("allowlistFromEnv", () => {
  afterEach(() => vi.unstubAllEnvs())

  it("yields no addresses when ALLOWED_EMAILS is unset, so there is no built-in default", () => {
    vi.stubEnv("ALLOWED_EMAILS", undefined)
    expect(allowlistFromEnv()).toEqual([])
  })

  it("reads the addresses the variable lists", () => {
    vi.stubEnv("ALLOWED_EMAILS", "A@example.com, b@example.com")
    expect(allowlistFromEnv()).toEqual(["a@example.com", "b@example.com"])
  })
})
