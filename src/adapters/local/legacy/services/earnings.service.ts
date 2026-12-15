import { earnings } from "@/data/earnings.mock";
import { respond } from "./mock-client";

export const earningsService = { getEarnings: () => respond(earnings) };
