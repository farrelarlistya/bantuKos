import { addDays } from "@bantukos/shared";
import { prisma } from "../lib/prisma.js";

/**
 * Sumber waktu terpusat (NFR-06).
 * Seluruh logika domain membaca tanggal dari ClockService, bukan new Date() langsung.
 */
export class ClockService {
  async getOffsetDays(): Promise<number> {
    const state = await prisma.systemClockState.findUnique({
      where: { id: 1 },
    });
    return state?.offsetDays ?? 0;
  }

  async getNow(): Promise<Date> {
    const offsetDays = await this.getOffsetDays();
    const realNow = new Date();
    return addDays(realNow, offsetDays);
  }

  async setOffsetDays(offsetDays: number): Promise<Date> {
    await prisma.systemClockState.upsert({
      where: { id: 1 },
      update: { offsetDays },
      create: { id: 1, offsetDays },
    });
    return this.getNow();
  }

  async shiftDays(deltaDays: number): Promise<Date> {
    const current = await this.getOffsetDays();
    return this.setOffsetDays(current + deltaDays);
  }

  async resetToToday(): Promise<Date> {
    return this.setOffsetDays(0);
  }
}

export const clockService = new ClockService();
