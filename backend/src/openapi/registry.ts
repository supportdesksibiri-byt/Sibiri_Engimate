import {
  extendZodWithOpenApi,
  OpenAPIRegistry,
  OpenApiGeneratorV31,
} from "@asteasolutions/zod-to-openapi";
import { z } from "zod";
import {
  contactSchema,
  forgotSchema,
  googleRegisterSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
  verifyOtpSchema,
  verifyResetSchema,
} from "#shared";

extendZodWithOpenApi(z);

const registry = new OpenAPIRegistry();
registry.registerComponent("securitySchemes", "bearerAuth", {
  type: "http",
  scheme: "bearer",
  bearerFormat: "JWT",
});

const json = (schema: z.ZodType) => ({ content: { "application/json": { schema } } });
const post = (path: string, summary: string, schema: z.ZodType, tag: string) =>
  registry.registerPath({
    method: "post",
    path,
    summary,
    tags: [tag],
    request: { body: json(schema) },
    responses: {
      200: { description: "OK" },
      400: { description: "Validation error" },
      429: { description: "Rate limited" },
    },
  });

post("/api/v1/auth/register", "Create account and send email OTP", registerSchema, "auth");
post("/api/v1/auth/verify", "Verify email OTP", verifyOtpSchema, "auth");
post("/api/v1/auth/login", "Login", loginSchema, "auth");
post("/api/v1/auth/forgot", "Request password reset code", forgotSchema, "auth");
post(
  "/api/v1/auth/verify-reset",
  "Verify reset code, returns reset token",
  verifyResetSchema,
  "auth",
);
post("/api/v1/auth/reset", "Set a new password with reset token", resetPasswordSchema, "auth");
post(
  "/api/v1/auth/google/register",
  "Finish student registration with a verified Google profile",
  googleRegisterSchema,
  "auth",
);
post("/api/v1/contact", "Send a contact message", contactSchema, "public");

export const buildOpenApi = () =>
  new OpenApiGeneratorV31(registry.definitions).generateDocument({
    openapi: "3.1.0",
    info: {
      title: "EngiMeet API",
      version: "0.1.0",
      description: "REST API for the EngiMeet platform",
    },
    servers: [{ url: "/" }],
  });
