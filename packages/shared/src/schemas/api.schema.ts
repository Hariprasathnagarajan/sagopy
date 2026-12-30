import { z } from "zod";

export const ApiMetaSchema = z.object({
  cached: z.boolean().default(false),
  cacheSource: z.enum(["memory", "redis", "none"]).default("none"),
  provider: z
    .enum(["jiosaavn-direct", "saavn-dev", "jiosaavn", "ytmusic", "dual"])
    .optional(),
  tookMs: z.number().nonnegative().optional(),
});
export type ApiMeta = z.infer<typeof ApiMetaSchema>;

export const ApiErrorBodySchema = z.object({
  success: z.literal(false),
  error: z.object({
    code: z.string(),
    message: z.string(),
    details: z.unknown().optional(),
  }),
});
export type ApiErrorBody = z.infer<typeof ApiErrorBodySchema>;

export interface ApiSuccessBody<T> {
  success: true;
  data: T;
  meta?: ApiMeta;
}

export type ApiResponse<T> = ApiSuccessBody<T> | ApiErrorBody;

export function createApiResponseSchema<T extends z.ZodTypeAny>(dataSchema: T) {
  return z.discriminatedUnion("success", [
    z.object({
      success: z.literal(true),
      data: dataSchema,
      meta: ApiMetaSchema.optional(),
    }),
    ApiErrorBodySchema,
  ]);
}
