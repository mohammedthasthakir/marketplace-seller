import { sellers } from "@/data/sellers.mock";
import { respond } from "./mock-client";

export const sellerService = {
  getSeller: () => respond(sellers[0]),
  submitKyc: () =>
    respond(
      { ...sellers[0], status: "under_review" as const },
      "KYC submitted for simulated review.",
    ),
};
