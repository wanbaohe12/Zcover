(function () {
  const THEME_KEY = "zcover-reader-theme";
  const THEMES = ["auto", "light", "dark"];

  function getDocRoot() {
    return document.querySelector(".zc-doc");
  }

  function slugify(text, index) {
    const slug = text
      .trim()
      .toLowerCase()
      .replace(/[^\w\u4e00-\u9fa5]+/g, "-")
      .replace(/^-+|-+$/g, "");
    return slug || `section-${index + 1}`;
  }

  const LANGUAGE_LABELS = {
    python: "Python",
    py: "Python",
    javascript: "JavaScript",
    js: "JavaScript",
    jsx: "JSX",
    typescript: "TypeScript",
    ts: "TypeScript",
    tsx: "TSX",
    html: "HTML",
    xml: "XML",
    markup: "HTML",
    css: "CSS",
    bash: "Bash",
    sh: "Shell",
    shell: "Shell",
    powershell: "PowerShell",
  };

  function getCodeLanguage(code) {
    const className = code.className || "";
    const match = className.match(/(?:language|lang)-([a-z0-9_-]+)/i);
    if (!match) return "";
    const raw = match[1].toLowerCase();
    return LANGUAGE_LABELS[raw] || raw.toUpperCase();
  }

  async function copyText(text) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        return;
      }
    } catch (error) {
      // 走下面的 textarea 兜底方案
    }

    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand("copy");
    textarea.remove();
    if (!ok) throw new Error("copy failed");
  }

  // 复制按钮图标：复制图标 + 成功勾（勾默认藏起，点击成功后由 CSS 描边画出）
  const COPY_ICON =
    '<svg class="zc-code-copy__copy" viewBox="0 0 48 48" width="18" height="18" fill="none" aria-hidden="true">' +
    '<path d="M17 7H16H10C8.89543 7 8 7.89543 8 9L8 42C8 43.1046 8.89543 44 10 44H38C39.1046 44 40 43.1046 40 42V9C40 7.89543 39.1046 7 38 7H33.0499H31" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>' +
    '<rect x="17" y="4" width="14" height="6" fill="none" stroke="currentColor" stroke-width="4" stroke-linejoin="round"/>' +
    "</svg>";
  const CHECK_ICON =
    '<svg class="zc-code-copy__check" viewBox="0 0 48 48" width="18" height="18" fill="none" aria-hidden="true">' +
    '<path d="M14 25l7 7 13-15" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" pathLength="100"/>' +
    "</svg>";

  function addCodeBlockTools(root) {
    root.querySelectorAll("pre").forEach((pre) => {
      if (pre.parentElement && pre.parentElement.classList.contains("zc-code-block")) return;

      const code = pre.querySelector("code");
      const wrapper = document.createElement("div");
      wrapper.className = "zc-code-block";
      pre.parentNode.insertBefore(wrapper, pre);
      wrapper.appendChild(pre);

      const language = code ? getCodeLanguage(code) : "";
      if (language) {
        const label = document.createElement("span");
        label.className = "zc-code-label";
        label.textContent = language;
        wrapper.insertBefore(label, pre);
      }

      const button = document.createElement("button");
      button.className = "zc-code-copy";
      button.type = "button";
      button.setAttribute("aria-label", "复制代码");
      button.innerHTML = COPY_ICON + CHECK_ICON;

      // 点击成功后图标平滑变勾；失败短暂变红提示，两者 1.4s 后复原
      let revertTimer = 0;
      const resetFeedback = () => {
        button.classList.remove("is-copied", "is-error");
        button.setAttribute("aria-label", "复制代码");
      };
      button.addEventListener("click", async () => {
        const text = code ? code.textContent : pre.textContent;
        clearTimeout(revertTimer);
        resetFeedback();
        try {
          await copyText(text);
          button.classList.add("is-copied");
          button.setAttribute("aria-label", "已复制");
        } catch (error) {
          button.classList.add("is-error");
          button.setAttribute("aria-label", "复制失败");
        }
        revertTimer = window.setTimeout(resetFeedback, 1400);
      });
      wrapper.insertBefore(button, pre);
    });
  }

  const CARET_SVG =
    '<svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true">' +
    '<path d="M6 3l5 5-5 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>' +
    "</svg>";

  function buildTableOfContents(root) {
    const content = root.querySelector(".zc-doc__content") || root;
    const toc = root.querySelector(".zc-doc__toc");
    if (!toc || toc.children.length > 0) return;

    const headings = Array.from(content.querySelectorAll("h2, h3, h4"));
    if (!headings.length) {
      toc.hidden = true; // 没有标题就不留目录位，桌面端也退回单栏
      return;
    }
    headings.forEach((heading, index) => {
      if (!heading.id) heading.id = slugify(heading.textContent, index);
    });

    // 组装成树：h2 是顶级，h3/h4 挂到最近的上一个小节下；没有 h2 时 h3 自动升为顶级。
    const LEVEL_OF = { H2: 0, H3: 1, H4: 2 };
    const lastByLevel = {};
    const roots = [];
    headings.forEach((heading) => {
      const node = { el: heading, children: [] };
      let parent = null;
      const level = LEVEL_OF[heading.tagName];
      for (let l = level - 1; l >= 0; l--) {
        if (lastByLevel[l]) { parent = lastByLevel[l]; break; }
      }
      if (parent) parent.children.push(node);
      else roots.push(node);
      lastByLevel[level] = node;
      for (let l = level + 1; l <= 2; l++) delete lastByLevel[l];
    });

    function caretButton() {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "zc-toc__caret";
      button.setAttribute("aria-label", "展开或收起子节");
      button.setAttribute("aria-expanded", "false");
      button.innerHTML = CARET_SVG;
      return button;
    }

    function renderNode(node, depth) {
      const hasChildren = node.children.length > 0;
      const group = document.createElement("div");
      group.className = "zc-toc__group";

      const row = document.createElement("div");
      row.className = "zc-toc__row";

      const link = document.createElement("a");
      link.className = depth === 0
        ? "zc-toc__link zc-toc__link--top"
        : "zc-toc__link zc-toc__link--sub";
      link.href = `#${node.el.id}`;
      link.textContent = node.el.textContent;
      row.appendChild(link);

      // 箭头排在文字右侧，只有带子节的条目才有；点整行文字右侧的区域都算按钮范围
      if (hasChildren) row.appendChild(caretButton());
      group.appendChild(row);

      if (hasChildren) {
        const childrenEl = document.createElement("div");
        childrenEl.className = "zc-toc__children";
        childrenEl.hidden = true;
        node.children.forEach((child) => childrenEl.appendChild(renderNode(child, depth + 1)));
        group.appendChild(childrenEl);
      }
      return group;
    }

    const label = document.createElement("div");
    label.className = "zc-doc__toc-label";
    label.textContent = "本页目录";
    toc.appendChild(label);

    roots.forEach((node) => toc.appendChild(renderNode(node, 0)));

    // 点击箭头：展开 / 收起该小节的子目录
    toc.addEventListener("click", (event) => {
      const caret = event.target.closest(".zc-toc__caret");
      if (!caret) return;
      const group = caret.closest(".zc-toc__group");
      const childrenEl = group && group.querySelector(":scope > .zc-toc__children");
      if (!childrenEl) return;
      const willOpen = childrenEl.hidden;
      childrenEl.hidden = !willOpen;
      caret.setAttribute("aria-expanded", String(willOpen));
      group.classList.toggle("zc-toc__group--open", willOpen);
    });

    // 通过 URL 深链接进入时，自动展开包含该小节的一整条路径
    const expandTo = (hash) => {
      if (!hash) return;
      const target = toc.querySelector(`.zc-toc__link[href="${hash}"]`);
      if (!target) return;
      let group = target.closest(".zc-toc__group");
      while (group) {
        const childrenEl = group.querySelector(":scope > .zc-toc__children");
        if (childrenEl && childrenEl.hidden) {
          childrenEl.hidden = false;
          group.classList.add("zc-toc__group--open");
          const caret = group.querySelector(":scope > .zc-toc__row .zc-toc__caret");
          if (caret) caret.setAttribute("aria-expanded", "true");
        }
        group = group.parentElement ? group.parentElement.closest(".zc-toc__group") : null;
      }
    };
    expandTo(location.hash);
    window.addEventListener("hashchange", () => expandTo(location.hash));
  }

  function ensureReadingProgress(root) {
    let progress = root.querySelector(".zc-reading-progress");
    if (progress) return progress.querySelector(".zc-reading-progress__bar");

    progress = document.createElement("div");
    progress.className = "zc-reading-progress";
    progress.innerHTML = '<div class="zc-reading-progress__bar"></div>';
    root.appendChild(progress);
    return progress.querySelector(".zc-reading-progress__bar");
  }

  function updateReadingProgress() {
    const root = getDocRoot();
    if (!root) return;

    const bar = ensureReadingProgress(root);
    const scrollTop = window.scrollY || document.documentElement.scrollTop;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const percent = max > 0 ? Math.min(100, Math.max(0, (scrollTop / max) * 100)) : 0;
    bar.style.width = `${percent}%`;
  }

  function applyTheme(root, theme) {
    if (theme === "auto") {
      root.removeAttribute("data-theme");
    } else {
      root.dataset.theme = theme;
    }
  }

  function setReaderTheme(theme) {
    const root = getDocRoot();
    if (!root || !THEMES.includes(theme)) return;
    window.localStorage.setItem(THEME_KEY, theme);
    applyTheme(root, theme);
  }

  function nextTheme(current) {
    const index = THEMES.indexOf(current);
    return THEMES[(index + 1) % THEMES.length];
  }

  function ensureToolbar(root) {
    if (root.querySelector(".zc-reader-toolbar")) return;

    const toolbar = document.createElement("div");
    toolbar.className = "zc-reader-toolbar";

    const themeButton = document.createElement("button");
    themeButton.type = "button";
    themeButton.title = "切换主题";
    themeButton.setAttribute("aria-label", "切换主题");

    function syncLabel() {
      const theme = window.localStorage.getItem(THEME_KEY) || "auto";
      themeButton.textContent = theme === "dark" ? "夜" : theme === "light" ? "日" : "自";
    }

    themeButton.addEventListener("click", () => {
      const theme = window.localStorage.getItem(THEME_KEY) || "auto";
      setReaderTheme(nextTheme(theme));
      syncLabel();
    });

    toolbar.appendChild(themeButton);
    root.appendChild(toolbar);
    syncLabel();
  }

  // 窄屏（抽屉模式）时用的左侧抽屉开关：默认收起，点“目录”按钮滑出。
  // 桌面端目录本来就在左边常驻，按钮和遮罩会被 CSS 隐藏，不产生副作用。
  function ensureTocDrawer(root) {
    if (root.querySelector(".zc-toc-open-btn")) return;
    const toc = root.querySelector(".zc-doc__toc");
    if (!toc || !toc.querySelector("a")) return;

    if (!toc.id) toc.id = "zc-toc-drawer"; // 供 aria-controls 引用
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "zc-toc-open-btn";
    btn.title = "打开目录";
    btn.setAttribute("aria-label", "打开目录");
    btn.setAttribute("aria-expanded", "false");
    btn.setAttribute("aria-controls", toc.id);
    btn.innerHTML =
      '<svg viewBox="0 0 16 16" width="18" height="18" aria-hidden="true">' +
      '<path d="M2 4h12M2 8h12M2 12h12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>' +
      "</svg>";

    const backdrop = document.createElement("div");
    backdrop.className = "zc-toc-backdrop";

    const setOpen = (open) => {
      root.dataset.tocOpen = open ? "true" : "false";
      btn.setAttribute("aria-expanded", open ? "true" : "false");
    };

    btn.addEventListener("click", () => setOpen(root.dataset.tocOpen !== "true"));
    backdrop.addEventListener("click", () => setOpen(false));
    toc.addEventListener("click", (event) => {
      if (event.target.closest(".zc-toc__link")) setOpen(false); // 点条目跳转后收起抽屉
    });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") setOpen(false);
    });

    root.appendChild(backdrop);
    root.appendChild(btn);
    root.dataset.tocOpen = "false";
  }

  function initZcoverReader() {
    const root = getDocRoot();
    if (!root) return;

    const savedTheme = window.localStorage.getItem(THEME_KEY) || "auto";
    applyTheme(root, savedTheme);
    buildTableOfContents(root);
    ensureTocDrawer(root);
    addCodeBlockTools(root);
    ensureToolbar(root);
    updateReadingProgress();
    window.addEventListener("scroll", updateReadingProgress, { passive: true });
    window.addEventListener("resize", updateReadingProgress);
  }

  window.initZcoverReader = initZcoverReader;
  window.setReaderTheme = setReaderTheme;
  window.buildTableOfContents = buildTableOfContents;
  window.addCodeBlockTools = addCodeBlockTools;
  window.updateReadingProgress = updateReadingProgress;

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initZcoverReader);
  } else {
    initZcoverReader();
  }
})();
