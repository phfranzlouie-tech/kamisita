import { shirtTypes, shirtColors, shirtSizes, shirtMaterials, designs, locations } from "@/db";

export type Field = { name: string; label: string; kind: "text" | "number" | "bool" | "select" | "color" | "image" | "textarea"; options?: string[]; width?: string };
export const RESOURCES = {
  types: { table: shirtTypes, title: "Shirt types", fields: [
    { name: "name", label: "Name", kind: "text" }, { name: "shape", label: "Shape", kind: "select", options: ["crew", "vneck", "longsleeve"] },
    { name: "basePrice", label: "Base ₱", kind: "number" }, { name: "description", label: "Description", kind: "text" },
    { name: "sort", label: "Order", kind: "number" }, { name: "active", label: "Active", kind: "bool" } ] as Field[] },
  colors: { table: shirtColors, title: "Colors", fields: [
    { name: "name", label: "Name", kind: "text" }, { name: "hex", label: "Color", kind: "color" }, { name: "priceAdjust", label: "+₱", kind: "number" },
    { name: "sort", label: "Order", kind: "number" }, { name: "active", label: "Active", kind: "bool" } ] as Field[] },
  sizes: { table: shirtSizes, title: "Sizes", fields: [
    { name: "name", label: "Size", kind: "text" }, { name: "priceAdjust", label: "+₱", kind: "number" },
    { name: "sort", label: "Order", kind: "number" }, { name: "active", label: "Active", kind: "bool" } ] as Field[] },
  materials: { table: shirtMaterials, title: "Materials / fabrics", fields: [
    { name: "name", label: "Name", kind: "text" }, { name: "priceAdjust", label: "+₱", kind: "number" },
    { name: "sort", label: "Order", kind: "number" }, { name: "active", label: "Active", kind: "bool" } ] as Field[] },
  designs: { table: designs, title: "Designs", fields: [
    { name: "imageUrl", label: "Image", kind: "image" }, { name: "title", label: "Title", kind: "text" }, { name: "collection", label: "Collection", kind: "text" },
    { name: "price", label: "Price ₱", kind: "number" }, { name: "description", label: "Description", kind: "text" },
    { name: "featured", label: "Featured", kind: "bool" }, { name: "active", label: "Active", kind: "bool" } ] as Field[] },
  locations: { table: locations, title: "Delivery locations", fields: [
    { name: "name", label: "Municipality / City", kind: "text" }, { name: "fee", label: "Shipping ₱", kind: "number" }, { name: "active", label: "Active", kind: "bool" } ] as Field[] },
} as const;
export type ResourceKey = keyof typeof RESOURCES;
