import { describe, expect, it } from "vitest";
import { slugify } from "./slugify";

describe("slugify", () => {
  it("lowercases and hyphenates", () => {
    expect(slugify("Weekly Standup")).toBe("weekly-standup");
  });

  it("collapses runs of non-alphanumeric characters", () => {
    expect(slugify("Q&A -- Session!!")).toBe("q-a-session");
  });

  it("trims leading and trailing hyphens", () => {
    expect(slugify("  --hello--  ")).toBe("hello");
  });

  it("falls back to 'room' for an empty or fully-stripped input", () => {
    expect(slugify("")).toBe("room");
    expect(slugify("!!!")).toBe("room");
  });
});
