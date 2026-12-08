import test from "node:test";
import assert from "node:assert/strict";
import { approveProject, createDraft, createHandoffBundle, createProject, regenerateImage, updateDraft } from "../src/core.mjs";

test("empty theme is rejected", () => {
  assert.throws(() => createDraft("  "), /投稿テーマ/);
});

test("project creation produces an editable draft and local image", () => {
  const project = createProject("春の受付花", new Date("2026-12-09T00:00:00Z"));
  assert.equal(project.status, "review");
  assert.match(project.draft.caption, /春の受付花/);
  assert.match(project.imageUrl, /^data:image\/svg\+xml/);
  assert.equal(project.approved, false);
});

test("editing invalidates a prior approval", () => {
  const approved = approveProject(createProject("季節の花"));
  const edited = updateDraft(approved, "caption", "更新した本文");
  assert.equal(edited.approved, false);
  assert.equal(edited.handoff, null);
});

test("regeneration increments image version and keeps publishing disabled", () => {
  const edited = updateDraft(createProject("夏の花"), "caption", "待機中に更新した本文");
  const project = regenerateImage(edited);
  assert.equal(project.imageVersion, 2);
  assert.equal(project.status, "review");
  assert.equal(project.approved, false);
  assert.equal(project.draft.caption, "待機中に更新した本文");
});

test("approval creates a manual-only handoff without credentials", () => {
  const approved = approveProject(createProject("秋の花"));
  const bundle = createHandoffBundle(approved);
  assert.equal(bundle.publishMode, "manual-only");
  assert.equal(bundle.safeguards.instagramPublished, false);
  assert.equal(bundle.safeguards.credentialsIncluded, false);
  assert.equal(bundle.safeguards.paidApiUsed, false);
  assert.match(bundle.image.dataUrl, /^data:image\/svg\+xml/);
});
