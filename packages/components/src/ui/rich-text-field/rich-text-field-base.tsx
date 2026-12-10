"use client";

import { NodeSelection } from "@tiptap/pm/state";
import { EditorContent, useEditor, useEditorState } from "@tiptap/react";
import { useEffect, useMemo } from "react";
import { cn } from "../../lib/utils";
import {
  zuiRichTextFieldBody,
  zuiRichTextFieldEditor,
} from "../../design-system/rich-text-field";
import { Field, type FieldControlAttributes } from "../field";
import { createRichTextValue } from "./document";
import {
  readRichTextDocument,
  richTextExtensions,
  richTextVersion,
} from "./schema";
import { RichTextToolbar } from "./toolbar";
import type { RichTextFieldProps } from "./types";
import { richTextFieldVariants } from "./variants";

function RichTextEditor({
  control,
  accessibleLabel,
  document,
  controlled,
  onValueChange,
  appearance,
  toolbar = "compact",
  renderToolbar,
  editorClassName,
  readOnly,
  placeholder,
  invalidDocument,
}: Pick<
  RichTextFieldProps,
  | "onValueChange"
  | "appearance"
  | "toolbar"
  | "renderToolbar"
  | "editorClassName"
  | "readOnly"
  | "placeholder"
> & {
  control: FieldControlAttributes;
  accessibleLabel: string;
  invalidDocument: boolean;
  controlled: boolean;
  document: ReturnType<typeof readRichTextDocument>;
}) {
  const disabled = control.disabled || invalidDocument;
  const locked = Boolean(disabled || readOnly);
  const editor = useEditor({
    extensions: richTextExtensions,
    immediatelyRender: false,
    editable: !locked,
    content: document?.toJSON() ?? createRichTextValue().document,
    editorProps: {
      handleClickOn(view, _pos, node, nodePos) {
        if (
          !view.editable ||
          (node.type.name !== "inlineMath" && node.type.name !== "blockMath")
        )
          return false;
        view.dispatch(
          view.state.tr.setSelection(
            NodeSelection.create(view.state.doc, nodePos),
          ),
        );
        return true;
      },
      attributes: {
        id: control.id,
        role: "textbox",
        "aria-multiline": "true",
        class: cn(
          zuiRichTextFieldBody,
          zuiRichTextFieldEditor,
          editorClassName,
        ),
        "aria-readonly": String(Boolean(readOnly)),
        "aria-disabled": String(Boolean(disabled)),
        tabindex: disabled ? "-1" : "0",
        ...(control["aria-labelledby"]
          ? { "aria-labelledby": control["aria-labelledby"] }
          : { "aria-label": accessibleLabel }),
        ...(control["aria-describedby"] && {
          "aria-describedby": control["aria-describedby"],
        }),
        ...(control["aria-invalid"] && { "aria-invalid": "true" }),
        ...(control.required && { "aria-required": "true" }),
        ...(placeholder && { "data-placeholder": placeholder }),
      },
    },
    onUpdate: ({ editor: instance }) => {
      onValueChange?.({
        version: richTextVersion,
        document: instance.getJSON() as NonNullable<
          RichTextFieldProps["value"]
        >["document"],
      });
    },
  });

  const empty =
    useEditorState({
      editor,
      selector: ({ editor: instance }) => instance?.isEmpty,
    }) ?? true;

  useEffect(() => {
    editor?.setEditable(!locked, false);
  }, [editor, locked]);

  useEffect(() => {
    if (!editor || !controlled || !document) return;
    // The editor and the data validator use separate schema instances.
    const incoming = editor.schema.nodeFromJSON(document.toJSON());
    if (editor.state.doc.eq(incoming)) return;
    editor
      .chain()
      .setContent(incoming, { emitUpdate: false })
      .setMeta("addToHistory", false)
      .run();
  }, [editor, controlled, document]);

  return (
    <div
      data-slot="rich-text-field"
      data-invalid={control["aria-invalid"] || undefined}
      data-disabled={disabled || undefined}
      className={richTextFieldVariants({ appearance })}
    >
      {editor && !readOnly && (toolbar !== false || renderToolbar) && (
        <RichTextToolbar
          editor={editor}
          toolbar={toolbar}
          disabled={Boolean(disabled)}
          renderToolbar={renderToolbar}
        />
      )}
      <EditorContent
        editor={editor}
        data-empty={empty}
        className="group/editor min-h-36"
      />
    </div>
  );
}

export function RichTextFieldBase({
  id,
  label,
  description,
  error,
  invalid,
  required,
  disabled,
  className,
  value,
  defaultValue,
  "aria-label": accessibleLabel = "Rich text",
  ...props
}: RichTextFieldProps) {
  const incoming = value ?? defaultValue;
  const document = useMemo(() => readRichTextDocument(incoming), [incoming]);
  const invalidDocument = incoming !== undefined && !document;

  return (
    <Field
      controlId={id}
      label={label}
      description={description}
      error={
        error ??
        (invalidDocument
          ? "This rich text document cannot be opened."
          : undefined)
      }
      invalid={invalidDocument || invalid}
      required={required}
      disabled={disabled}
      className={className}
    >
      {(control) => (
        <RichTextEditor
          {...props}
          control={control}
          accessibleLabel={accessibleLabel}
          invalidDocument={invalidDocument}
          controlled={value !== undefined}
          document={document}
        />
      )}
    </Field>
  );
}
