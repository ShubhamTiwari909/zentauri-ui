import { useId, type ReactNode } from "react";
import styles from "../home.module.css";

type SectionShellProps = {
  id?: string;
  title: string;
  lead: string;
  children: ReactNode;
};

export function SectionShell({ id, title, lead, children }: SectionShellProps) {
  const titleId = useId();

  return (
    <section
      id={id}
      className={styles.librarySection}
      aria-labelledby={titleId}
    >
      <header>
        <h2 id={titleId}>{title}</h2>
        <p>{lead}</p>
      </header>
      {children}
    </section>
  );
}
