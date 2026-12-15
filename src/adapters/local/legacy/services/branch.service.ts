import { branches } from "@/data/branches.mock";
import type { Branch } from "@/types/domain";
import { respond } from "./mock-client";

export const branchService = {
  getBranches: () => respond(branches),
  createBranch: (input: Omit<Branch, "id">) =>
    respond({ ...input, id: `branch-${Date.now()}` }, "Demo branch created."),
};
