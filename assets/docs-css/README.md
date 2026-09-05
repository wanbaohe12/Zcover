# Zcover Docs CSS

这套样式用于给爬虫抽取后的文档/教程正文做统一排版。HTML 外层建议使用 `class="zc-doc"`，正文区域使用 `zc-doc__layout`、`zc-doc__content`，如果有目录则放进 `zc-doc__toc`。

## 文件作用

- `reader.css`：总入口文件。生成 HTML 时只需要引入这个文件，它会加载其他模块。
- `base.css`：全局变量、浅色/黑夜主题、页面背景、正文容器、电脑版双栏布局（目录在左）和目录样式。
- `typography.css`：标题、段落、列表、链接、分隔线、高亮文本等基础正文排版。
- `blocks.css`：代码块、行内代码、引用、表格、图片、折叠块、提示块等文档常见内容。
- `highlight.css`：代码语法高亮颜色，兼容浅色和黑夜主题。
- `highlight.js`：本地轻量代码高亮脚本，会给纯文本代码块添加 token 标记；同时 `highlight.css` 兼容常见 `.hljs-*` 类名。
- `reader.js`：阅读增强脚本，提供代码复制按钮、代码语言标签、自动目录、阅读进度条和主题切换按钮。
- `responsive.css`：响应式规则。电脑版保留正文（右）+ 目录（左）布局；≤ 980px 时目录收进左侧抽屉（默认收起，点左上角按钮打开），正文收成单列；并让代码块、表格横向滚动。
- `sample.html`：本地预览样例，可以直接在浏览器打开查看浅色、黑夜和手机效果。
- `tutorial.html`：详细使用教程，同时是一个全功能演示页（目录、代码高亮、复制、主题切换、进度条都开着）。

## 推荐 HTML 结构

```html
<link rel="stylesheet" href="./reader.css">
<script src="./highlight.js" defer></script>
<script src="./reader.js" defer></script>

<body class="zc-doc">
  <div class="zc-doc__layout">
    <main class="zc-doc__content">
      <!-- 爬取后的正文 HTML -->
    </main>
    <nav class="zc-doc__toc">
      <!-- 可选目录链接 -->
    </nav>
  </div>
</body>
```

## 代码高亮

CSS 只能负责颜色，不能自己识别关键字、字符串和注释。要让爬下来的纯文本代码块有语法高亮，请同时引入 `highlight.js`。

推荐给代码块加语言类名，识别会更准：

```html
<pre><code class="language-python">print("hello")</code></pre>
<pre><code class="language-javascript">const value = 1</code></pre>
<pre><code class="language-bash">python src/main.py --url ...</code></pre>
```

目前内置基础支持：Python、JavaScript/TypeScript、HTML/XML、CSS、Bash/Shell/PowerShell。

**不需要手动标注语言。** 爬下来的代码块往往不带 `language-*` 类，脚本会先按内容自动识别（`def`/`const`/尖括号/`.x {`/Shell 命令等信号）；识别不出、或写了没收录的语言类（如 `language-rust`）时，会自动走**通用配色兜底**——按内容判断注释风格，给注释、字符串、数字、函数调用统一上色，保证任何代码块都有颜色、观感一致。

如果以后你接入完整的 highlight.js，只要它输出 `.hljs-keyword`、`.hljs-string`、`.hljs-comment` 等类名，当前 `highlight.css` 也能直接上色。

## 简单 JS 功能

引入 `reader.js` 后会自动启用这些功能：

- 给每个代码块添加“复制”按钮。
- 根据 `language-python`、`language-javascript` 等类名显示语言标签。
- 当 `.zc-doc__toc` 为空时，根据正文里的 `h2`、`h3`（含 `h4`）自动生成**带层级的目录**：`h2` 是顶级条目（更大更醒目），有子节的条目在**文字右侧**有箭头，点箭头展开/收起下面的 `h3`/`h4`；带 `#锚点` 深链接进入时对应小节会自动展开。目录在电脑版常驻正文左侧；窄屏窗口会收进左侧抽屉，点左上角按钮打开。
- 在页面顶部显示阅读进度条。
- 在右下角显示主题切换按钮：`自` 表示跟随系统，`日` 表示浅色，`夜` 表示黑夜。

## 黑夜方案

默认支持系统自动黑夜模式：

```css
@media (prefers-color-scheme: dark) { ... }
```

如果你想手动控制主题：

```html
<body class="zc-doc" data-theme="dark">
```

或者强制浅色：

```html
<body class="zc-doc" data-theme="light">
```
