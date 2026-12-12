import {
  date,
  integer,
  numeric,
  pgTable,
  serial,
  timestamp,
  text,
  varchar,
} from "drizzle-orm/pg-core";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),

  fullName: varchar("full_name", { length: 100 }).notNull(),

  email: varchar("email", { length: 255 }).notNull().unique(),

  phoneNumber: varchar("phone_number", { length: 20 }).notNull().unique(),

  gender: varchar("gender", { length: 30 }).notNull(),

  password: varchar("password", { length: 255 }).notNull(),

  role: varchar("role", { length: 20 }).notNull().default("customer"),

  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const bookings = pgTable("bookings", {
  id: serial("id").primaryKey(),
  tourId: varchar("tour_id", { length: 80 }).notNull(),
  tourName: varchar("tour_name", { length: 160 }).notNull(),
  category: varchar("category", { length: 80 }).notNull(),
  duration: varchar("duration", { length: 120 }).notNull(),
  description: text("description").notNull(),
  price: numeric("price", { precision: 10, scale: 2, mode: "number" }).notNull(),
  currency: varchar("currency", { length: 3 }).notNull().default("AED"),
  confirmation: varchar("confirmation", { length: 80 }).notNull(),
  visual: varchar("visual", { length: 80 }).notNull(),
  travelDate: date("travel_date").notNull(),
  adults: integer("adults").notNull(),
  children: integer("children").notNull().default(0),
  totalEstimate: numeric("total_estimate", { precision: 10, scale: 2, mode: "number" }).notNull(),
  status: varchar("status", { length: 20 }).notNull().default("draft"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const tours = pgTable("InsTourData", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 160 }).notNull(),
  category: varchar("category", { length: 80 }).notNull(),
  duration: varchar("duration", { length: 120 }).notNull(),
  description: text("description").notNull(),
  price: numeric("price", { precision: 10, scale: 2, mode: "number" }).notNull(),
  currency: varchar("currency", { length: 3 }).notNull(),
  confirmation: varchar("confirmation", { length: 80 }).notNull(),
  visual: varchar("visual", { length: 80 }).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});