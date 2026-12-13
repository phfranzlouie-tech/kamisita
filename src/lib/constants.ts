export const STATUSES = [
  "pending_payment", "payment_verification", "pending_admin_review", "approved",
  "in_production", "ready_for_shipping", "shipped", "completed", "rejected",
] as const;
export type Status = (typeof STATUSES)[number];
export const STATUS_LABEL: Record<Status, string> = {
  pending_payment: "Pending Payment",
  payment_verification: "Payment Verification",
  pending_admin_review: "Pending Admin Review",
  approved: "Approved",
  in_production: "In Production",
  ready_for_shipping: "Ready for Shipping",
  shipped: "Shipped",
  completed: "Completed",
  rejected: "Rejected",
};
export const AREAS = ["front", "back", "left_sleeve", "right_sleeve"] as const;
export const AREA_LABEL: Record<(typeof AREAS)[number], string> = {
  front: "Front", back: "Back", left_sleeve: "Left sleeve", right_sleeve: "Right sleeve",
};
export const peso = (n: number) => "₱" + n.toLocaleString("en-PH");
export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
