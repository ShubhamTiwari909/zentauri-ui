"use client";

import { useEditorState } from "@tiptap/react";
import type { ChainedCommands, Editor } from "@tiptap/core";
import { useId, useState } from "react";
import {
  LuBold,
  LuPalette,
  LuCaseSensitive,
  LuSigma,
  LuSquareRadical,
  LuCode,
  LuCodeXml,
  LuHeading1,
  LuHeading2,
  LuHeading3,
  LuHeading4,
  LuHeading5,
  LuHeading6,
  LuChevronDown,
  LuItalic,
  LuLink,
  LuList,
  LuListOrdered,
  LuQuote,
  LuRedo2,
  LuStrikethrough,
  LuUnderline,
  LuUndo2,
} from "react-icons/lu";
import {
  zuiRichTextFieldAction,
  zuiRichTextFieldToolbar,
} from "../../design-system/rich-text-field";
import { Button } from "../buttons";
import { headingLevels, isRichTextLink } from "./schema";
import type { RichTextFieldProps, RichTextTool } from "./types";

import { codeLanguages } from "./technical-content";

import { AppearanceControls } from "./appearance-controls";
import type { AppearanceTool } from "./text-appearance";

const tools = {
  fontSize: { label: "Font size", icon: LuCaseSensitive, mark: "fontSize" },
  textColor: { label: "Text color", icon: LuPalette, mark: "textColor" },
  bold: { label: "Bold", icon: LuBold, mark: "bold" },
  italic: { label: "Italic", icon: LuItalic, mark: "italic" },
  strike: { label: "Strikethrough", icon: LuStrikethrough, mark: "strike" },
  underline: { label: "Underline", icon: LuUnderline, mark: "underline" },
  inlineMath: {
    label: "Inline equation",
    icon: LuSquareRadical,
    node: "inlineMath",
  },
  blockMath: { label: "Block equation", icon: LuSigma, node: "blockMath" },
  inlineCode: { label: "Inline code", icon: LuCode, mark: "code" },
  link: { label: "Link", icon: LuLink, mark: "link" },
  heading1: { label: "Heading 1", icon: LuHeading1, level: 1 },
  heading2: { label: "Heading 2", icon: LuHeading2, level: 2 },
  heading3: { label: "Heading 3", icon: LuHeading3, level: 3 },
  heading4: { label: "Heading 4", icon: LuHeading4, level: 4 },
  heading5: { label: "Heading 5", icon: LuHeading5, level: 5 },
  heading6: { label: "Heading 6", icon: LuHeading6, level: 6 },
  bulletList: { label: "Bulleted list", icon: LuList, node: "bulletList" },
  orderedList: {
    label: "Numbered list",
    icon: LuListOrdered,
    node: "orderedList",
  },
  blockquote: { label: "Quote", icon: LuQuote, node: "blockquote" },
  codeBlock: { label: "Code block", icon: LuCodeXml, node: "codeBlock" },
  undo: { label: "Undo", icon: LuUndo2 },
  redo: { label: "Redo", icon: LuRedo2 },
} as const;

const commands: Record<
  Exclude<RichTextTool, AppearanceTool | "link" | "inlineMath" | "blockMath">,
  (chain: ChainedCommands) => ChainedCommands
> = {
  bold: (chain) => chain.toggleBold(),
  italic: (chain) => chain.toggleItalic(),
  strike: (chain) => chain.toggleStrike(),
  underline: (chain) => chain.toggleUnderline(),
  inlineCode: (chain) => chain.toggleCode(),
  heading1: (chain) => chain.toggleHeading({ level: 1 }),
  heading2: (chain) => chain.toggleHeading({ level: 2 }),
  heading3: (chain) => chain.toggleHeading({ level: 3 }),
  heading4: (chain) => chain.toggleHeading({ level: 4 }),
  heading5: (chain) => chain.toggleHeading({ level: 5 }),
  heading6: (chain) => chain.toggleHeading({ level: 6 }),
  bulletList: (chain) => chain.toggleBulletList(),
  orderedList: (chain) => chain.toggleOrderedList(),
  blockquote: (chain) => chain.toggleBlockquote(),
  codeBlock: (chain) => chain.toggleCodeBlock(),
  undo: (chain) => chain.undo(),
  redo: (chain) => chain.redo(),
};

const compact = [
  "bold",
  "italic",
  "link",
  "bulletList",
  "undo",
  "redo",
] as const;
const full = Object.keys(tools) as RichTextTool[];

function pressed(editor: Editor, tool: RichTextTool) {
  const item = tools[tool];
  if ("mark" in item) return editor.isActive(item.mark);
  if ("node" in item) return editor.isActive(item.node);
  if ("level" in item) return editor.isActive("heading", { level: item.level });
  return false;
}

