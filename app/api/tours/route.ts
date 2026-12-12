import { NextRequest, NextResponse } from "next/server";
import { desc, eq, inArray } from "drizzle-orm";
import { db } from "../../db";
import { tours } from "../../db/schema";
import {
  TOUR_CATEGORIES,
  TOUR_CONFIRMATION_OPTIONS,
  TOUR_CURRENCIES,
  TOUR_VISUAL_OPTIONS,
} from "../../../lib/booking-data";

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const readRequiredString = (value: unknown, maximum: number): string | null => {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length > 0 && trimmed.length <= maximum ? trimmed : null;
};

type TourInput = {
  name: string;
  category: string;
  duration: string;
  description: string;
  confirmation: string;
  visual: string;
  price: number;
  currency: string;
};

const readTourInput = (body: Record<string, unknown>): TourInput | null => {
  const name = readRequiredString(body.name, 160);
  const category = readRequiredString(body.category, 80);
  const duration = readRequiredString(body.duration, 120);
  const description = readRequiredString(body.description, 4000);
  const confirmation = readRequiredString(body.confirmation, 80);
  const visual = readRequiredString(body.visual, 80);
  const price = body.price;
  const currency = body.currency;

  if (
    !name ||
    !category ||
    !TOUR_CATEGORIES.includes(category) ||
    !duration ||
    !description ||
    !confirmation ||
    !TOUR_CONFIRMATION_OPTIONS.includes(confirmation) ||
    !visual ||
    !TOUR_VISUAL_OPTIONS.some((option) => option.value === visual) ||
    typeof price !== "number" ||
    !Number.isFinite(price) ||
    price < 0 ||
    typeof currency !== "string" ||
    !TOUR_CURRENCIES.includes(currency)
  ) {
    return null;
  }

  return { name, category, duration, description, confirmation, visual, price, currency };
};

const readBody = async (request: NextRequest): Promise<unknown> => {
  try {
    return await request.json();
  } catch {
    return null;
  }
};

export async function GET() {
  try {
    const allTours = await db.select().from(tours).orderBy(desc(tours.createdAt));

    return NextResponse.json({
      success: true,
      tours: allTours,
      options: {
        categories: TOUR_CATEGORIES,
        confirmations: TOUR_CONFIRMATION_OPTIONS,
        currencies: TOUR_CURRENCIES,
        visuals: TOUR_VISUAL_OPTIONS,
      },
    });
  } catch (error: unknown) {
    console.error("Get tours API error:", error);

    return NextResponse.json(
      { success: false, message: "Unable to load tours. Please try again." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  const body = await readBody(request);
  if (!isRecord(body)) {
    return NextResponse.json(
      { success: false, message: "Invalid tour details." },
      { status: 400 }
    );
  }

  const values = readTourInput(body);
  if (!values) {
    return NextResponse.json(
      { success: false, message: "Please provide valid tour details." },
      { status: 400 }
    );
  }

  try {
    const [tour] = await db
      .insert(tours)
      .values(values)
      .returning();

    return NextResponse.json({ success: true, tour }, { status: 201 });
  } catch (error: unknown) {
    console.error("Create tour API error:", error);

    return NextResponse.json(
      { success: false, message: "Unable to create the tour. Please try again." },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  const body = await readBody(request);
  if (!isRecord(body) || typeof body.id !== "number" || !Number.isInteger(body.id) || body.id < 1) {
    return NextResponse.json(
      { success: false, message: "Provide a valid tour ID." },
      { status: 400 }
    );
  }

  const values = readTourInput(body);
  if (!values) {
    return NextResponse.json(
      { success: false, message: "Please provide valid tour details." },
      { status: 400 }
    );
  }

  try {
    const [tour] = await db
      .update(tours)
      .set(values)
      .where(eq(tours.id, body.id))
      .returning();

    if (!tour) {
      return NextResponse.json(
        { success: false, message: "The selected tour was not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, tour });
  } catch (error: unknown) {
    console.error("Update tour API error:", error);

    return NextResponse.json(
      { success: false, message: "Unable to update the tour. Please try again." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  const body = await readBody(request);
  if (!isRecord(body) || !Array.isArray(body.ids)) {
    return NextResponse.json(
      { success: false, message: "Provide one or more tour IDs to delete." },
      { status: 400 }
    );
  }

  const requestedIds: unknown[] = body.ids;
  const ids = requestedIds.filter(
    (id): id is number => typeof id === "number" && Number.isInteger(id) && id > 0
  );
  if (ids.length === 0 || ids.length !== requestedIds.length) {
    return NextResponse.json(
      { success: false, message: "Tour IDs must be positive integers." },
      { status: 400 }
    );
  }

  try {
    const deletedTours = await db
      .delete(tours)
      .where(inArray(tours.id, ids))
      .returning({ id: tours.id });

    return NextResponse.json({
      success: true,
      deletedIds: deletedTours.map((tour) => tour.id),
    });
  } catch (error: unknown) {
    console.error("Delete tours API error:", error);

    return NextResponse.json(
      { success: false, message: "Unable to delete the selected tours." },
      { status: 500 }
    );
  }
}
