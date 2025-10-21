import { sql } from "drizzle-orm";
import { pgTable, text, varchar, boolean, integer, real, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Business Configuration
export const businessConfig = pgTable("business_config", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  businessName: text("business_name").notNull(),
  businessDescription: text("business_description").notNull(),
  aiInstructions: text("ai_instructions").notNull(),
  geminiApiKey: text("gemini_api_key").notNull(),
  bankDetails: text("bank_details"),
  aiEnabled: boolean("ai_enabled").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertBusinessConfigSchema = createInsertSchema(businessConfig).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertBusinessConfig = z.infer<typeof insertBusinessConfigSchema>;
export type BusinessConfig = typeof businessConfig.$inferSelect;

// Products
export const products = pgTable("products", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  description: text("description"),
  price: real("price").notNull(),
  stock: integer("stock").default(0),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertProductSchema = createInsertSchema(products).omit({
  id: true,
  createdAt: true,
});

export type InsertProduct = z.infer<typeof insertProductSchema>;
export type Product = typeof products.$inferSelect;

// Sales
export const sales = pgTable("sales", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  customerPhone: text("customer_phone").notNull(),
  customerName: text("customer_name"),
  itemName: text("item_name").notNull(),
  price: real("price").notNull(),
  quantity: integer("quantity").notNull().default(1),
  totalAmount: real("total_amount").notNull(),
  paymentConfirmed: boolean("payment_confirmed").notNull().default(false),
  adminConfirmed: boolean("admin_confirmed").notNull().default(false),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertSaleSchema = createInsertSchema(sales).omit({
  id: true,
  createdAt: true,
});

export type InsertSale = z.infer<typeof insertSaleSchema>;
export type Sale = typeof sales.$inferSelect;

// WhatsApp Session
export const whatsappSession = pgTable("whatsapp_session", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  sessionId: text("session_id").notNull().unique(),
  status: text("status").notNull().default("disconnected"), // disconnected, connecting, connected, qr_ready
  qrCode: text("qr_code"),
  pairingCode: text("pairing_code"),
  lastConnected: timestamp("last_connected"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertWhatsappSessionSchema = createInsertSchema(whatsappSession).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertWhatsappSession = z.infer<typeof insertWhatsappSessionSchema>;
export type WhatsappSession = typeof whatsappSession.$inferSelect;
