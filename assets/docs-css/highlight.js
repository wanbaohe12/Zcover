(function () {
  const LANGUAGE_ALIASES = {
    py: "python",
    python: "python",
    js: "javascript",
    jsx: "javascript",
    ts: "javascript",
    tsx: "javascript",
    javascript: "javascript",
    html: "markup",
    xml: "markup",
    css: "css",
    bash: "shell",
    sh: "shell",
    shell: "shell",
    powershell: "shell",
    ps1: "shell",
  };

  // 单词分组：keyword 渲染成「声明」色（蓝），control 渲染成「控制流」色（紫），
  // command 渲染成「函数/命令」色（黄）。这样 if 和 const 不再同色，观感更像主流编辑器。
  const WORD_GROUPS = {
    python: {
      keyword: "def class import from as global nonlocal lambda async await del and or not in is True False None".split(" "),
      control: "if elif else for while return break continue pass raise try except finally with yield assert".split(" "),
    },
    javascript: {
      keyword: "const let var function class import from export extends async await in of instanceof typeof delete null undefined void".split(" "),
      control: "if else for while do switch case default break continue return throw try catch finally new yield".split(" "),
    },
    shell: {
      control: "if then else elif fi for do done while until case esac function select".split(" "),
      command: "cat cd chmod chown cp curl docker echo env export git grep kubectl ls mkdir mv node npm pip python rm scp sed set ssh source tar touch unzip which".split(" "),
    },
    css: {
      keyword: "display grid flex block inline none relative absolute fixed sticky var calc minmax repeat auto inherit initial unset content @media @supports @container".split(" "),
    },
  };

  // 每种语言启用的注释规则：
  //   blockcomment  /* ... */
  //   linecomment   # ...          （CSS 的 #fff 是颜色，不能开）
  //   slashcomment  // ...         （只对 JS 开，避免误伤 https:// 和 Python 地板除 a // b）
  const COMMENT_RULES = {
    python: ["blockcomment", "linecomment"],
    javascript: ["blockcomment", "linecomment", "slashcomment"],
    shell: ["linecomment"],
    css: ["blockcomment"],
  };

  const TOKEN_CLASSES = {
    blockcomment: "zc-token-comment",
    linecomment: "zc-token-comment",
    slashcomment: "zc-token-comment",
    string: "zc-token-string",
    keyword: "zc-token-keyword",
    control: "zc-token-control",
    command: "zc-token-function",
    number: "zc-token-number",
    function: "zc-token-function",
    operator: "zc-token-operator",
  };

  // escapeHtml 之后 & < > 变成了 &amp; &lt; &gt;，里面的 & 不能再被运算符规则二次处理，
  // 所以把“实体”当作最高优先级的原子原样放行。
  const ENTITY_PATTERN = /(?<entity>&(?:[a-zA-Z][a-zA-Z0-9]*|#\d+);)/.source;
  const BLOCK_COMMENT = /(?<blockcomment>\/\*[\s\S]*?\*\/)/.source;
  const LINE_COMMENT = /(?<linecomment>#[^\n]*)/.source;
  const SLASH_COMMENT = /(?<slashcomment>(?<![:/])\/\/[^\n]*)/.source;
  const STRING_PATTERN = /(?<string>(?<quote>["'`])(?:\\.|(?!\k<quote>)[\s\S])*\k<quote>)/.source;
  const NUMBER_PATTERN = /(?<number>\b\d+(?:\.\d+)?\b)/.source;
  const FUNCTION_PATTERN = /(?<function>\b[a-zA-Z_$][\w$]*(?=\s*\())/.source;
  const OPERATOR_PATTERN = /(?<operator>[=+\-*/%<>!|&:]+)/.source;

  const highlighterCache = new Map();

  // 把一组单词拼成正则：普通单词用 \b 包裹，@media 这类以 @ 开头的特殊处理
  // （@ 不是单词字符，\b@media 永远不会成立）。
  function wordPattern(words) {
    const plain = words.filter((word) => !word.startsWith("@"));
    const atRules = words.filter((word) => word.startsWith("@")).map((word) => word.slice(1));
    const parts = [];
    if (plain.length) parts.push(`\\b(?:${plain.join("|")})\\b`);
    if (atRules.length) parts.push(`@(?:${atRules.join("|")})`);
    return parts.join("|");
  }

  // 语言未知（generic）时的注释规则没法照搬某一种语言，只能从内容里“看”：
  //   有 /* */ 或 //  → 按 C 系处理（块注释 + // 行注释），不启用行首 #，
  //                     避免把 C 的 #include 整行误认成注释；
  //   都没有且出现行首 # → 按 Python/Shell 处理（# 行注释），不启用 //，
  //                     避免 CSS 的 #fff 被当注释。
  // 字符串、数字、函数调用对所有语言都安全，generic 里始终上色。
  function sniffCommentRules(text) {
    const hasBlock = /\/\*[\s\S]*?\*\//.test(text);
    const hasSlashLine = /(^|[^:/])\/\/[^\n]/m.test(text);
    const rules = [];
    if (hasBlock) rules.push("blockcomment");
    if (hasSlashLine) rules.push("slashcomment");
    if (!hasBlock && !hasSlashLine && /^\s*#/m.test(text)) rules.push("linecomment");
    return rules;
  }

  function buildHighlighter(language, text) {
    if (language !== "generic" && highlighterCache.has(language)) return highlighterCache.get(language);

    const comments = language === "generic"
      ? sniffCommentRules(text || "")
      : COMMENT_RULES[language] || ["blockcomment", "linecomment", "slashcomment"];

    const parts = [ENTITY_PATTERN];
    if (comments.includes("blockcomment")) parts.push(BLOCK_COMMENT);
    if (comments.includes("linecomment")) parts.push(LINE_COMMENT);
    if (comments.includes("slashcomment")) parts.push(SLASH_COMMENT);
    parts.push(STRING_PATTERN);

    const groups = WORD_GROUPS[language];
    if (groups) {
      if (groups.control && groups.control.length) parts.push(`(?<control>${wordPattern(groups.control)})`);
      if (groups.keyword && groups.keyword.length) parts.push(`(?<keyword>${wordPattern(groups.keyword)})`);
      if (groups.command && groups.command.length) parts.push(`(?<command>${wordPattern(groups.command)})`);
    }

    parts.push(NUMBER_PATTERN, FUNCTION_PATTERN, OPERATOR_PATTERN);

    const highlighter = new RegExp(parts.join("|"), "g");
    if (language !== "generic") highlighterCache.set(language, highlighter);
    return highlighter;
  }

  function escapeHtml(value) {
    return value
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  function detectLanguage(code) {
    const className = code.className || "";
    const match = className.match(/(?:language|lang)-([a-z0-9_-]+)/i);
    if (match) {
      // 认识的类名走对应语言；没收录的语言（如 language-rust）也不放生，
      // 交给下面的通用规则按内容上色。
      return LANGUAGE_ALIASES[match[1].toLowerCase()] || "generic";
    }

    // 没有语言类名就靠内容猜。信号按「特征强弱」排序：=> 这类基本只属于 JS，
    // .x { 这类是 CSS，再往后才是 Python / Shell。
    // 全部猜不中也绝不返回纯文本，而是走 generic 通用配色兜底。
    const text = code.textContent;
    if (/^\s*</m.test(text)) return "markup";
    if (/\b(const|let|function|async|await|document|typeof|undefined)\b|=>/.test(text)) return "javascript";
    if (/[.#][\w-]+\s*\{/.test(text)) return "css";
    if (/\b(def|import|from|elif|self|lambda|print)\b/.test(text)) return "python";
    if (/^\s*(git|npm|python|curl|cd|pip|docker|kubectl|echo|cat|grep|ls|sudo)\b/m.test(text)) return "shell";
    return "generic";
  }

  // 单次扫描完成 token 化：alternation 越靠前优先级越高，
  // 注释 > 字符串 > 关键字 > 数字 > 函数调用 > 运算符。
  // 一次替换直接输出最终 HTML，不存在二次处理自身输出的问题。
  function highlightGeneric(text, language) {
    const pattern = buildHighlighter(language, text);
    return escapeHtml(text).replace(pattern, (match, ...rest) => {
      const groups = rest[rest.length - 1] || {};
      if (groups.entity !== undefined) return match; // 实体已转义，原样放行
      for (const name in TOKEN_CLASSES) {
        if (groups[name] !== undefined) {
          return `<span class="${TOKEN_CLASSES[name]}">${groups[name]}</span>`;
        }
      }
      return match;
    });
  }

  function highlightMarkup(text) {
    let html = escapeHtml(text);
    const pattern = /(&lt;\/?)([\w:-]+)|(\s)([\w:-]+)=|(&lt;|&gt;|\/&gt;)/g;
    html = html.replace(pattern, (match, openTag, tagName, space, attrName, punctuation) => {
      if (openTag !== undefined) return `${openTag}<span class="zc-token-tag">${tagName}</span>`;
      if (space !== undefined) return `${space}<span class="zc-token-attr">${attrName}</span>=`;
      return `<span class="zc-token-punctuation">${punctuation}</span>`;
    });
    return html;
  }

  function highlightCodeElement(code) {
    if (code.dataset.zcHighlighted === "true" || code.children.length > 0) return;

    const language = detectLanguage(code);
    if (language === "plain") return;

    code.innerHTML = language === "markup"
      ? highlightMarkup(code.textContent)
      : highlightGeneric(code.textContent, language);
    code.dataset.zcHighlighted = "true";
  }

  function highlightZcoverCodeBlocks(root = document) {
    root.querySelectorAll(".zc-doc pre code").forEach(highlightCodeElement);
  }

  window.highlightZcoverCodeBlocks = highlightZcoverCodeBlocks;

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => highlightZcoverCodeBlocks());
  } else {
    highlightZcoverCodeBlocks();
  }
})();
