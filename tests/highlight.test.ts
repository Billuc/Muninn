import assert from "node:assert/strict";
import test from "node:test";

import { highlightCode, isLanguageSupported, LANGUAGES } from "../src/data/highlight";

test("highlightCode returns plain token for unknown language", () => {
  const tokens = highlightCode("hello world", "unknown-lang");
  assert.deepEqual(tokens, [{ type: "plain", value: "hello world" }]);
});

test("highlightCode returns plain token for plain language", () => {
  const tokens = highlightCode("hello world", "plain");
  assert.deepEqual(tokens, [{ type: "plain", value: "hello world" }]);
});

test("highlightCode returns plain token for empty code", () => {
  const tokens = highlightCode("", "javascript");
  assert.deepEqual(tokens, []);
});

test("highlightCode tokenizes JavaScript keywords", () => {
  const tokens = highlightCode("const x = 1;", "javascript");
  const keyword = tokens.find((t) => t.type === "keyword");
  assert.equal(keyword?.value, "const");
});

test("highlightCode tokenizes JavaScript strings", () => {
  const tokens = highlightCode('const s = "hello";', "javascript");
  const string = tokens.find((t) => t.type === "string");
  assert.equal(string?.value, '"hello"');
});

test("highlightCode tokenizes JavaScript comments", () => {
  const tokens = highlightCode("// this is a comment\nconst x = 1;", "javascript");
  const comment = tokens.find((t) => t.type === "comment");
  assert.equal(comment?.value, "// this is a comment");
});

test("highlightCode tokenizes JavaScript numbers", () => {
  const tokens = highlightCode("const x = 42;", "javascript");
  const number = tokens.find((t) => t.type === "number");
  assert.equal(number?.value, "42");
});

test("highlightCode tokenizes TypeScript-specific keywords", () => {
  const tokens = highlightCode("interface Foo { bar: string }", "typescript");
  const keyword = tokens.find((t) => t.value === "interface");
  assert.equal(keyword?.type, "keyword");
});

test("highlightCode tokenizes Python keywords", () => {
  const tokens = highlightCode("def foo():\n    return 42", "python");
  const defKeyword = tokens.find((t) => t.value === "def");
  const returnKeyword = tokens.find((t) => t.value === "return");
  assert.equal(defKeyword?.type, "keyword");
  assert.equal(returnKeyword?.type, "keyword");
});

test("highlightCode tokenizes Python comments", () => {
  const tokens = highlightCode("# comment\nx = 1", "python");
  const comment = tokens.find((t) => t.type === "comment");
  assert.equal(comment?.value, "# comment");
});

test("highlightCode tokenizes JSON keys and values", () => {
  const tokens = highlightCode('{"key": "value", "num": 42}', "json");
  const keyToken = tokens.find((t) => t.value === '"key"');
  const stringToken = tokens.find((t) => t.value === '"value"');
  const numberToken = tokens.find((t) => t.value === "42");
  assert.equal(keyToken?.type, "function");
  assert.equal(stringToken?.type, "string");
  assert.equal(numberToken?.type, "number");
});

test("highlightCode tokenizes JSON booleans and null", () => {
  const tokens = highlightCode('{"a": true, "b": false, "c": null}', "json");
  const trueToken = tokens.find((t) => t.value === "true");
  const falseToken = tokens.find((t) => t.value === "false");
  const nullToken = tokens.find((t) => t.value === "null");
  assert.equal(trueToken?.type, "keyword");
  assert.equal(falseToken?.type, "keyword");
  assert.equal(nullToken?.type, "keyword");
});

test("highlightCode tokenizes CSS comments", () => {
  const tokens = highlightCode("/* comment */ body { color: red; }", "css");
  const comment = tokens.find((t) => t.type === "comment");
  assert.equal(comment?.value, "/* comment */");
});

test("highlightCode tokenizes HTML tags", () => {
  const tokens = highlightCode("<div class=" + '"foo"' + ">hello</div>", "html");
  const tagToken = tokens.find((t) => t.value === "<div");
  assert.equal(tagToken?.type, "keyword");
});

test("highlightCode tokenizes SQL keywords case-insensitively", () => {
  const tokens = highlightCode("select * from users", "sql");
  const selectToken = tokens.find((t) => t.value.toLowerCase() === "select");
  assert.equal(selectToken?.type, "keyword");
});

test("highlightCode tokenizes bash variables", () => {
  const tokens = highlightCode("echo $HOME", "bash");
  const varToken = tokens.find((t) => t.value === "$HOME");
  assert.equal(varToken?.type, "function");
});

test("highlightCode preserves all source text across tokens", () => {
  const code = 'const x = "hello"; // comment\nfunction foo() { return 42; }';
  const tokens = highlightCode(code, "javascript");
  const reconstructed = tokens.map((t) => t.value).join("");
  assert.equal(reconstructed, code);
});

test("isLanguageSupported returns true for known languages", () => {
  assert.equal(isLanguageSupported("javascript"), true);
  assert.equal(isLanguageSupported("typescript"), true);
  assert.equal(isLanguageSupported("python"), true);
  assert.equal(isLanguageSupported("css"), true);
  assert.equal(isLanguageSupported("html"), true);
  assert.equal(isLanguageSupported("json"), true);
  assert.equal(isLanguageSupported("bash"), true);
  assert.equal(isLanguageSupported("sql"), true);
});

test("isLanguageSupported returns false for unknown languages", () => {
  assert.equal(isLanguageSupported("plain"), false);
  assert.equal(isLanguageSupported("unknown"), false);
  assert.equal(isLanguageSupported(""), false);
});

test("LANGUAGES includes plain text option", () => {
  const plain = LANGUAGES.find((l) => l.value === "plain");
  assert.ok(plain);
  assert.equal(plain.label, "Plain text");
});

test("LANGUAGES has value and label for each entry", () => {
  for (const lang of LANGUAGES) {
    assert.ok(lang.value.length > 0);
    assert.ok(lang.label.length > 0);
  }
});
