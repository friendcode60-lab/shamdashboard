import { describe, expect, it } from "vitest";
import { activityDays, cleanUsername, countToday } from "@/lib/coding-sync";

describe("coding sync", () => {
  it("turns timestamps into unique local days", () => {
    const a = new Date(2026, 11, 1, 9).getTime();
    const b = new Date(2026, 11, 1, 22).getTime();
    const c = new Date(2026, 10, 30, 10).getTime();
    expect(activityDays([a, b, c])).toEqual(["2026-11-30", "2026-12-01"]);
    expect(countToday([a, b, c], new Date(2026, 11, 1, 23))).toBe(2);
  });
  it("cleans usernames", () => expect(cleanUsername(" @yogesh_g-1! ")).toBe("yogesh_g-1"));
  it("takes the username out of profile links", () => {
    expect(cleanUsername("https://github.com/yogesh-g")).toBe("yogesh-g");
    expect(cleanUsername("https://leetcode.com/u/yogesh_g/")).toBe("yogesh_g");
    expect(cleanUsername("leetcode.com/yogesh_g")).toBe("yogesh_g");
  });
});
