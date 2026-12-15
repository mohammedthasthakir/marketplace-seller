import type { ServiceResult } from "@/types/domain";

export const demoDelay = 120;

export async function respond<T>(data: T, message?: string): Promise<ServiceResult<T>> {
  await new Promise((resolve) => setTimeout(resolve, demoDelay));
  return { data: structuredClone(data), message };
}
