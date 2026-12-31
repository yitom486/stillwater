import assert from "node:assert/strict";
import { test } from "node:test";
import {
  ARTICLE_BASE_CLASSNAME,
  getArticleClassName,
} from "../src/components/public/post/content/post-content-styles";

const essay = "wei-xue-ri-yi-wei-dao-ri-sun";

test("only the selected essay gets Folio, without Tailwind prose rules", () => {
  const classes = getArticleClassName("extra", essay).split(/\s+/);
  assert.ok(classes.includes("folio"));
  assert.ok(classes.includes("extra"));
  assert.ok(!classes.some((name) => name.includes("prose")));
});

test("other posts and project guides keep their existing classes", () => {
  for (const slug of [undefined, "", "another-post", `${essay}-notes`]) {
    assert.equal(getArticleClassName(undefined, slug), ARTICLE_BASE_CLASSNAME);
    assert.equal(getArticleClassName("extra", slug), `${ARTICLE_BASE_CLASSNAME} extra`);
  }
});
