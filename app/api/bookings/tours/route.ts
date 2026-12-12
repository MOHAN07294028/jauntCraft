import { NextResponse } from "next/server";
import { desc } from "drizzle-orm";
import { db } from "../../../db";
import { tours } from "../../../db/schema";
import {
  BOOKING_CATEGORIES,
  BOOKING_PRICING,
} from "../../../../lib/booking-data";

export async function GET() {
  try {
    const availableTours = await db
      .select()
      .from(tours)
      .orderBy(desc(tours.createdAt));

    return NextResponse.json({
      success: true,
      categories: BOOKING_CATEGORIES,
      tours: availableTours,
      pricing: BOOKING_PRICING,
    });
  } catch (error: unknown) {
    console.error("Get booking tours API error:", error);

    return NextResponse.json(
      { success: false, message: "Unable to load tours for booking." },
      { status: 500 }
    );
  }
}
