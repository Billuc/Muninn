export type TokenType =
  | "keyword"
  | "string"
  | "comment"
  | "number"
  | "function"
  | "operator"
  | "punctuation"
  | "plain";

export interface HighlightToken {
  type: TokenType;
  value: string;
}

export interface LanguageOption {
  value: string;
  label: string;
}

export const LANGUAGES: LanguageOption[] = [
  { value: "plain", label: "Plain text" },
  { value: "javascript", label: "JavaScript" },
  { value: "typescript", label: "TypeScript" },
  { value: "python", label: "Python" },
  { value: "css", label: "CSS" },
  { value: "html", label: "HTML" },
  { value: "json", label: "JSON" },
  { value: "bash", label: "Bash" },
  { value: "sql", label: "SQL" },
];

interface LanguageRule {
  pattern: RegExp;
  type: TokenType;
}

const JS_KEYWORDS = [
  "const",
  "let",
  "var",
  "function",
  "return",
  "if",
  "else",
  "for",
  "while",
  "do",
  "break",
  "continue",
  "new",
  "class",
  "extends",
  "import",
  "export",
  "from",
  "default",
  "async",
  "await",
  "try",
  "catch",
  "finally",
  "throw",
  "typeof",
  "instanceof",
  "null",
  "undefined",
  "true",
  "false",
  "this",
  "super",
  "static",
  "get",
  "set",
  "switch",
  "case",
  "yield",
  "delete",
  "void",
  "in",
  "of",
];

const TS_KEYWORDS = [
  ...JS_KEYWORDS,
  "interface",
  "type",
  "enum",
  "implements",
  "declare",
  "namespace",
  "module",
  "require",
  "public",
  "private",
  "protected",
  "readonly",
  "abstract",
  "as",
  "satisfies",
  "keyof",
  "infer",
  "is",
  "asserts",
  "override",
];

const PY_KEYWORDS = [
  "def",
  "class",
  "return",
  "if",
  "elif",
  "else",
  "for",
  "while",
  "break",
  "continue",
  "import",
  "from",
  "as",
  "try",
  "except",
  "finally",
  "raise",
  "with",
  "lambda",
  "pass",
  "yield",
  "assert",
  "del",
  "global",
  "nonlocal",
  "and",
  "or",
  "not",
  "in",
  "is",
  "None",
  "True",
  "False",
  "async",
  "await",
];

const SQL_KEYWORDS = [
  "SELECT",
  "FROM",
  "WHERE",
  "INSERT",
  "INTO",
  "VALUES",
  "UPDATE",
  "SET",
  "DELETE",
  "CREATE",
  "TABLE",
  "DROP",
  "ALTER",
  "ADD",
  "COLUMN",
  "JOIN",
  "INNER",
  "LEFT",
  "RIGHT",
  "OUTER",
  "ON",
  "AND",
  "OR",
  "NOT",
  "NULL",
  "ORDER",
  "BY",
  "GROUP",
  "HAVING",
  "LIMIT",
  "OFFSET",
  "AS",
  "DISTINCT",
  "UNION",
  "ALL",
  "PRIMARY",
  "KEY",
  "FOREIGN",
  "REFERENCES",
  "INDEX",
  "VIEW",
  "TRIGGER",
  "BEGIN",
  "COMMIT",
  "ROLLBACK",
  "TRANSACTION",
];

function keywordRule(keywords: string[], flags = ""): LanguageRule {
  return {
    pattern: new RegExp(`\\b(${keywords.join("|")})\\b`, flags),
    type: "keyword",
  };
}