export function RichTextToolbar({
  editor,
  disabled,
  toolbar,
  renderToolbar,
}: {
  editor: Editor;
  disabled: boolean;
  toolbar: NonNullable<RichTextFieldProps["toolbar"]>;
  renderToolbar: RichTextFieldProps["renderToolbar"];
}) {
  const urlId = useId();
  const [link, setLink] = useState<string | null>(null);
  const [equation, setEquation] = useState<{
    type: "inlineMath" | "blockMath";
    latex: string;
  } | null>(null);
  const [appearance, setAppearance] = useState<AppearanceTool | null>(null);
  const [linkError, setLinkError] = useState(false);
  const {
    activeTools,
    enabledTools,
    blockStyle,
    canParagraph,
    language,
    fontSize,
    textColor,
  } = useEditorState({
    editor,
    selector: ({ editor: instance }) => ({
      fontSize: instance.getAttributes("fontSize").value ?? null,
      textColor: instance.getAttributes("textColor").value ?? null,
      language: String(instance.getAttributes("codeBlock").language ?? ""),
      blockStyle: instance.isActive("heading")
        ? String(instance.getAttributes("heading").level)
        : instance.isActive("paragraph")
          ? "paragraph"
          : "",
      canParagraph: instance.can().setParagraph(),
      activeTools: full.filter((tool) => pressed(instance, tool)),
      enabledTools: full.filter((tool) => {
        if (tool === "link")
          return instance.can().setLink({ href: "https://example.com" });
        if (tool === "inlineMath" || tool === "blockMath")
          return !instance.isActive("codeBlock");
        if (tool === "fontSize" || tool === "textColor")
          return (
            instance.can().setMark(tool) &&
            !instance.isActive("code") &&
            !instance.isActive("codeBlock")
          );
        return commands[tool](instance.can().chain()).run();
      }),
    }),
  });

  const isActive = (tool: RichTextTool) => activeTools.includes(tool);
  const canRun = (tool: RichTextTool) =>
    !disabled && enabledTools.includes(tool);

  function run(tool: RichTextTool) {
    if (!canRun(tool)) return;
    if (tool === "fontSize" || tool === "textColor") {
      setAppearance(appearance === tool ? null : tool);
      setLink(null);
      setEquation(null);
      return;
    }
    setAppearance(null);
    if (tool === "inlineMath" || tool === "blockMath") {
      setLink(null);
      setEquation({
        type: tool,
        latex: editor.getAttributes(tool).latex ?? "",
      });
      return;
    }
    if (tool === "link") {
      setEquation(null);
      setLink(editor.getAttributes("link").href ?? "");
      setLinkError(false);
      return;
    }
    commands[tool](editor.chain().focus()).run();
  }

  function applyEquation() {
    if (!equation?.latex.trim()) return;
    const attrs = { latex: equation.latex.trim() };
    const chain = editor.chain().focus();
    if (editor.isActive(equation.type))
      chain.updateAttributes(equation.type, attrs).run();
    else chain.insertContent({ type: equation.type, attrs }).run();
    setEquation(null);
  }

  function closeLink() {
    setLink(null);
    setLinkError(false);
    editor.commands.focus();
  }

  function applyLink() {
    const href = link?.trim();
    if (!isRichTextLink(href)) {
      setLinkError(true);
      return;
    }
    const chain = editor.chain().focus();
    if (editor.state.selection.empty && !editor.isActive("link")) {
      chain
        .insertContent({
          type: "text",
          text: href,
          marks: [{ type: "link", attrs: { href } }],
        })
        .run();
    } else {
      chain.extendMarkRange("link").setLink({ href }).run();
    }
    closeLink();
  }

  const visibleTools: readonly RichTextTool[] | false =
    toolbar === "full" ? full : toolbar === "compact" ? compact : toolbar;
  return (
    <>
      {renderToolbar
        ? renderToolbar({ isActive, canRun, run })
        : visibleTools &&
          visibleTools.length > 0 && (
            <div
              role="group"
              aria-label="Text formatting"
              data-slot="rich-text-toolbar"
              className={zuiRichTextFieldToolbar}
            >
              {[...new Set(visibleTools)].map((tool) => {
                if (toolbar === "full" && "level" in tools[tool]) {
                  if (tool !== "heading1") return null;
                  return (
                    <span key="block-style" className="relative inline-flex">
                      <select
                        aria-label="Heading style"
                        value={blockStyle}
                        disabled={
                          disabled ||
                          (!canParagraph &&
                            !headingLevels.some((level) =>
                              canRun(`heading${level}`),
                            ))
                        }
                        className="h-9 appearance-none rounded-md border border-current/20 bg-transparent ps-3 pe-9 text-sm focus-visible:outline-2 disabled:opacity-40"
                        onChange={(event) => {
                          const level = headingLevels.find(
                            (level) => String(level) === event.target.value,
                          );
                          const chain = editor.chain().focus();
                          if (level) chain.setHeading({ level }).run();
                          else chain.setParagraph().run();
                        }}
                      >
                        {blockStyle === "" && (
                          <option value="" disabled>
                            Block style
                          </option>
                        )}
                        <option value="paragraph" disabled={!canParagraph}>
                          Paragraph
                        </option>
                        {headingLevels.map((level) => (
                          <option
                            key={level}
                            value={level}
                            disabled={!canRun(`heading${level}`)}
                          >
                            Heading {level}
                          </option>
                        ))}
                      </select>
                      <LuChevronDown
                        aria-hidden="true"
                        className="pointer-events-none absolute end-3 top-1/2 size-3.5 -translate-y-1/2"
                      />
                    </span>
                  );
                }
                const { icon: Icon, label } = tools[tool];
                return (
                  <button
                    key={tool}
                    type="button"
                    className={zuiRichTextFieldAction}
                    title={label}
                    aria-label={label}
                    aria-expanded={
                      tool === "fontSize" || tool === "textColor"
                        ? appearance === tool
                        : undefined
                    }
                    aria-pressed={
                      tool === "undo" || tool === "redo"
                        ? undefined
                        : isActive(tool)
                    }
                    disabled={!canRun(tool)}
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => run(tool)}
                  >
                    <Icon aria-hidden="true" className="size-4" />
                  </button>
                );
              })}
            </div>
          )}
      {isActive("codeBlock") &&
        (renderToolbar ||
          (visibleTools &&
            visibleTools.some((tool) => tool === "codeBlock"))) && (
          <label className={zuiRichTextFieldToolbar}>
            Code language
            <span className="relative inline-flex">
              <select
                aria-label="Code language"
                className="h-9 appearance-none rounded-md border border-current/20 bg-transparent ps-3 pe-9 text-sm focus-visible:outline-2"
                value={language}
                disabled={disabled}
                onChange={(event) =>
                  editor
                    .chain()
                    .focus()
                    .updateAttributes("codeBlock", {
                      language: event.target.value || null,
                    })
                    .run()
                }
              >
                <option value="">Auto-detect</option>
                {language && !Object.hasOwn(codeLanguages, language) && (
                  <option value={language}>{language}</option>
                )}
                {Object.entries(codeLanguages).map(([id, label]) => (
                  <option key={id} value={id}>
                    {label}
                  </option>
                ))}
              </select>
              <LuChevronDown
                aria-hidden="true"
                className="pointer-events-none absolute end-3 top-1/2 size-3.5 -translate-y-1/2"
              />
            </span>
          </label>
        )}
      {appearance &&
        canRun(appearance) &&
        (renderToolbar ||
          (visibleTools && visibleTools.includes(appearance))) && (
          <AppearanceControls
            tool={appearance}
            editor={editor}
            current={appearance === "fontSize" ? fontSize : textColor}
          />
        )}
      {equation && !disabled && (
        <div className={zuiRichTextFieldToolbar}>
          <label className="sr-only" htmlFor={urlId}>
            LaTeX equation
          </label>
          <input
            id={urlId}
            autoFocus
            aria-label="LaTeX equation"
            placeholder="Enter LaTeX"
            value={equation.latex}
            onChange={(event) =>
              setEquation({ ...equation, latex: event.target.value })
            }
            className="min-h-9 min-w-36 flex-1 rounded-md border border-current/25 bg-transparent px-2.5 font-mono text-sm"
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                applyEquation();
              }
              if (event.key === "Escape") {
                event.preventDefault();
                event.stopPropagation();
                setEquation(null);
                editor.commands.focus();
              }
            }}
          />
          <Button
            type="button"
            size="sm"
            disabled={!equation.latex.trim()}
            onClick={applyEquation}
          >
            Apply equation
          </Button>
          <Button
            type="button"
            size="sm"
            appearance="outline"
            onClick={() => {
              setEquation(null);
              editor.commands.focus();
            }}
          >
            Cancel
          </Button>
        </div>
      )}
      {link !== null && !disabled && (
        <div className={zuiRichTextFieldToolbar}>
          <label className="sr-only" htmlFor={urlId}>
            Link URL
          </label>
          <input
            id={urlId}
            autoFocus
            type="text"
            inputMode="url"
            autoComplete="off"
            spellCheck={false}
            aria-invalid={linkError || undefined}
            aria-describedby={linkError ? `${urlId}-error` : undefined}
            className="min-h-9 min-w-36 flex-1 rounded-md border border-current/25 bg-transparent px-2.5 text-sm focus-visible:outline-2"
            placeholder="https://example.com"
            value={link}
            onChange={(event) => {
              setLink(event.target.value);
              setLinkError(false);
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                applyLink();
              } else if (event.key === "Escape") {
                event.preventDefault();
                event.stopPropagation();
                closeLink();
              }
            }}
          />
          <Button type="button" size="sm" onClick={applyLink}>
            Apply link
          </Button>
          {isActive("link") && (
            <Button
              type="button"
              size="sm"
              appearance="outline"
              onClick={() => {
                editor
                  .chain()
                  .focus()
                  .extendMarkRange("link")
                  .unsetLink()
                  .run();
                closeLink();
              }}
            >
              Remove link
            </Button>
          )}
          <Button
            type="button"
            size="sm"
            appearance="outline"
            onClick={closeLink}
          >
            Cancel
          </Button>
          {linkError && (
            <p
              id={`${urlId}-error`}
              role="alert"
              className="basis-full px-1 text-xs"
            >
              Enter a valid web address, email link, phone link, or local path.
            </p>
          )}
        </div>
      )}
    </>
  );
}
