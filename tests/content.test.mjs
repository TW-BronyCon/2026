import test from "node:test";
import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import {
  parseMarkdownWithFrontmatter,
  renderMarkdownWithAttachments,
} from "../app/utils/markdown.ts";
import { formatNewsDate } from "../app/utils/date.ts";
import { fetchCrewRoster } from "../app/utils/crew.ts";
import {
  getShareBaseUrl,
  toShareImageUrl,
  toShareUrl,
} from "../app/utils/site.ts";

test("the crew fallback snapshot preserves all approved credits and portraits", async () => {
  const roster = JSON.parse(
    await readFile(
      new URL("../app/content/crew.json", import.meta.url),
      "utf8",
    ),
  );
  assert.deepEqual(
    roster.map(({ groupName, members }) => [
      groupName,
      members.map(({ name }) => name),
    ]),
    [
      [
        { zh: "主辦團隊", en: "Organizing Team" },
        ["jerro1105", "Needle Stitch", "Bradly"],
      ],
      [
        { zh: "資訊與網頁開發", en: "IT & Web Development" },
        ["Bradly", "欣韻"],
      ],
      [{ zh: "美術設計", en: "Art & Design" }, ["Acedia Lopez"]],
      [
        { zh: "現場志工", en: "Volunteers" },
        [
          "lixound",
          "jerro1105",
          "Needle Stitch",
          "WAIFUサンプラー",
          "Bradly",
          "欣韻",
          "曉虯",
          "鄧暐亭",
          "老菜",
          "小璇",
          "VAC",
        ],
      ],
    ],
  );

  for (const group of roster) {
    assert.deepEqual(Object.keys(group).sort(), ["groupName", "members"]);
    for (const member of group.members) {
      assert.deepEqual(Object.keys(member).sort(), ["avatar", "name"]);
      assert.match(
        member.avatar,
        /^https:\/\/crew\.twbronycon\.org\/avatars\/[a-f0-9]{64}\.webp$/,
      );
    }
  }
  await access(new URL("../public/img/default-avatar.avif", import.meta.url));
});

test("the archived crew export records a traceable, pinned source", async () => {
  const { commit, ...source } = JSON.parse(
    await readFile(
      new URL("../app/content/crew.source.json", import.meta.url),
      "utf8",
    ),
  );
  assert.deepEqual(source, {
    year: 2026,
    schemaVersion: 1,
    repository: "TW-BronyCon/mane-roster",
    path: "exports/2026.json",
  });
  assert.match(commit, /^[a-f0-9]{40}$/);
});

const portrait = `https://crew.twbronycon.org/avatars/${"a".repeat(64)}.webp`;
const liveGroup = { zh: "現場志工", en: "Volunteers" };
const rosterJson = (...members) =>
  JSON.stringify([{ groupName: liveGroup, members }]);
const rosterResponse = (body, options) =>
  new Response(body, {
    headers: { "Content-Type": "application/json; charset=utf-8" },
    ...options,
  });

test("the live roster can update a credit and omit a portrait independently of the snapshot", async (t) => {
  let publishedName = "VAC";
  t.mock.method(globalThis, "fetch", async () =>
    rosterResponse(
      rosterJson(
        { name: publishedName, avatar: portrait },
        { name: "No portrait" },
      ),
    ),
  );
  const { signal } = new AbortController();
  assert.equal((await fetchCrewRoster(signal))[0].members[0].name, "VAC");
  publishedName = "VAC (updated)";
  assert.deepEqual(await fetchCrewRoster(signal), [
    {
      groupName: liveGroup,
      members: [
        { name: publishedName, avatar: portrait },
        { name: "No portrait" },
      ],
    },
  ]);
});

test("a bad member or invalid JSON rejects the complete live roster", async (t) => {
  const { signal } = new AbortController();
  let body;
  t.mock.method(globalThis, "fetch", async () => rosterResponse(body));
  const valid = { name: "Do not apply this partial update", avatar: portrait };
  for (body of [
    "not JSON",
    "[]",
    rosterJson(),
    rosterJson(valid, { name: "Blank", avatar: "" }),
    rosterJson(valid, { name: "Script", avatar: "javascript:alert(1)" }),
    rosterJson(valid, {
      name: "Foreign",
      avatar: portrait.replace(".org", ".org.example.com"),
    }),
    rosterJson(valid, {
      name: "Credentials",
      avatar: portrait.replace("https://", "https://user@"),
    }),
    rosterJson(valid, { name: "Noncanonical", avatar: `${portrait}?v=1` }),
    rosterJson(valid, { name: "Extra fields", roleId: "not public" }),
    rosterJson(
      valid,
      JSON.parse('{"name":"Unexpected","__proto__":{"avatar":"bad"}}'),
    ),
    rosterJson(valid, { name: "x".repeat(121) }),
    rosterJson(
      valid,
      ...Array.from({ length: 512 }, () => ({ name: "Overflow" })),
    ),
    JSON.stringify(
      Array.from({ length: 33 }, () => ({
        groupName: liveGroup,
        members: [valid],
      })),
    ),
    `${rosterJson(valid)}${" ".repeat(64 * 1024)}`,
  ]) {
    assert.equal(await fetchCrewRoster(signal), undefined);
  }
});

test("unavailable, mislabeled and aborted responses do not replace the snapshot", async (t) => {
  const { signal } = new AbortController();
  const controller = new AbortController();
  const body = rosterJson({ name: "Not applied" });
  const fetchMock = t.mock.method(globalThis, "fetch", async () => {
    throw new TypeError("Network error");
  });
  assert.equal(await fetchCrewRoster(signal), undefined);
  fetchMock.mock.mockImplementation(async () =>
    rosterResponse(body, { status: 503 }),
  );
  assert.equal(await fetchCrewRoster(signal), undefined);
  fetchMock.mock.mockImplementation(async () =>
    rosterResponse(body, { headers: { "Content-Type": "text/javascript" } }),
  );
  assert.equal(await fetchCrewRoster(signal), undefined);
  fetchMock.mock.mockImplementation(async () => {
    controller.abort();
    return rosterResponse(body);
  });
  assert.equal(await fetchCrewRoster(controller.signal), undefined);
});