const RULES: Record<string, LanguageRule[]> = {
  javascript: [
    { pattern: /\/\/.*/g, type: "comment" },
    { pattern: /\/\*[\s\S]*?\*\//g, type: "comment" },
    { pattern: /"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|`(?:[^`\\]|\\.)*`/g, type: "string" },
    keywordRule(JS_KEYWORDS, "g"),
    { pattern: /\b\d+(?:\.\d+)?\b/g, type: "number" },
    { pattern: /\b[A-Za-z_]\w*(?=\s*\()/g, type: "function" },
    { pattern: /[{}[\]();,.:?]/g, type: "punctuation" },
    { pattern: /[+\-*/%=<>!&|^~]+/g, type: "operator" },
  ],
  typescript: [
    { pattern: /\/\/.*/g, type: "comment" },
    { pattern: /\/\*[\s\S]*?\*\//g, type: "comment" },
    { pattern: /"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|`(?:[^`\\]|\\.)*`/g, type: "string" },
    keywordRule(TS_KEYWORDS, "g"),
    { pattern: /\b\d+(?:\.\d+)?\b/g, type: "number" },
    { pattern: /\b[A-Za-z_]\w*(?=\s*\()/g, type: "function" },
    { pattern: /\b[A-Z]\w*\b/g, type: "function" },
    { pattern: /[{}[\]();,.:?]/g, type: "punctuation" },
    { pattern: /[+\-*/%=<>!&|^~]+/g, type: "operator" },
  ],
  python: [
    { pattern: /#.*/g, type: "comment" },
    {
      pattern: /"""[\s\S]*?"""|'''[\s\S]*?'''|"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'/g,
      type: "string",
    },
    keywordRule(PY_KEYWORDS, "g"),
    { pattern: /\b\d+(?:\.\d+)?\b/g, type: "number" },
    { pattern: /\b[A-Za-z_]\w*(?=\s*\()/g, type: "function" },
    { pattern: /[{}[\]();,.:]/g, type: "punctuation" },
    { pattern: /[+\-*/%=<>!&|^~]+/g, type: "operator" },
  ],
  css: [
    { pattern: /\/\*[\s\S]*?\*\//g, type: "comment" },
    { pattern: /"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'/g, type: "string" },
    { pattern: /[@][\w-]+/g, type: "keyword" },
    { pattern: /#[0-9a-fA-F]{3,8}\b/g, type: "number" },
    { pattern: /\b\d+(?:\.\d+)?(?:px|em|rem|%|vh|vw|s|ms|deg|fr)?\b/g, type: "number" },
    { pattern: /[{}();:,]/g, type: "punctuation" },
    { pattern: /\b[a-zA-Z-]+(?=\s*:)/g, type: "function" },
  ],
  html: [
    { pattern: /<!--[\s\S]*?-->/g, type: "comment" },
    { pattern: /"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'/g, type: "string" },
    { pattern: /<\/?[a-zA-Z][\w-]*/g, type: "keyword" },
    { pattern: /[a-zA-Z-]+(?==)/g, type: "function" },
    { pattern: /[<>]/g, type: "punctuation" },
    { pattern: /&\w+;/g, type: "number" },
  ],
  json: [
    { pattern: /"(?:[^"\\\n]|\\.)*"(?=\s*:)/g, type: "function" },
    { pattern: /"(?:[^"\\\n]|\\.)*"/g, type: "string" },
    { pattern: /\b(true|false|null)\b/g, type: "keyword" },
    { pattern: /-?\b\d+(?:\.\d+)?(?:[eE][+-]?\d+)?\b/g, type: "number" },
    { pattern: /[{}[\],:]/g, type: "punctuation" },
  ],
  bash: [
    { pattern: /#.*/g, type: "comment" },
    { pattern: /"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'/g, type: "string" },
    {
      pattern:
        /\b(if|then|else|elif|fi|for|while|do|done|case|esac|function|return|exit|export|local|echo|cd|ls|grep|sed|awk|cat|curl|git|npm|node|sudo)\b/g,
      type: "keyword",
    },
    { pattern: /\$\{?\w+\}?/g, type: "function" },
    { pattern: /\b\d+\b/g, type: "number" },
    { pattern: /[|&;<>()]/g, type: "operator" },
  ],
  sql: [
    { pattern: /--.*/g, type: "comment" },
    { pattern: /\/\*[\s\S]*?\*\//g, type: "comment" },
    { pattern: /'(?:[^'\\\n]|\\.)*'/g, type: "string" },
    keywordRule(SQL_KEYWORDS, "gi"),
    { pattern: /\b\d+(?:\.\d+)?\b/g, type: "number" },
    { pattern: /[();,.*]/g, type: "punctuation" },
    { pattern: /[=<>!]+/g, type: "operator" },
  ],
};

function tokenize(code: string, rules: LanguageRule[]): HighlightToken[] {
  const tokens: HighlightToken[] = [];
  let remaining = code;

  while (remaining.length > 0) {
    let earliestIndex = Infinity;
    let earliestMatch: RegExpExecArray | null = null;
    let earliestRule: LanguageRule | null = null;

    for (const rule of rules) {
      rule.pattern.lastIndex = 0;
      const match = rule.pattern.exec(remaining);
      if (match && match.index < earliestIndex) {
        earliestIndex = match.index;
        earliestMatch = match;
        earliestRule = rule;
      }
    }

    if (!earliestMatch || !earliestRule) {
      tokens.push({ type: "plain", value: remaining });
      break;
    }

    if (earliestIndex > 0) {
      tokens.push({ type: "plain", value: remaining.slice(0, earliestIndex) });
    }

    tokens.push({ type: earliestRule.type, value: earliestMatch[0] });
    remaining = remaining.slice(earliestIndex + earliestMatch[0].length);
  }

  return tokens;
}

export function highlightCode(code: string, language: string): HighlightToken[] {
  const rules = RULES[language];
  if (!rules) return [{ type: "plain", value: code }];
  return tokenize(code, rules);
}

export function isLanguageSupported(language: string): boolean {
  return language in RULES;
}
