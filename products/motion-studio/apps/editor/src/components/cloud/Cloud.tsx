import { loadProject } from "@motion-studio/core";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { documentStore, useDocumentStore } from "../../state/document-store";
import { useSessionStore } from "../../state/session-store";

const button =
  "rounded-control border border-rule bg-raised px-3 py-2 font-semibold text-ink hover:bg-row-hover disabled:opacity-50";
const input = "w-full rounded-control border border-rule bg-surface p-2 text-ink";
type Summary = { projectId: string; name: string; revision: number; role: string };
type Library = { owner: boolean; projects: Summary[] };
type Member = { id: string; email: string; role: string; pending: number };
let csrf = "";
let current: { projectId: string; revision: number; opened: number } | undefined;
function remember(base: NonNullable<typeof current>) {
  current = base;
}
async function request<T>(action: string, data: object = {}): Promise<T> {
  const res = await fetch("/cloud/api", {
    method: "POST",
    cache: "no-store",
    headers: {
      "X-Studio-Request": "editor",
      "Content-Type": "application/json",
      "X-Session": csrf,
    },
    body: JSON.stringify({ action, ...data }),
  });
  const sid = res.headers.get("x-session");
  if (!res.ok) {
    if (res.status === 403 && sid && !csrf) csrf = sid;
    const err = new Error((await res.json()).error);
    throw Object.assign(err, { status: res.status });
  }
  const value = await res.json();
  csrf = res.headers.get("x-session") ?? csrf;
  return value;
}
async function logout() {
  if (documentStore.getState().dirty && !confirm("Discard unsaved changes and sign out?")) return;
  try {
    await request("logout");
    documentStore.getState().markSaved();
    location.replace("/");
  } catch {
    alert("Sign out failed. Reconnect and retry.");
  }
}
export function CloudGate({ children }: { children: ReactNode }) {
  const [state, set] = useState("Checking access…");
  const [code, setCode] = useState("");
  useEffect(() => {
    let active = true,
      ready = false;
    function warn(event: BeforeUnloadEvent) {
      if (ready && documentStore.getState().dirty) event.preventDefault();
    }
    window.addEventListener("beforeunload", warn);
    async function check() {
      try {
        const list = await request<Library>("list");
        if (!active) return;
        if (
          current &&
          documentStore.getState().openCount === current.opened &&
          !list.projects.some((p) => p.projectId === current?.projectId)
        ) {
          location.reload();
          return;
        }
        ready = true;
        set("ready");
      } catch (error) {
        if (!active) return;
        const status = (error as { status: number }).status;
        if ((csrf && status === 401) || (ready && status === 403)) {
          location.reload();
          return;
        }
        if (status === 403 || !csrf)
          set(
            status === 401
              ? "Sign in to continue"
              : status === 403
                ? "An invitation is required"
                : "Cloud unavailable. Reload to retry.",
          );
      }
    }
    function restore(event: PageTransitionEvent) {
      if (event.persisted) location.reload();
    }
    void check();
    const timer = setInterval(check, 30000);
    window.addEventListener("pageshow", restore);
    return () => {
      active = false;
      window.removeEventListener("beforeunload", warn);
      clearInterval(timer);
      window.removeEventListener("pageshow", restore);
    };
  }, []);
  if (state === "ready") return <>{children}</>;
  return (
    <main className="grid h-full place-items-center bg-surface text-ink">
      <div className="grid max-w-md gap-4 p-5">
        <h1 className="text-lg font-bold">Motion Studio Cloud</h1>
        <p role="status">{state}</p>
        <a className={button} href="/cloud/login">
          Sign in
        </a>
        {state.includes("invitation") && (
          <>
            <label>
              Invitation code
              <input
                className={input}
                type="password"
                value={code}
                onChange={(e) => setCode(e.target.value)}
              />
            </label>
            <button
              className={button}
              onClick={async () => {
                try {
                  await request("accept", { code });
                  location.reload();
                } catch {
                  set("Check your invitation and sign-in account.");
                }
              }}
            >
              Accept invitation
            </button>
            <button className={button} onClick={logout}>
              Sign out
            </button>
          </>
        )}
      </div>
    </main>
  );
}

