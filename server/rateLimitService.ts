import type {
    Store,
    IncrementResponse
} from "express-rate-limit"

import db from "./db";
import { RateLimitEntryModel } from "./models/rateLimitEntry";

class RateLimitService implements Store {
    #defaultTotalHits: number = 1;

    async increment(key: string): Promise<IncrementResponse> {
        try {
            await db.connect();

            const existingRateLimitEntry = await RateLimitEntryModel.findOne({ key: key }).exec();

            if (!existingRateLimitEntry) {
                return this.createRateLimitEntry(key);
            }

            const now = new Date();
            if (now > existingRateLimitEntry.reset_time_utc) {
                const resetTime = this.getResetTime();

                await existingRateLimitEntry.updateOne({
                    total_hits: this.#defaultTotalHits,
                    reset_time_utc: resetTime,
                });

                return {
                    totalHits: this.#defaultTotalHits,
                    resetTime
                }
            }

            const newTotalHits = existingRateLimitEntry.total_hits + 1;
            await existingRateLimitEntry.updateOne({
                total_hits: newTotalHits,
            });

            return {
                totalHits: newTotalHits,
                resetTime: existingRateLimitEntry.reset_time_utc,
            }
        } catch {
            return this.getDefaultIncrementResponse();
        }
    }

    async decrement(key: string): Promise<void> {
        try {
            await db.connect();

            const existingRateLimitEntry = await RateLimitEntryModel.findOne({ key: key }).exec();
            if (!existingRateLimitEntry) {
                return;
            }

            const newTotalHits = existingRateLimitEntry.total_hits - 1;
            await existingRateLimitEntry.updateOne({
                total_hits: newTotalHits,
            });
        } catch {
            return;
        }
    }

    async resetKey(key: string): Promise<void> {
        try {
            await db.connect();

            await RateLimitEntryModel.deleteOne({ key: key }).exec();
        } catch {
            return;
        }
    }
   
    private getDefaultIncrementResponse(): IncrementResponse {
        return {
            totalHits: 1,
            resetTime: this.getResetTime(),
        };
    }

    private getResetTime(): Date {
        // 15 minutes from now.
        return new Date(Date.now() + 15 * 60 * 1000);
    }

    private async createRateLimitEntry(key: string): Promise<IncrementResponse> {
        const resetTime = this.getResetTime();

        const newRateLimitEntry = new RateLimitEntryModel({
            key: key,
            total_hits: this.#defaultTotalHits,
            reset_time_utc: resetTime,
        });

        await newRateLimitEntry.save();

        return {
            totalHits: this.#defaultTotalHits,
            resetTime,
        };
    }
}

export default RateLimitService;