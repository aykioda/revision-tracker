const test = require("node:test");
const assert = require("node:assert/strict");
const Module = require("node:module");

const resolve = Module._resolveFilename;
Module._resolveFilename = function (req, ...rest) {
  return req === "obsidian" ? require.resolve("./obsidian-stub.js") : resolve.call(this, req, ...rest);
};
const MV = require("../practice.js");
const L = require("../main.js").lib;

const strip = (s) => String(s).replace(/<[^>]+>/g, "");
const SEEDS = 150;

test("every generator builds consistent questions", () => {
  const topics = new Set(MV.TOPICS.map((t) => t.id));
  for (const g of MV.GENS) {
    assert.ok(topics.has(g.topic), `${g.id} has unknown topic ${g.topic}`);
    for (const lvl of ["A", "A*"]) for (let sd = 1; sd <= SEEDS; sd++) {
      const q = MV.generate(g.id, lvl, sd);
      const where = `${g.id} ${lvl} seed ${sd}`;
      assert.equal(JSON.stringify(q), JSON.stringify(MV.generate(g.id, lvl, sd)), `${where} not repeatable`);
      assert.equal(q.marks, q.parts.reduce((s, p) => s + p.m, 0), `${where} marks`);
      assert.equal((q.sol.match(/<p>[\s\S]*?<\/p>/g) || []).length, q.parts.length, `${where} solutions`);
      const text = strip([q.stem, q.fig || "", q.sol, ...q.parts.flatMap((p) => [p.t, ...p.ms.map((m) => m.t)])].join(" "));
      assert.doesNotMatch(text, /NaN|undefined|Infinity/, where);
      for (const p of q.parts) assert.equal(p.ms.length, p.m, `${where} (${p.l}) mark lines`);
    }
  }
});

test("each answer is accepted as shown, rounded, and with its unit", () => {
  for (const g of MV.GENS) for (const lvl of ["A", "A*"]) for (let sd = 1; sd <= SEEDS; sd++) {
    for (const p of MV.generate(g.id, lvl, sd).parts) {
      if (p.ans.k === "self") continue;
      const where = `${g.id} ${lvl} seed ${sd} (${p.l})`;
      assert.equal(MV.grade(p, strip(MV.fmt(p))).ok, true, `${where}: ${strip(MV.fmt(p))}`);
      if (p.ans.k !== "num") continue;
      const v = MV.n3(p.ans.v, 3);
      assert.equal(MV.grade(p, v).ok, true, `${where}: ${v}`);
      assert.equal(MV.grade(p, `${v} ${strip(p.u)}`).ok, true, `${where}: ${v} ${strip(p.u)}`);
    }
  }
});

test("grade reads common unit spellings and rejects wrong answers", () => {
  const p = (v, u, k = "num") => ({ ans: k === "num" ? { k, v } : { k, v }, u });
  assert.equal(MV.grade(p(15.1, "°C"), "15.1°c").ok, true);
  assert.equal(MV.grade(p(219.7, "cm<sup>2</sup>"), "219.7 cm²").ok, true);
  assert.equal(MV.grade(p(219.7, "cm<sup>2</sup>"), "219.7 cm^2").ok, true);
  assert.equal(MV.grade(p(10, "h"), "10 hours").ok, true);
  assert.equal(MV.grade(p([2, 6], "N", "vec"), "2i + 6j N").ok, true);
  assert.equal(MV.grade(p([2, 6], "m", "vec"), "(2, 6) m").ok, true);
  assert.equal(MV.grade(p(10, "h"), "11 h").ok, false);
  assert.equal(MV.grade(p([2, 6], "N", "vec"), "2i + 5j N").ok, false);
  assert.equal(MV.grade(p(10, "h"), "").ok, null);
});

test("decodePractice reads JSON, base64url and links", () => {
  const session = { v: 1, items: [{ k: "a:1", t: "suvat", g: 3, o: 5, e: [{ ty: "misread", nt: " sign " }, { ty: "bogus" }] }, { k: "bad", t: "x", g: 6, o: 5 }] };
  const json = JSON.stringify(session);
  const b64 = Buffer.from(json).toString("base64url");
  for (const input of [json, b64, `obsidian://revision-tracker?data=${encodeURIComponent(b64)}`]) {
    const items = L.decodePractice(input);
    assert.equal(items.length, 1);
    assert.deepEqual(items[0].e.map((e) => [e.ty, e.nt]), [["misread", "sign"], ["", ""]]);
  }
  assert.throws(() => L.decodePractice('{"v":2,"items":[]}'));
});

test("practiceNote honours saved choices, Do not track and guesses", () => {
  const notes = [{ basename: "SUVAT" }, { basename: "2.1 Vectors" }];
  assert.equal(L.practiceNote(notes, "suvat", {}), notes[0]);
  assert.equal(L.practiceNote(notes, "vec", { vec: "2.1 Vectors" }), notes[1]);
  assert.equal(L.practiceNote(notes, "suvat", { suvat: "" }), null);
  assert.equal(L.practiceNote(notes, "proof", {}), null);
});
