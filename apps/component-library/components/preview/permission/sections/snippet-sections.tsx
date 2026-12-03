import CodeHighlight from "@/components/CodeHighlight";
import { Section } from "@/components/common/Section";

export function PermissionCodeExamplesSection() {
  return (
    <Section>
      <h2 className="mt-3 text-2xl font-semibold text-slate-900 dark:text-white">
        Provider setup
      </h2>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600 dark:text-slate-400">
        Wrap your application with PermissionProvider to enable permission and
        role checking throughout the component tree.
      </p>
      <div className="mt-4 overflow-hidden rounded-lg">
        <CodeHighlight
          language="tsx"
          codeString={`"use client";

import { Can, PermissionProvider } from "@zentauri-ui/zentauri-components/permission";

export default function UserActions({ permissions }: { permissions: string[] }) {
  return (
    <PermissionProvider permissions={permissions}>
      <Can permission="users.read" fallback={<p>You cannot view users.</p>}>
        <a href="/users">View users</a>
      </Can>
    </PermissionProvider>
  );
}`}
        />
      </div>

      <h2 className="mt-10 text-2xl font-semibold text-slate-900 dark:text-white">
        Declarative components
      </h2>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600 dark:text-slate-400">
        Use Can, Cannot, and Role to conditionally render UI elements.
      </p>
      <div className="mt-4 overflow-hidden rounded-lg">
        <CodeHighlight
          language="tsx"
          codeString={`"use client";

import { Can, Cannot, Role } from "@zentauri-ui/zentauri-components/permission";

export default function AccountActions() {
  return (
    <>
      <Can permission="users.delete">
        <button type="button">Delete user</button>
      </Can>
      <Can permissions={["users.create", "users.update"]} mode="all">
        <a href="/users/edit">Edit users</a>
      </Can>
      <Cannot permission="billing.edit">
        <p>You cannot edit billing.</p>
      </Cannot>
      <Role name="admin">
        <a href="/admin">Admin panel</a>
      </Role>
    </>
  );
}`}
        />
      </div>

      <h2 className="mt-10 text-2xl font-semibold text-slate-900 dark:text-white">
        Hooks
      </h2>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600 dark:text-slate-400">
        Programmatic permission and role checking with hooks.
      </p>
      <div className="mt-4 overflow-hidden rounded-lg">
        <CodeHighlight
          language="tsx"
          codeString={`"use client";

import { usePermission, useRole, useCan } from "@zentauri-ui/zentauri-components/permission";

export default function UserControls() {
  const canDelete = usePermission("users.delete");
  const isAdmin = useRole("admin");
  const { allowed, missingPermissions } = useCan({
    permissions: ["users.create", "users.update"],
    mode: "all",
  });

  return (
    <>
      {canDelete && <button type="button">Delete user</button>}
      {isAdmin && <a href="/admin">Admin panel</a>}
      {allowed ? <a href="/users/edit">Edit users</a> : <p>Missing: {missingPermissions.join(", ")}</p>}
    </>
  );
}`}
        />
      </div>

      <h2 className="mt-10 text-2xl font-semibold text-slate-900 dark:text-white">
        Route guard
      </h2>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600 dark:text-slate-400">
        Render protected UI, show a fallback, or redirect with RouteGuard.
      </p>
      <div className="mt-4 overflow-hidden rounded-lg">
        <CodeHighlight
          language="tsx"
          codeString={`"use client";

import { RouteGuard } from "@zentauri-ui/zentauri-components/permission";

export default function GuardedUsers() {
  return (
    <RouteGuard permission="users.read" fallback={<p>Access denied</p>} redirectTo="/403">
      <a href="/users">View users</a>
    </RouteGuard>
  );
}`}
        />
      </div>

      <h2 className="mt-10 text-2xl font-semibold text-slate-900 dark:text-white">
        Async permissions
      </h2>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600 dark:text-slate-400">
        Load permissions from an API asynchronously.
      </p>
      <div className="mt-4 overflow-hidden rounded-lg">
        <CodeHighlight
          language="tsx"
          codeString={`"use client";

import { PermissionProvider, PermissionBoundary } from "@zentauri-ui/zentauri-components/permission";

export default function AsyncPermissions() {
  return (
    <PermissionProvider
      loadPermissions={async () => {
        const res = await fetch("/api/permissions");
        return res.json();
      }}
      loadRoles={async () => {
        const res = await fetch("/api/roles");
        return res.json();
      }}
    >
      <PermissionBoundary fallback={<p>No permissions loaded.</p>}>
        <a href="/dashboard">Open dashboard</a>
      </PermissionBoundary>
    </PermissionProvider>
  );
}`}
        />
      </div>
    </Section>
  );
}
