import AppointmentBooking from "@zentauri-ui/zentauri-components/recipes/appointment-booking";
import { RecipePreview, recipeMetadata } from "../recipe-preview";

export const metadata = recipeMetadata(
  "appointment-booking",
  "Appointment Booking",
);

export default function AppointmentBookingPage() {
  return (
    <RecipePreview
      slug="appointment-booking"
      title="Appointment Booking"
      hint={
        "Choose a start time and select an opening. Switch zones to view confirmed bookings in local time. Cancel a booking to release it. The sample uses fixed dates and makes no reservation requests."
      }
    >
      <AppointmentBooking />
    </RecipePreview>
  );
}
