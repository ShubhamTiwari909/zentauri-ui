export const zuiRichTextFieldAppearances = {
  default:
    "bg-[var(--zui-rich-text-field-bg,#ffffff)] dark:bg-[var(--zui-rich-text-field-bg-dark,#0f172a)]",
  subtle:
    "bg-[var(--zui-rich-text-field-subtle-bg,#f8fafc)] dark:bg-[var(--zui-rich-text-field-subtle-bg-dark,#1e293b)]",
} as const;

export const zuiRichTextFieldBase =
  "min-w-0 rounded-xl border border-[color:var(--zui-rich-text-field-border,#cbd5e1)] dark:border-[color:var(--zui-rich-text-field-border-dark,#475569)] text-[color:var(--zui-rich-text-field-fg,#0f172a)] dark:text-[color:var(--zui-rich-text-field-fg-dark,#f1f5f9)] focus-within:border-[color:var(--zui-rich-text-field-focus,#4f46e5)] dark:focus-within:border-[color:var(--zui-rich-text-field-focus-dark,#a5b4fc)] data-[invalid=true]:border-[color:var(--zui-rich-text-field-invalid,#b91c1c)] dark:data-[invalid=true]:border-[color:var(--zui-rich-text-field-invalid-dark,#fca5a5)] data-[disabled=true]:opacity-60";

export const zuiRichTextFieldToolbar =
  "flex flex-wrap items-center gap-1 rounded-t-xl border-b border-[color:var(--zui-rich-text-field-border,#cbd5e1)] dark:border-[color:var(--zui-rich-text-field-border-dark,#475569)] bg-[var(--zui-rich-text-field-toolbar-bg,#f8fafc)] dark:bg-[var(--zui-rich-text-field-toolbar-bg-dark,#1e293b)] p-1.5";

export const zuiRichTextFieldAction =
  "inline-flex size-9 items-center justify-center rounded-md border border-transparent enabled:hover:bg-current/5 aria-pressed:border-current/20 aria-pressed:text-[color:var(--zui-rich-text-field-accent,#4338ca)] dark:aria-pressed:text-[color:var(--zui-rich-text-field-accent-dark,#c7d2fe)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-current disabled:opacity-40";

export const zuiRichTextFieldBody =
  "min-w-0 text-sm leading-7 break-words [&_p+p]:mt-3 [&_h1]:mt-4 [&_h1]:text-2xl [&_h2]:mt-4 [&_h2]:text-xl [&_h3]:mt-3 [&_h3]:text-lg [&_h1]:font-semibold [&_h2]:font-semibold [&_h3]:font-semibold [&_h4]:mt-3 [&_h4]:text-base [&_h4]:font-semibold [&_h5]:mt-2 [&_h5]:text-sm [&_h5]:font-semibold [&_h6]:mt-2 [&_h6]:text-xs [&_h6]:font-semibold [&_ul]:my-2 [&_ul]:list-disc [&_ul]:ps-6 [&_ol]:my-2 [&_ol]:list-decimal [&_ol]:ps-6 [&_blockquote]:my-3 [&_blockquote]:border-s-2 [&_blockquote]:border-current/25 [&_blockquote]:ps-4 [&_code]:rounded [&_code]:bg-current/5 [&_code]:px-1 [&_pre]:my-3 [&_pre]:overflow-x-auto [&_pre]:rounded-lg [&_pre]:border [&_pre]:border-current/20 [&_pre]:p-3 [&_pre_code]:bg-transparent [&_pre_code]:p-0 [&_.hljs-keyword]:text-violet-700 dark:[&_.hljs-keyword]:text-violet-300 [&_.hljs-string]:text-emerald-700 dark:[&_.hljs-string]:text-emerald-300 [&_.hljs-number]:text-amber-800 dark:[&_.hljs-number]:text-amber-300 [&_.hljs-comment]:text-slate-600 dark:[&_.hljs-comment]:text-slate-400 [&_.hljs-title]:text-blue-700 dark:[&_.hljs-title]:text-blue-300 [&_.hljs-attr]:text-blue-700 dark:[&_.hljs-attr]:text-blue-300 [&_.hljs-name]:text-violet-700 dark:[&_.hljs-name]:text-violet-300 [&_[class*=hljs-built]]:text-cyan-800 dark:[&_[class*=hljs-built]]:text-cyan-300 [&_[data-type=inline-math]]:inline-block [&_.katex-display]:overflow-x-auto [&_.ProseMirror-selectednode]:outline-2 [&_hr]:my-4 [&_hr]:border-current/20 [&_a]:underline [&_a]:underline-offset-2 [&_a]:text-[color:var(--zui-rich-text-field-accent,#4338ca)] dark:[&_a]:text-[color:var(--zui-rich-text-field-accent-dark,#c7d2fe)]";

export const zuiRichTextFieldEditor =
  "relative min-h-36 rounded-b-xl px-4 py-3 outline-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[color:var(--zui-rich-text-field-focus,#4f46e5)] dark:focus-visible:outline-[color:var(--zui-rich-text-field-focus-dark,#a5b4fc)] group-data-[empty=true]/editor:before:pointer-events-none group-data-[empty=true]/editor:before:absolute group-data-[empty=true]/editor:before:content-[attr(data-placeholder)] group-data-[empty=true]/editor:before:text-[color:var(--zui-rich-text-field-placeholder,#475569)] dark:group-data-[empty=true]/editor:before:text-[color:var(--zui-rich-text-field-placeholder-dark,#94a3b8)]";
