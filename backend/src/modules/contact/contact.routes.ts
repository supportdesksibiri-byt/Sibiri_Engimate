import { Router } from "express";
import { ContactMessage } from "#db";
import { contactSchema } from "#shared";
import { asyncHandler } from "../../lib/asyncHandler";
import { ok } from "../../lib/response";
import { contactLimiter } from "../../middleware/rateLimit";
import { validate } from "../../middleware/validate";

export const contactRouter = Router();

// F-12: replaces the missing /api/contact endpoint in GyaanMate.
contactRouter.post(
  "/",
  contactLimiter,
  validate({ body: contactSchema }),
  asyncHandler(async (req, res) => {
    const { website, name, email, message } = req.body;
    // Honeypot hit: pretend success, store as spam so bots learn nothing.
    await ContactMessage.create({
      name,
      email,
      message,
      ip: req.ip,
      status: website ? "spam" : "new",
    });
    ok(res, { received: true });
  }),
);