test("frontmatter preserves body, first-colon values and quote policies", () => {
  const body = "\r\nBody: exact\r\n";
  const raw =
    "---\r\ntitle: \"A: B\"\r\nkey: first\r\nkey: last\r\nsingle: 'quoted'\r\n---\r\n" +
    body;
  assert.deepEqual(parseMarkdownWithFrontmatter(raw, "strip-matching"), {
    meta: { title: "A: B", key: "last", single: "quoted" },
    content: body,
  });
  assert.deepEqual(parseMarkdownWithFrontmatter(raw, "preserve"), {
    meta: { title: '"A: B"', key: "last", single: "'quoted'" },
    content: body,
  });
  for (const input of [
    "Body without frontmatter",
    "---\ntitle: unclosed\nBody",
    "\n---\ntitle: not anchored\n---\nBody",
  ]) {
    for (const mode of ["strip-matching", "preserve"]) {
      assert.deepEqual(parseMarkdownWithFrontmatter(input, mode), {
        meta: {},
        content: input,
      });
    }
  }
});

test("attachments rewrite only asset paths and preserve ordered duplicate images", () => {
  const { html, images } = renderMarkdownWithAttachments(
    [
      "Body prose remains.",
      "![Public image](../../../public/img/poster.png)",
      "![Event image](/events/rainboom/poster.png?x=1)",
      '<img src="https://example.com/external.png">',
      "![Public image](../../../public/img/poster.png)",
      "[Event entry](/events/entry)",
    ].join("\n\n"),
  );
  assert.deepEqual(images, [
    { src: "/img/poster.png", alt: "Public image" },
    { src: "/img/events/rainboom/poster.png?x=1", alt: "Event image" },
    { src: "https://example.com/external.png", alt: "" },
    { src: "/img/poster.png", alt: "Public image" },
  ]);
  assert.match(html, /Body prose remains\./);
  assert.match(html, /href="\/events\/entry"/);
  assert.doesNotMatch(html, /<img\b/i);
  assert.deepEqual(renderMarkdownWithAttachments(""), { html: "", images: [] });
});

test("real news fixture keeps poster order and event navigation URL", async () => {
  const raw = await readFile(
    new URL("../app/content/news/post_009.en.md", import.meta.url),
    "utf8",
  );
  const { meta, content } = parseMarkdownWithFrontmatter(raw, "strip-matching");
  assert.equal(meta.title, "Sonic Rainboom Late-Night Event!");
  const { html, images } = renderMarkdownWithAttachments(content);
  assert.deepEqual(images, [
    {
      src: "/img/events/rainboom/TWBC_Poster_DJ3.png",
      alt: "Sonic Rainboom Poster",
    },
    {
      src: "/img/events/rainboom/TWBC_Poster_Sing_Alone_List.png",
      alt: "Sonic Rainboom Poster",
    },
  ]);
  assert.match(
    html,
    /href="https:\/\/twbronycon\.org\/events\/sonic-rainboom"/,
  );
  assert.doesNotMatch(html, /<img\b/i);
});

test("news date uses Taipei date and preserves empty or invalid input", () => {
  assert.equal(formatNewsDate("2026-07-23T16:30:00Z", "en"), "07/24/2026");
  assert.equal(formatNewsDate("", "en"), "");
  assert.equal(formatNewsDate("not-a-date", "en"), "not-a-date");
});

test("share links fall back to the production archive even for root builds", () => {
  for (const baseURL of ["/", "/2026/"]) {
    const shareBase = getShareBaseUrl("", baseURL);
    assert.equal(toShareUrl(shareBase, "/"), "https://twbronycon.org/2026/");
    assert.equal(
      toShareUrl(shareBase, "/en/news/post_009/"),
      "https://twbronycon.org/2026/en/news/post_009/",
    );
    for (const src of [undefined, null, ""]) {
      assert.equal(
        toShareImageUrl(shareBase, src),
        "https://twbronycon.org/2026/img/og-2026.png",
      );
    }
  }
});

test("an explicit share origin uses the app base for pages and local images", () => {
  const shareOrigin = "https://preview.example.com/";
  for (const [baseURL, expectedBase] of [
    ["/", "https://preview.example.com/"],
    ["/2026", "https://preview.example.com/2026/"],
    ["/2026/", "https://preview.example.com/2026/"],
  ]) {
    const shareBase = getShareBaseUrl(shareOrigin, baseURL);
    assert.equal(toShareImageUrl(shareBase), `${expectedBase}img/og-2026.png`);
    assert.equal(
      toShareUrl(shareBase, "/en/mascot/"),
      `${expectedBase}en/mascot/`,
    );
    for (const src of ["img/poster.png", "/img/poster.png"]) {
      assert.equal(
        toShareImageUrl(shareBase, src),
        `${expectedBase}img/poster.png`,
      );
    }
  }
});

test("external and data images are not rebased", () => {
  const shareBase = getShareBaseUrl("https://preview.example.com", "/2026/");
  for (const src of [
    "https://example.com/a.png",
    "http://example.com/a.png",
    "data:image/png;base64,abc",
  ]) {
    assert.equal(toShareImageUrl(shareBase, src), src);
  }
  assert.equal(
    toShareImageUrl(shareBase, "//example.com/a.png"),
    "https://example.com/a.png",
  );
});
