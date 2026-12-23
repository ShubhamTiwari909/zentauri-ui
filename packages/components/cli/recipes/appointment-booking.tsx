"use client";
import { useState } from "react";
import {
  DateTimePicker,
  resolveDateTime,
  type DateTimeValue,
} from "@zentauri-ui/zentauri-components/ui/date-time-picker";
import { AvailabilityPicker } from "@zentauri-ui/zentauri-components/ui/availability-picker";
import { AgendaList } from "@zentauri-ui/zentauri-components/ui/agenda-list";
import { Button } from "@zentauri-ui/zentauri-components/ui/buttons";

const initial: DateTimeValue = {
  local: "2027-04-12T09:00",
  timeZone: "America/New_York",
};
const openings = [
  "2027-04-12T13:00Z",
  "2027-04-12T16:00Z",
  "2027-04-12T20:00Z",
  "2027-04-13T15:00Z",
].map((id) => {
  const start = Date.parse(id);
  return { id, start, end: start + 30 * 60 * 1000 };
});

export default function AppointmentBooking() {
  const [from, setFrom] = useState(initial);
  const [selected, setSelected] = useState<string | null>(null);
  const [booked, setBooked] = useState<string[]>([]);
  const [message, setMessage] = useState("");
  const { instant } = resolveDateTime(from);
  const slots = instant
    ? openings
        .filter((slot) => slot.start >= Date.parse(instant))
        .map((slot) => ({ ...slot, disabled: booked.includes(slot.id) }))
    : [];
  const choice = slots.find((slot) => slot.id === selected && !slot.disabled);
  const display = new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: from.timeZone,
  });
  function search(next: DateTimeValue) {
    setFrom(next);
    setSelected(null);
    setMessage("");
  }
  function book() {
    if (!choice) return;
    // A real booking service should check and reserve the slot atomically.
    setBooked((current) =>
      current.includes(choice.id) ? current : [...current, choice.id],
    );
    setSelected(null);
    setMessage("Consultation booked in your demo agenda.");
  }
  function cancel(id: string) {
    setBooked((current) => current.filter((key) => key !== id));
    setMessage("Consultation cancelled. The slot is open again.");
  }
  return (
    <div className="@container space-y-6 text-slate-900 dark:text-slate-100">
      <div className="space-y-3">
        <p className="text-sm">
          30-minute consultations · April 12–13, 2027. Bookings last until you
          leave this demo.
        </p>
        <DateTimePicker
          label="Find times starting from"
          value={from}
          onValueChange={search}
        />
        <Button
          size="sm"
          type="button"
          appearance="outline"
          onClick={() => search(initial)}
        >
          Reset search
        </Button>
      </div>
      {instant ? (
        <AvailabilityPicker
          slots={slots}
          value={selected}
          onValueChange={(id) => {
            setSelected(id);
            setMessage("");
          }}
          timeZone={from.timeZone}
          emptyState="No openings from this time. Try an earlier start or reset your search."
        />
      ) : (
        <p>Choose a valid start time to see openings.</p>
      )}
      <div className="space-y-3">
        {choice && (
          <p className="text-sm">
            Selected · {display.format(choice.start)} ({from.timeZone})
          </p>
        )}
        <Button
          className="w-full @min-[24rem]:w-auto"
          type="button"
          disabled={!choice}
          onClick={book}
        >
          Book consultation
        </Button>
        <p role="status" className="text-sm empty:mt-0">
          {message}
        </p>
      </div>
      <AgendaList
        className="border-t border-slate-300 pt-5 dark:border-slate-700"
        label="My bookings"
        timeZone={from.timeZone}
        emptyState="No consultations booked yet."
        events={openings
          .filter((slot) => booked.includes(slot.id))
          .map((slot) => ({
            ...slot,
            title: "Consultation",
            actions: (
              <Button
                type="button"
                size="sm"
                appearance="outline"
                aria-label={
                  "Cancel consultation on " + display.format(slot.start)
                }
                onClick={() => cancel(slot.id)}
              >
                Cancel
              </Button>
            ),
          }))}
      />
    </div>
  );
}
