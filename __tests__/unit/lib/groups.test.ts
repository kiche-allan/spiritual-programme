import {
  GROUP_LIMITS, makeCode, normaliseCode, validateName, validateDisplayName,
  validateQuestion, validateWeek, validateDay,
} from "@/lib/groups";

describe("invite codes", () => {
  it("makes 6-character codes without look-alike characters", () => {
    for (let i = 0; i < 200; i++) expect(makeCode()).toMatch(/^[A-HJ-NP-Z2-9]{6}$/);
  });
  it("is deterministic for a fixed random source", () => {
    expect(makeCode(() => 0)).toBe("AAAAAA");
  });
  it("accepts codes typed with WWG prefix, dashes, spaces and lower case", () => {
    expect(normaliseCode("wwg-7k4p2x")).toBe("7K4P2X");
    expect(normaliseCode(" 7K4P2X ")).toBe("7K4P2X");
  });
  it("rejects bad codes", () => {
    expect(normaliseCode("ABC")).toBeNull();
    expect(normaliseCode("")).toBeNull();
    expect(normaliseCode(42)).toBeNull();
    expect(normaliseCode("ABCDEFGH")).toBeNull();
  });
});

describe("validators", () => {
  it("group name: trims, enforces length, refuses links", () => {
    expect(validateName("  Youth Team  ")).toEqual({ ok: true, value: "Youth Team" });
    expect(validateName("ab").ok).toBe(false);
    expect(validateName("x".repeat(GROUP_LIMITS.nameMax + 1)).ok).toBe(false);
    expect(validateName("Join www.example.com").ok).toBe(false);
    expect(validateName("Call @me").ok).toBe(false);
  });
  it("display name: required, short, no handles", () => {
    expect(validateDisplayName("Grace")).toEqual({ ok: true, value: "Grace" });
    expect(validateDisplayName("   ").ok).toBe(false);
    expect(validateDisplayName("x".repeat(31)).ok).toBe(false);
    expect(validateDisplayName("grace@mail").ok).toBe(false);
    expect(validateDisplayName(null).ok).toBe(false);
  });
  it("question: 3 to 300 characters", () => {
    expect(validateQuestion("Why?").ok).toBe(true);
    expect(validateQuestion("hi").ok).toBe(false);
    expect(validateQuestion("x".repeat(301)).ok).toBe(false);
  });
  it("week must exist, day must be 1 to 7", () => {
    expect(validateWeek(36).ok).toBe(true);
    expect(validateWeek(9999).ok).toBe(false);
    expect(validateWeek("36").ok).toBe(false);
    expect(validateDay(1).ok).toBe(true);
    expect(validateDay(7).ok).toBe(true);
    expect(validateDay(0).ok).toBe(false);
    expect(validateDay(8).ok).toBe(false);
    expect(validateDay(1.5).ok).toBe(false);
  });
});