export function CloudPanel() {
  const [library, setLibrary] = useState<Library>();
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [members, setMembers] = useState<Member[]>([]);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("viewer");
  const [invitation, setInvitation] = useState("");
  const [code, setCode] = useState("");
  const opened = useDocumentStore((s) => s.openCount);
  const base = current?.opened === opened ? current : undefined;
  const selected = library?.projects.find((p) => p.projectId === base?.projectId);
  const close = useSessionStore((s) => s.setLibraryOpen);
  const closeRef = useRef<HTMLButtonElement>(null);
  const projectId = base?.projectId;
  useEffect(() => {
    closeRef.current?.focus();
    let active = true;
    request<Library>("list")
      .then(async (value) => {
        if (active) setLibrary(value);
        if (value.owner && projectId) {
          const rows = await request<Member[]>("members", { projectId });
          if (active) setMembers(rows);
        }
      })
      .catch(() => {
        if (active) setMessage("Could not refresh projects.");
      });
    return () => {
      active = false;
    };
  }, [projectId]);
  async function run(fn: () => Promise<void>) {
    setMessage("");
    setBusy(true);
    setInvitation("");
    try {
      await fn();
      setLibrary(await request("list"));
    } catch (e) {
      setMessage(String(e));
    } finally {
      setBusy(false);
    }
  }
  async function save(copy: boolean) {
    const doc = documentStore.getState();
    if (!doc.project || doc.openCount !== opened) return;
    const result = await request<{ projectId: string; revision: number }>("save", {
      project: doc.project,
      ...(!copy && base && { base: { projectId: base.projectId, revision: base.revision } }),
    });
    if (documentStore.getState().openCount !== opened) return;
    remember({ ...result, opened });
    if (documentStore.getState().project === doc.project) doc.markSaved();
    setMessage("Saved cloud revision " + result.revision);
  }
  async function open(item: Summary) {
    const doc = documentStore.getState();
    const result = await request<{ project: unknown; revision: number }>("get", {
      projectId: item.projectId,
    });
    if (doc !== documentStore.getState()) throw Error("Your draft changed. Retry when ready.");
    if (doc.dirty && !confirm("Replace unsaved edits with the latest cloud revision?")) return;
    const load = loadProject(result.project);
    if (!load.ok) throw load.error;
    remember({ projectId: item.projectId, revision: result.revision, opened: opened + 1 });
    doc.open(item.name, load);
    close(false);
  }
  return (
    <aside
      aria-label="Cloud projects"
      className="grid h-full w-96 content-start gap-3 overflow-auto border-r border-rule bg-surface p-4 text-ink"
      onKeyDown={(e) => {
        if (e.key === "Escape") close(false);
        e.stopPropagation();
      }}
    >
      <div className="flex items-center justify-between">
        <h2 className="font-semibold">Cloud projects</h2>
        <button ref={closeRef} className={button} onClick={() => close(false)}>
          Close
        </button>
      </div>
      <p>
        Save cloud revisions here. The toolbar Save button downloads a local file. No automatic
        saving.
      </p>
      <p role="status" className="break-words">
        {message}
      </p>
      <fieldset disabled={busy} className="grid gap-3">
        {base && selected && (
          <p>
            {selected.name} · editing revision {base.revision} · latest {selected.revision}
          </p>
        )}
        {selected && selected.role !== "viewer" && (
          <button className={button} onClick={() => run(() => save(false))}>
            Save revision
          </button>
        )}
        {library?.owner && (
          <button className={button} onClick={() => run(() => save(true))}>
            {base ? "Save as new cloud project" : "Save to cloud"}
          </button>
        )}
        <button className={button} onClick={() => run(async () => {})}>
          Refresh projects
        </button>
        {library?.projects.map((p) => (
          <button
            className={button + " break-all text-left"}
            key={p.projectId}
            onClick={() => run(() => open(p))}
          >
            Open {p.name} · r{p.revision} · {p.role} · {p.projectId.slice(-6)}
          </button>
        ))}
        {library?.owner && base && (
          <>
            <h3 className="font-semibold">Manage access · {selected?.name}</h3>
            <label>
              Email
              <input
                className={input}
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </label>
            <label>
              Role
              <select className={input} value={role} onChange={(e) => setRole(e.target.value)}>
                <option value="viewer">Viewer</option>
                <option value="editor">Editor</option>
              </select>
            </label>
            <button
              className={button}
              onClick={() =>
                run(async () => {
                  const result = await request<{ code: string }>("invite", {
                    projectId,
                    email,
                    role,
                  });
                  setInvitation(result.code);
                  setMembers(await request("members", { projectId }));
                })
              }
            >
              Create invitation
            </button>
            {invitation && (
              <p className="break-all">
                Share privately. Expires in 24 hours. <code>{invitation}</code>
              </p>
            )}
            {members.map((m) => (
              <button
                key={m.id}
                className={button + " break-all"}
                onClick={() =>
                  run(async () => {
                    if (confirm("Revoke access for " + m.email + "?"))
                      setMembers(await request("revoke", { projectId, grant: m.id }));
                  })
                }
              >
                Revoke {m.email} · {m.role}
                {m.pending ? " · pending" : ""}
              </button>
            ))}
          </>
        )}
        {library && !library.owner && (
          <>
            <label>
              Invitation code
              <input
                type="password"
                className={input}
                value={code}
                onChange={(e) => setCode(e.target.value)}
              />
            </label>
            <button
              className={button}
              onClick={() =>
                run(async () => {
                  await request("accept", { code });
                  setCode("");
                })
              }
            >
              Accept invitation
            </button>
          </>
        )}
        <button className={button} onClick={logout}>
          Sign out
        </button>
      </fieldset>
    </aside>
  );
}
