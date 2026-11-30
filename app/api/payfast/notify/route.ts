import "server-only";

import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getPayfastConfig } from "@/lib/payfast/config";
import {
  generatePayfastSignatureFromParameterString,
  verifyPayfastSignature
} from "@/lib/payfast/signature";

const PAYFAST_IP_RANGES = [
  { base: "197.97.145.144", prefix: 28 },
  { base: "41.74.179.192", prefix: 27 },
  { base: "102.216.36.0", prefix: 28 },
  { base: "102.216.36.128", prefix: 28 },
  { base: "144.126.193.139", prefix: 32 }
];

function ipv4ToNumber(ip: string): number | null {
  const parts = ip.split(".");

  if (parts.length !== 4) {
    return null;
  }

  const numbers = parts.map(Number);

  if (
    numbers.some(
      (part) =>
        !Number.isInteger(part) ||
        part < 0 ||
        part > 255
    )
  ) {
    return null;
  }

  return (
    ((numbers[0] << 24) >>> 0) +
    ((numbers[1] << 16) >>> 0) +
    ((numbers[2] << 8) >>> 0) +
    (numbers[3] >>> 0)
  ) >>> 0;
}

function isIpInCidr(
  ip: string,
  base: string,
  prefix: number
): boolean {
  const ipNumber = ipv4ToNumber(ip);
  const baseNumber = ipv4ToNumber(base);

  if (
    ipNumber === null ||
    baseNumber === null
  ) {
    return false;
  }

  if (prefix === 32) {
    return ipNumber === baseNumber;
  }

  const mask =
    (0xffffffff << (32 - prefix)) >>> 0;

  return (
    (ipNumber & mask) ===
    (baseNumber & mask)
  );
}

function isValidPayfastIp(ip: string): boolean {
  return PAYFAST_IP_RANGES.some(
    ({ base, prefix }) =>
      isIpInCidr(ip, base, prefix)
  );
}

function getRequestIp(
  request: NextRequest
): string | null {
  // Vercel sets X-Real-IP at its ingress. Prefer it over the
  // forwarding chain, which can contain multiple proxy entries.
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;

  const forwardedFor = request.headers.get("x-forwarded-for");
  if (!forwardedFor) return null;

  const entries = forwardedFor.split(",").map((entry) => entry.trim());
  if (entries.length !== 1 || !entries[0]) return null;
  return entries[0];
}


function buildItNParameterString(
  data: Record<string, string>
): string {
  const entries = Object.entries(data);

  const signatureIndex = entries.findIndex(
    ([key]) => key === "signature"
  );

  const signedEntries =
    signatureIndex >= 0
      ? entries.slice(0, signatureIndex)
      : entries;

  return signedEntries
    .map(
      ([key, value]) =>
        `${key}=${encodeURIComponent(value.trim())
          .replace(/%20/g, "+")
          .replace(/[!'()*~]/g, (character) =>
            `%${character
              .charCodeAt(0)
              .toString(16)
              .toUpperCase()}`
          )}`
    )
    .join("&");
}

async function readBoundedBody(request: NextRequest): Promise<string> {
  const maxBytes = 64 * 1024;
  const contentLength = Number(request.headers.get("content-length") ?? "0");
  if (Number.isFinite(contentLength) && contentLength > maxBytes) {
    throw new Error("ITN request body is too large.");
  }

  const reader = request.body?.getReader();
  if (!reader) throw new Error("ITN request body is missing.");

  const decoder = new TextDecoder();
  let totalBytes = 0;
  let body = "";

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      totalBytes += value.byteLength;
      if (totalBytes > maxBytes) {
        await reader.cancel();
        throw new Error("ITN request body is too large.");
      }
      body += decoder.decode(value, { stream: true });
    }
    body += decoder.decode();
  } finally {
    reader.releaseLock();
  }

  return body;
}

function parseAmountCents(value: string | number): number | null {
  const normalized = String(value).trim();
  if (!/^\d{1,10}(?:\.\d{1,2})?$/.test(normalized)) return null;
  const [whole, fraction = ""] = normalized.split(".");
  const cents = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
  return Number.isSafeInteger(cents) ? cents : null;
}

