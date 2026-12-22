import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { UploadQueue, type UploadContext, type UploadQueueProps } from ".";

function setup(options: Partial<UploadQueueProps> = {}) {
  const attempts: {
    context: UploadContext;
    resolve: () => void;
    reject: (error: Error) => void;
  }[] = [];
  const upload = vi.fn(
    (_file: File, context: UploadContext) =>
      new Promise<void>((resolve, reject) =>
        attempts.push({ context, resolve, reject }),
      ),
  );
  const view = render(<UploadQueue upload={upload} {...options} />);
  function add(...files: File[]) {
    fireEvent.change(screen.getByLabelText(/Drop files/), {
      target: { files },
    });
  }
  return { ...view, attempts, upload, add };
}
const file = (name = "report.txt") =>
  new File(["abc"], name, { type: "text/plain" });

it("tracks duplicate names independently and ignores stale events after retry", async () => {
  const { attempts, add } = setup();
  add(file(), file());
  await waitFor(() => expect(attempts).toHaveLength(2));
  const [first, second] = attempts;
  expect(first!.context.id).not.toBe(second!.context.id);
  fireEvent.click(screen.getAllByText("Cancel")[0]!);
  expect(first!.context.signal.aborted).toBe(true);
  expect(second!.context.signal.aborted).toBe(false);
  fireEvent.click(screen.getByText("Retry"));
  await waitFor(() => expect(attempts).toHaveLength(3));
  expect(attempts[2]!.context.id).toBe(first!.context.id);
  await act(async () => {
    attempts[2]!.context.onProgress(42);
    first!.context.onProgress(99);
    first!.resolve();
    second!.resolve();
  });
  expect(screen.getByRole("progressbar")).toHaveAttribute(
    "aria-valuenow",
    "42",
  );
  expect(screen.getByText("Uploaded")).toBeVisible();
});

it("respects concurrency, cancellation while waiting and cleanup", async () => {
  const { attempts, add, unmount } = setup({ concurrency: 1 });
  add(file("a"), file("b"), file("c"));
  await waitFor(() => expect(attempts).toHaveLength(1));
  fireEvent.click(screen.getByLabelText("Cancel b"));
  await act(async () => attempts[0]!.resolve());
  await waitFor(() => expect(attempts).toHaveLength(2));
  expect(screen.getByText("c").closest("li")).toHaveAttribute(
    "data-status",
    "Uploading",
  );
  unmount();
  expect(attempts[1]!.context.signal.aborted).toBe(true);
});

it("enforces size, extension and MIME constraints for dropped files", async () => {
  const { upload } = setup({ accept: ".txt,image/*", maxFileSize: 3 });
  fireEvent.drop(screen.getByText("Drop files or browse"), {
    dataTransfer: {
      files: [
        file("hello.TXT"),
        file("invalid.csv"),
        new File(["abcd"], "large.txt"),
        new File(["a"], "image.png", { type: "image/png" }),
      ],
    },
  });
  await waitFor(() => expect(upload).toHaveBeenCalledTimes(2));
  expect(screen.getByRole("alert")).toHaveTextContent("invalid.csv");
  expect(screen.getByRole("alert")).toHaveTextContent("large.txt");
});

it("retries failed attempts, clamps progress and allows keyboard removal", async () => {
  const user = userEvent.setup();
  const { attempts, add } = setup();
  add(file());
  await waitFor(() => expect(attempts).toHaveLength(1));
  act(() => attempts[0]!.context.onProgress(110));
  expect(screen.getByRole("progressbar")).toHaveAttribute(
    "aria-valuenow",
    "100",
  );
  await act(async () => attempts[0]!.reject(new Error("Offline")));
  expect(screen.getByText("Offline")).toBeVisible();
  await user.click(screen.getByText("Retry"));
  expect(screen.queryByText("Offline")).toBeNull();
  screen.getByRole("button", { name: "Remove report.txt" }).focus();
  await user.keyboard("{Enter}");
  expect(attempts[1]!.context.signal.aborted).toBe(true);
  expect(screen.getByText("No files queued")).toBeVisible();
});
