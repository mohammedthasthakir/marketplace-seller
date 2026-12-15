import { mockAuth } from "@/data/auth.mock";
import { sellers } from "@/data/sellers.mock";
import { respond } from "./mock-client";

export const authService = {
  async signIn(phone: string, otp: string) {
    if (!/^\+91\s?\d{10}$/.test(phone.replace(/\s/g, "")))
      throw new Error("Enter a valid +91 mobile number.");
    if (!/^\d{6}$/.test(otp)) throw new Error("Enter the 6-digit demo OTP.");
    return respond({ session: mockAuth, seller: sellers[0] }, "Signed in to demo account.");
  },
  async signOut() {
    return respond(true, "Signed out.");
  },
};