async function validateWithPayfast(
  parameterString: string
): Promise<boolean> {
  const config = getPayfastConfig();

  const validationUrl = config.sandbox
    ? "https://sandbox.payfast.co.za/eng/query/validate"
    : "https://www.payfast.co.za/eng/query/validate";

  const response = await fetch(
    validationUrl,
    {
      method: "POST",
      headers: {
        "Content-Type":
          "application/x-www-form-urlencoded"
      },
      body: parameterString,
      cache: "no-store",
      signal: AbortSignal.timeout(10_000)
    }
  );

  if (!response.ok) {
    return false;
  }

  const result = (
    await response.text()
  ).trim();

  return result === "VALID";
}

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(
  request: NextRequest
) {
  /*
   * PayFast expects the notify URL to respond with HTTP 200.
   * We still return non-200 for invalid/untrusted notifications
   * so they can be investigated rather than treated as successful.
   */

  try {
    const contentType = request.headers.get("content-type")?.split(";")[0].trim().toLowerCase();
    if (contentType !== "application/x-www-form-urlencoded") {
      return new NextResponse("Unsupported content type", { status: 415 });
    }

    const rawBody = await readBoundedBody(request);

    if (!rawBody) {
      return new NextResponse(
        "Empty notification",
        { status: 400 }
      );
    }

    const params = new URLSearchParams(
      rawBody
    );

    const data: Record<string, string> = {};

    for (const [key, value] of params.entries()) {
      if (Object.prototype.hasOwnProperty.call(data, key)) {
        return new NextResponse("Duplicate ITN parameter", { status: 400 });
      }
      if (key.length > 100 || value.length > 4096) {
        return new NextResponse("ITN parameter is too long", { status: 400 });
      }
      data[key] = value;
    }

    if (Object.keys(data).length > 100) {
      return new NextResponse("Too many ITN parameters", { status: 400 });
    }

    const suppliedSignature =
      data.signature;

    if (!suppliedSignature) {
      return new NextResponse(
        "Missing signature",
        { status: 400 }
      );
    }

    /*
     * ---------------------------------------------------------
     * 1. Verify request came from PayFast infrastructure
     * ---------------------------------------------------------
     */

    const requestIp =
      getRequestIp(request);

    if (
      !requestIp ||
      !isValidPayfastIp(requestIp)
    ) {
      console.error(
        "PayFast ITN rejected: invalid source IP",
        {
          requestIp
        }
      );

      return new NextResponse(
        "Invalid source",
        { status: 403 }
      );
    }

    /*
     * ---------------------------------------------------------
     * 2. Verify merchant ID
     * ---------------------------------------------------------
     */

    const config = getPayfastConfig();

    if (
      data.merchant_id !==
      config.merchantId
    ) {
      return new NextResponse(
        "Invalid merchant",
        { status: 400 }
      );
    }

    /*
     * ---------------------------------------------------------
     * 3. Verify ITN signature
     * ---------------------------------------------------------
     *
     * PayFast's ITN signature is calculated from the
     * notification variables, excluding "signature",
     * in the order received, followed by the passphrase.
     */

    const parameterString =
      buildItNParameterString(data);

    const expectedSignature =
  generatePayfastSignatureFromParameterString(
    parameterString,
    config.passphrase
  );

    if (!verifyPayfastSignature(expectedSignature, suppliedSignature)) {
      console.error(
        "PayFast ITN rejected: invalid signature"
      );

      return new NextResponse(
        "Invalid signature",
        { status: 400 }
      );
    }

    /*
     * ---------------------------------------------------------
     * 4. Validate required payment fields
     * ---------------------------------------------------------
     */

    const paymentId =
      data.m_payment_id;

    const payfastPaymentId =
      data.pf_payment_id;

    const paymentStatus =
      data.payment_status;

    const amountGrossCents = data.amount_gross
      ? parseAmountCents(data.amount_gross)
      : null;
    const amountGross = amountGrossCents === null
      ? Number.NaN
      : amountGrossCents / 100;

    if (
      !paymentId ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(paymentId) ||
      !payfastPaymentId ||
      !/^[A-Za-z0-9_-]{1,64}$/.test(payfastPaymentId) ||
      !["COMPLETE", "CANCELLED"].includes(paymentStatus) ||
      amountGrossCents === null
    ) {
      return new NextResponse(
        "Invalid payment notification",
        { status: 400 }
      );
    }

    /*
     * ---------------------------------------------------------
     * 5. Load our payment
     * ---------------------------------------------------------
     */

    const supabase =
      createAdminClient();

    const {
      data: payment,
      error: paymentError
    } = await supabase
      .from("payments")
      .select(
        `
          id,
          booking_id,
          customer_id,
          provider_id,
          amount,
          currency,
          status,
          payfast_payment_id
        `
      )
      .eq("id", paymentId)
      .single();

    if (
      paymentError ||
      !payment
    ) {
      console.error(
        "PayFast ITN rejected: payment not found",
        {
          paymentId,
          paymentError
        }
      );

      return new NextResponse(
        "Payment not found",
        { status: 404 }
      );
    }

    /*
     * ---------------------------------------------------------
     * 6. Verify currency, amount and transaction consistency
     * ---------------------------------------------------------
     */

    if (payment.currency !== "ZAR") {
      console.error("PayFast ITN rejected: unsupported payment currency", {
        paymentId,
        currency: payment.currency
      });
      return new NextResponse("Unsupported payment currency", { status: 400 });
    }

    const expectedAmountCents = parseAmountCents(payment.amount);
    if (
      expectedAmountCents === null ||
      Math.abs(expectedAmountCents - amountGrossCents) > 1
    ) {
      console.error(
        "PayFast ITN rejected: amount mismatch",
        {
          paymentId,
          expectedAmount: payment.amount,
          amountGross
        }
      );

      return new NextResponse(
        "Amount mismatch",
        { status: 400 }
      );
    }

    const existingPayfastId = payment.payfast_payment_id;
    if (
      existingPayfastId &&
      existingPayfastId !== payfastPaymentId &&
      payment.status !== "failed"
    ) {
      console.error("PayFast ITN rejected: transaction reference mismatch", {
        paymentId,
        existingPayfastId,
        receivedPayfastId: payfastPaymentId,
        paymentStatus: payment.status
      });
      return new NextResponse("Payment ID mismatch", { status: 400 });
    }

    /*
     * ---------------------------------------------------------
     * 7. Ask PayFast to validate the notification
     * ---------------------------------------------------------
     */

    const serverValidation =
      await validateWithPayfast(
        parameterString
      );

    if (!serverValidation) {
      console.error(
        "PayFast ITN rejected: PayFast validation failed",
        {
          paymentId
        }
      );

      return new NextResponse(
        "PayFast validation failed",
        { status: 400 }
      );
    }

    /*
     * ---------------------------------------------------------
     * 8. Handle duplicate ITNs safely
     * ---------------------------------------------------------
     */

    if (
      payment.status === "paid"
    ) {
      /*
       * The same ITN can be delivered more than once.
       * If the payment is already paid, do not attempt
       * paid -> paid because that is not a valid state
       * transition.
       */

      if (
        payment.payfast_payment_id &&
        payment.payfast_payment_id !==
          payfastPaymentId
      ) {
        console.error(
          "PayFast ITN rejected: PayFast payment ID mismatch",
          {
            paymentId,
            existing:
              payment.payfast_payment_id,
            received:
              payfastPaymentId
          }
        );

        return new NextResponse(
          "Payment ID mismatch",
          { status: 400 }
        );
      }

      // Retry any unfinished post-payment work even when the payment is already paid.
      const { processPaymentOutbox } = await import("@/lib/payment-outbox");
      try {
        await processPaymentOutbox(payment.id);
      } catch (outboxError) {
        console.error("Duplicate ITN could not finish payment outbox work", {
          paymentId: payment.id,
          error: outboxError,
        });
        return new NextResponse("Payment confirmed; follow-up processing will retry", { status: 500 });
      }

      return new NextResponse("OK", { status: 200 });
    }

    /*
     * ---------------------------------------------------------
     * 9. Only eligible payment states can become paid
     * ---------------------------------------------------------
     */

    if (paymentStatus === "COMPLETE" &&
      !["pending", "failed", "processing"].includes(payment.status)
    ) {
      console.error("PayFast ITN rejected: payment state cannot accept completion", {
        paymentId,
        paymentStatus: payment.status
      });
      return new NextResponse("Invalid payment state", { status: 409 });
    }

    if (
      paymentStatus !== "COMPLETE"
    ) {
      /*
       * PayFast can send CANCELLED notifications.
       * We do not mark a payment as paid for those.
       */

      if (
        paymentStatus === "CANCELLED"
      ) {
        if (
          payment.status === "pending" ||
          payment.status === "processing"
        ) {
          const {
            error: transitionError
          } = await supabase.rpc(
            "transition_payment",
            
            {
              p_payment_id: payment.id,
              p_new_status: "cancelled",
              p_payfast_reference: payfastPaymentId,
              p_payload: {
                reason: "PayFast payment cancelled",
                payfast_payment_id: payfastPaymentId,
                payment_status: paymentStatus
              }
            }
          );

          if (transitionError) {
            console.error(
              "Failed to cancel PayFast payment",
              transitionError
            );

            return new NextResponse(
              "Payment update failed",
              { status: 500 }
            );
          }
        }
      }

      return new NextResponse(
        "OK",
        { status: 200 }
      );
    }

    /*
     * ---------------------------------------------------------
     * 10. Store PayFast transaction information
     * ---------------------------------------------------------
     */

    const {
      error: paymentUpdateError
    } = await supabase
      .from("payments")
      .update({
      payfast_payment_id: payfastPaymentId,
      payfast_reference: payfastPaymentId,
      metadata: {
          payfast: {
            merchant_id:
              data.merchant_id,
            pf_payment_id:
              payfastPaymentId,
            payment_status:
              paymentStatus,
            amount_gross:
              data.amount_gross,
            amount_fee:
              data.amount_fee ?? null,
            amount_net:
              data.amount_net ?? null,
            received_at:
              new Date().toISOString()
          }
        }
      })
      .eq("id", payment.id);

    if (paymentUpdateError) {
      console.error(
        "Failed to store PayFast payment information",
        paymentUpdateError
      );

      return new NextResponse(
        "Payment update failed",
        { status: 500 }
      );
    }

    /*
     * ---------------------------------------------------------
     * 11. pending -> processing
     * ---------------------------------------------------------
     */

    if (
      payment.status === "pending" ||
      payment.status === "failed"
    ) {
      
    const {
      error: processingError
    } = await supabase.rpc(
      "transition_payment",
      {
        p_payment_id: payment.id,
        p_new_status: "processing",
        p_payfast_reference: payfastPaymentId,
        p_payload: {
          reason: "PayFast payment notification received",
          payfast_payment_id: payfastPaymentId
        }
      }
    );

      if (processingError) {
        console.error(
          "Failed to transition payment to processing",
          processingError
        );

        return new NextResponse(
          "Payment transition failed",
          { status: 500 }
        );
      }
    }

    /*
     * ---------------------------------------------------------
     * 12. processing -> paid
     * ---------------------------------------------------------
     */

    
    const {
      error: paidError
    } = await supabase.rpc(
      "transition_payment",
      {
        p_payment_id: payment.id,
        p_new_status: "paid",
        p_payfast_reference: payfastPaymentId,
        p_payload: {
          reason: "PayFast payment confirmed",
          payfast_payment_id: payfastPaymentId,
          amount_gross: data.amount_gross,
          amount_fee: data.amount_fee ?? null,
          amount_net: data.amount_net ?? null
        }
      }
    );

    if (paidError) {
      console.error(
        "Failed to transition payment to paid",
        paidError
      );

      return new NextResponse(
        "Payment confirmation failed",
        { status: 500 }
      );
    }

    /*
     * The database trigger creates a durable outbox item in the same
     * transaction that changes payment status to paid.
     */
    const { processPaymentOutbox } = await import("@/lib/payment-outbox");
    try {
      await processPaymentOutbox(payment.id);
    } catch (outboxError) {
      console.error("Payment is confirmed but outbox processing needs retry", {
        paymentId: payment.id,
        error: outboxError,
      });
      return new NextResponse("Payment confirmed; follow-up processing will retry", { status: 500 });
    }

    console.log("PayFast ITN processed successfully", {
      paymentId: payment.id,
      bookingId: payment.booking_id,
      payfastPaymentId,
      amountGross,
    });
    return new NextResponse("OK", { status: 200 });
  } catch (error) {
    console.error(
      "PayFast ITN processing error",
      error
    );

    return new NextResponse(
      "Internal server error",
      { status: 500 }
    );
  }
}