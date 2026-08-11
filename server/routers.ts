import { COOKIE_NAME } from "../shared/const.js";
import { z } from "zod";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, router } from "./_core/trpc";
import { getLiveTransitSnapshot, getLiveTransitSnapshots, PORTAL_ROUTE_CODES } from "./transit";
import * as db from "./db";

export const appRouter = router({
  // if you need to use socket.io, read and register route in server/_core/index.ts, all api should start with '/api/' so that the gateway can route correctly
  system: systemRouter,
  auth: router({
    me: publicProcedure.query((opts) => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),
  transit: router({
    live: publicProcedure
      .input(z.object({ routeCode: z.enum(PORTAL_ROUTE_CODES) }))
      .query(({ input }) => getLiveTransitSnapshot(input.routeCode)),
    liveBatch: publicProcedure
      .input(z.object({ routeCodes: z.array(z.enum(PORTAL_ROUTE_CODES)).min(1).max(PORTAL_ROUTE_CODES.length) }))
      .query(({ input }) => getLiveTransitSnapshots(input.routeCodes)),
  }),
  remoteAlerts: router({
    register: publicProcedure.input(z.object({ deviceToken: z.string().min(40).max(255), favoriteStopIds: z.array(z.string().min(1).max(160)).max(40), alertRadiusMeters: z.union([z.literal(500), z.literal(1000)]) })).mutation(async ({ input }) => { await db.upsertRemoteAlertSubscription(input); return { ok: true } as const; }),
  }),

  // TODO: add feature routers here, e.g.
  // todo: router({
  //   list: protectedProcedure.query(({ ctx }) =>
  //     db.getUserTodos(ctx.user.id)
  //   ),
  // }),
});

export type AppRouter = typeof appRouter;
