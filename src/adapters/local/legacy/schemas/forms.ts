import { z } from "zod";

export const phoneSchema = z
  .string()
  .regex(/^\+91\s?[6-9]\d{9}$/, "Enter a valid +91 mobile number");

export const productSchema = z
  .object({
    masterProductId: z.string().min(1, "Select a master product"),
    sku: z.string().min(3).max(32),
    price: z.number().positive("Price must be greater than zero"),
    mrp: z.number().positive("MRP must be greater than zero"),
  })
  .refine((value) => value.price <= value.mrp, {
    path: ["price"],
    message: "Selling price cannot exceed MRP",
  });

export const branchSchema = z.object({
  name: z.string().min(2, "Enter a branch name"),
  address: z.string().min(10, "Enter the complete address"),
  phone: phoneSchema,
});

export const supportTicketSchema = z.object({
  subject: z.string().min(8, "Describe the issue in at least 8 characters"),
  category: z.string().min(1, "Select a category"),
  description: z.string().min(20, "Add at least 20 characters"),
});
