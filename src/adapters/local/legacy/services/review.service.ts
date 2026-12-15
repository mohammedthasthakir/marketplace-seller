import { reviews } from "@/data/reviews.mock";
import { respond } from "./mock-client";

export const reviewService = {
  getReviews: () => respond(reviews),
  respondToReview: (id: string, response: string) =>
    respond({ id, response }, "Response published."),
};
