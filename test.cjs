const { allowed, search, video } = require("./routes");
const assert = require("node:assert/strict");
assert.equal(allowed("https://youtube.com.example.org/"), false);
assert.equal(allowed("http://youtube.com"), false);
assert.equal(
  video("https://www.youtube.com/watch?v=ABCDEFGHIJK", "Test - YouTube").title,
  "Test",
);
assert.equal(
  video("https://m.youtube.com/shorts/ABCDEFGHIJK").id,
  "ABCDEFGHIJK",
);
assert.equal(video("https://m.youtube.com/watch?v=x"), null);
assert.equal(
  search(" https://youtu.be/ABCDEFGHIJK "),
  "https://m.youtube.com/watch?v=ABCDEFGHIJK",
);
assert.equal(
  search("C++ & Zürich"),
  "https://m.youtube.com/results?search_query=C%2B%2B%20%26%20Z%C3%BCrich",
);
console.log("7 checks passed");
const { resume, record, clock, toggle } = require("./routes");
const clip = video("https://www.youtube.com/watch?v=ABCDEFGHIJK", "Sample");
assert.equal(
  search("https://youtu.be/ABCDEFGHIJK?t=72"),
  "https://m.youtube.com/watch?v=ABCDEFGHIJK&t=72",
);
assert.equal(video("https://m.youtube.com/shorts/ABCDEFGHIJKkkk"), null);
assert.equal(clock(3690), "1:01:30");
const a = record([], clip, 40, 90);
assert.equal(resume(a[0]), true);
assert.equal(resume(record(a, clip, 86, 90)[0]), false);
assert.equal(record(a, clip, 55, 90).length, 1);
assert.equal(record(a, clip, 1, Infinity), a);
assert.deepEqual(toggle(toggle([], clip), clip), []);
assert.equal(video("https://youtu.be:443@evil.com/ABCDEFGHIJK"), null);
assert.equal(
  resume({ ...a[0], url: "https://m.youtube.com/shorts/ABCDEFGHIJK" }),
  false,
);
console.log("10 additional checks passed");
