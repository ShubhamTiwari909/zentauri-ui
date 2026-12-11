import styles from "./EventTicket.module.css";
import "./EventTicket.animation.css";

export default function EventTicket() {
  return (
    <section
      className={styles["ms-event-ticket"]}
      data-ms-stage="event-ticket"
      aria-label="Event ticket"
    >
      <div
        className={styles["ms-event-ticket__backdrop"]}
        data-ms-id="backdrop"
        aria-hidden="true"
      />
      <div
        className={styles["ms-event-ticket__glow"]}
        data-ms-id="glow"
        aria-hidden="true"
      />
      <div className={styles["ms-event-ticket__ticket"]} data-ms-id="ticket">
        <div
          className={styles["ms-event-ticket__stub"]}
          data-ms-id="stub"
          aria-hidden="true"
        />
        <div
          className={styles["ms-event-ticket__perforation"]}
          data-ms-id="perforation"
          aria-hidden="true"
        />
        <p className={styles["ms-event-ticket__eyebrow"]} data-ms-id="eyebrow">
          Admit one
        </p>
        <p className={styles["ms-event-ticket__title"]} data-ms-id="title">
          <span className={styles["ms-event-ticket--sr"]}>
            {"Night\nGarden"}
          </span>
          <span aria-hidden="true">
            <span className={styles["ms-event-ticket--word"]}>
              <span
                className={styles["ms-event-ticket--piece"]}
                data-ms-id="title__0"
                data-ms-piece
              >
                N
              </span>
              <span
                className={styles["ms-event-ticket--piece"]}
                data-ms-id="title__1"
                data-ms-piece
              >
                i
              </span>
              <span
                className={styles["ms-event-ticket--piece"]}
                data-ms-id="title__2"
                data-ms-piece
              >
                g
              </span>
              <span
                className={styles["ms-event-ticket--piece"]}
                data-ms-id="title__3"
                data-ms-piece
              >
                h
              </span>
              <span
                className={styles["ms-event-ticket--piece"]}
                data-ms-id="title__4"
                data-ms-piece
              >
                t
              </span>
            </span>
            {"\n"}
            <span className={styles["ms-event-ticket--word"]}>
              <span
                className={styles["ms-event-ticket--piece"]}
                data-ms-id="title__5"
                data-ms-piece
              >
                G
              </span>
              <span
                className={styles["ms-event-ticket--piece"]}
                data-ms-id="title__6"
                data-ms-piece
              >
                a
              </span>
              <span
                className={styles["ms-event-ticket--piece"]}
                data-ms-id="title__7"
                data-ms-piece
              >
                r
              </span>
              <span
                className={styles["ms-event-ticket--piece"]}
                data-ms-id="title__8"
                data-ms-piece
              >
                d
              </span>
              <span
                className={styles["ms-event-ticket--piece"]}
                data-ms-id="title__9"
                data-ms-piece
              >
                e
              </span>
              <span
                className={styles["ms-event-ticket--piece"]}
                data-ms-id="title__10"
                data-ms-piece
              >
                n
              </span>
            </span>
          </span>
        </p>
        <p className={styles["ms-event-ticket__details"]} data-ms-id="details">
          Sat 14 Feb · Gate 3
        </p>
        <div
          className={styles["ms-event-ticket__seat"]}
          data-ms-id="seat"
          aria-hidden="true"
        />
        <p
          className={styles["ms-event-ticket__seat-label"]}
          data-ms-id="seat-label"
        >
          Seat 12A
        </p>
      </div>
    </section>
  );
}
