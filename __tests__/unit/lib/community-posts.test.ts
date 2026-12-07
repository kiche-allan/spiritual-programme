import { excerptOf, isAdminEmail, slugify, validateSubmission, wordCount } from "@/lib/community-posts";

const words = (n: number) => Array.from({ length: n }, (_, i) => `word${i}`).join(" ");
const base = { title: "When Church Is the Walk Home", kind: "reflection", body: words(60), authorName: "Grace W.", authorTown: "Nairobi" };

describe("validateSubmission", () => {
  it("accepts a good post and trims fields", () => {
    const r = validateSubmission({ ...base, title: "  When Church Is the Walk Home  " });
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.value.title).toBe("When Church Is the Walk Home");
  });
  it("rejects a short body", () => {
    expect(validateSubmission({ ...base, body: words(10) }).ok).toBe(false);
  });
  it("rejects an over-long body", () => {
    expect(validateSubmission({ ...base, body: words(1300) }).ok).toBe(false);
  });
  it.each(["Visit https://example.com now", "see www.mysite.co.ke", "buy at shop.com today"])(
    "rejects links: %s", (t) => {
      expect(validateSubmission({ ...base, body: `${words(50)} ${t}` }).ok).toBe(false);
    });
  it("rejects phone numbers", () => {
    expect(validateSubmission({ ...base, body: `${words(50)} call 0712 345 678` }).ok).toBe(false);
  });
  it("rejects an unknown kind and a missing name", () => {
    expect(validateSubmission({ ...base, kind: "advert" }).ok).toBe(false);
    expect(validateSubmission({ ...base, authorName: "" }).ok).toBe(false);
  });
});

describe("helpers", () => {
  it("counts words", () => expect(wordCount("a b  c\nd")).toBe(4));
  it("makes URL-safe slugs with a suffix", () => {
    expect(slugify("When Church Is the Walk Home!")).toMatch(/^when-church-is-the-walk-home-[a-z0-9]{1,4}$/);
  });
  it("builds a short excerpt from the first paragraph", () => {
    expect(excerptOf(`${"x".repeat(300)}\n\nsecond`).length).toBeLessThanOrEqual(171);
  });
  it("matches admin emails case-insensitively from ADMIN_EMAILS", () => {
    process.env.ADMIN_EMAILS = "A@x.com, b@y.com";
    expect(isAdminEmail("a@X.com")).toBe(true);
    expect(isAdminEmail("c@z.com")).toBe(false);
    expect(isAdminEmail(null)).toBe(false);
    delete process.env.ADMIN_EMAILS;
    expect(isAdminEmail("a@x.com")).toBe(false);
  });
});
