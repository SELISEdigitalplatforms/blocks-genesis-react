import { describe, expect, it } from "vitest";
import { scoreCommand } from "./rank";

describe("scoreCommand", () => {
  it("orders exact, prefix, word-prefix and substring matches on the name", () => {
    const exact = scoreCommand("Add Role", [], "add role");
    const prefix = scoreCommand("Add Roles Now", [], "add role");
    const wordPrefix = scoreCommand("View Roles", [], "roles");
    const substring = scoreCommand("Controles", [], "roles");

    expect(exact).toBeGreaterThan(prefix);
    expect(prefix).toBeGreaterThan(wordPrefix);
    expect(wordPrefix).toBeGreaterThan(substring);
  });

  it("matches every term of a query against the name in any order", () => {
    expect(scoreCommand("Invite People", [], "people invite")).toBeGreaterThan(
      scoreCommand("Remove Access", ["people"], "people"),
    );
  });

  it("matches terms split across the name and its keywords", () => {
    expect(scoreCommand("Production", ["Acme"], "acme prod")).toBeGreaterThan(
      0,
    );
    expect(scoreCommand("Production", ["Other"], "acme prod")).toBe(0);
  });

  it("ignores punctuation and spacing when comparing", () => {
    expect(scoreCommand("Pre-Prod", [], "preprod")).toBeGreaterThan(0);
    expect(scoreCommand("Prod Shadow", [], "prodshadow")).toBeGreaterThan(0);
  });

  it("anchors fuzzy matches to the start of a word", () => {
    expect(scoreCommand("View People", [], "vp")).toBeGreaterThan(0);
    expect(scoreCommand("Create Secret", [], "ac")).toBe(0);
  });

  it("does not fuzzy-match across a sentence-long description", () => {
    expect(
      scoreCommand(
        "Delete Domain",
        ["Remove a custom domain from this environment"],
        "rce",
      ),
    ).toBe(0);
  });
});
