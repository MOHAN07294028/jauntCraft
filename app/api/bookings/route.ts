import { NextRequest, NextResponse } from "next/server";
import { desc } from "drizzle-orm";
import { eq } from "drizzle-orm";
import { db } from "../../db";
import { bookings, tours } from "../../db/schema";
import { BOOKING_PRICING } from "../../../lib/booking-data";

const isValidDate = (value: unknown): value is string =>
  typeof value === "string" &&
  /^\d{4}-\d{2}-\d{2}$/.test(value) &&
  !Number.isNaN(Date.parse(`${value}T00:00:00.000Z`)) &&
  new Date(`${value}T00:00:00.000Z`).toISOString().slice(0, 10) === value &&
  value > new Date().toISOString().slice(0, 10);

const isIntegerAtLeast = (value: unknown, minimum: number): value is number =>
  typeof value === "number" && Number.isInteger(value) && value >= minimum;

const parseTourId = (value: unknown): number | null => {
  const parsed =
    typeof value === "number"
      ? value
      : typeof value === "string" && /^\d+$/.test(value)
        ? Number(value)
        : NaN;

  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
};

export async function GET() {
  try {
    const savedBookings = await db
      .select()
      .from(bookings)
      .orderBy(desc(bookings.createdAt));

    return NextResponse.json({ success: true, bookings: savedBookings });
  } catch (error: unknown) {
    console.error("Get bookings API error:", error);

    return NextResponse.json(
      { success: false, message: "Unable to load bookings. Please try again." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body: unknown = await request.json();

    if (typeof body !== "object" || body === null) {
      return NextResponse.json(
        { success: false, message: "Invalid booking details." },
        { status: 400 }
      );
    }

    const bookingRequest = body as {
      tourId?: unknown;
      travelDate?: unknown;
      adults?: unknown;
      children?: unknown;
      status?: unknown;
    };

    const tourId = parseTourId(bookingRequest.tourId);
    const { travelDate, adults, children, status } = bookingRequest;

    if (
      !tourId ||
      !isValidDate(travelDate) ||
      !isIntegerAtLeast(adults, 1) ||
      !isIntegerAtLeast(children, 0) ||
      (status !== "confirmed" && status !== "draft")
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Choose a future travel date and provide valid tour and passenger details.",
        },
        { status: 400 }
      );
    }

    const [tour] = await db
      .select()
      .from(tours)
      .where(eq(tours.id, tourId))
      .limit(1);

    if (!tour) {
      return NextResponse.json(
        { success: false, message: "The selected tour no longer exists." },
        { status: 404 }
      );
    }

    const subtotal =
      adults * tour.price + children * tour.price * BOOKING_PRICING.childRate;
    const totalEstimate =
      Math.round(subtotal * (1 + BOOKING_PRICING.feeRate) * 100) / 100;
    const [booking] = await db
      .insert(bookings)
      .values({
        tourId: String(tour.id),
        tourName: tour.name,
        category: tour.category,
        duration: tour.duration,
        description: tour.description,
        price: tour.price,
        currency: tour.currency,
        confirmation: tour.confirmation,
        visual: tour.visual,
        travelDate,
        adults,
        children,
        totalEstimate,
        status,
      })
      .returning();

    return NextResponse.json({ success: true, booking }, { status: 201 });
  } catch (error: unknown) {
    console.error("Create booking API error:", error);

    return NextResponse.json(
      { success: false, message: "Unable to save this booking. Please try again." },
      { status: 500 }
    );
  }
}
