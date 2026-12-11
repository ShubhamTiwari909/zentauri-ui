"use client";

import { useState, type ReactNode } from "react";
import {
  Drawer,
  DrawerBody,
  DrawerClose,
  DrawerContent,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from "@zentauri-ui/zentauri-components/ui/drawer";
import { Button } from "@zentauri-ui/zentauri-components/ui/buttons";

export function DetailPanel({
  title,
  subtitle,
  open,
  onClose,
  children,
  footer,
}: {
  title: string;
  subtitle?: string;
  open: boolean;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <Drawer
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
    >
      <DrawerContent
        size="lg"
        className="flex max-h-dvh flex-col overflow-hidden p-0"
      >
        <DrawerHeader className="m-0 shrink-0 border-b border-current/15 px-5 py-4 pe-16">
          <DrawerTitle className="break-words">{title}</DrawerTitle>
          {subtitle && <p className="text-sm opacity-75">{subtitle}</p>}
          <DrawerClose />
        </DrawerHeader>
        <DrawerBody className="min-h-0 flex-1 overflow-y-auto px-5 py-4 text-inherit">
          {children}
        </DrawerBody>
        {footer && (
          <DrawerFooter className="m-0 shrink-0 border-t border-current/15 px-5 py-4">
            {footer}
          </DrawerFooter>
        )}
      </DrawerContent>
    </Drawer>
  );
}

export default function DetailPanelExample() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button type="button" onClick={() => setOpen(true)}>
        Open issue ZUI-42
      </Button>
      <DetailPanel
        open={open}
        title="Restore saved filters"
        subtitle="ZUI-42 · In progress"
        onClose={() => setOpen(false)}
        footer={
          <Button type="button" onClick={() => setOpen(false)}>
            Done
          </Button>
        }
      >
        <p>Restore the selected filters when someone returns from an issue.</p>
      </DetailPanel>
    </>
  );
}
