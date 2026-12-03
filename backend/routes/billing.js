const router = require("express").Router();
const Razorpay = require("razorpay");
const crypto = require("crypto");

const { protect } = require("../middleware/auth");
const Subscription = require("../models/Subscription");

// ------------------------------------------------------
// ENVIRONMENT VARIABLES
// ------------------------------------------------------

const env = (name) => String(process.env[name] || "").trim();

const PLAN_ENV_NAMES = {
  plus_monthly: "RAZORPAY_PLUS_MONTHLY_PLAN_ID",
  plus_yearly: "RAZORPAY_PLUS_YEARLY_PLAN_ID",
  pro_monthly: "RAZORPAY_PRO_MONTHLY_PLAN_ID",
  pro_yearly: "RAZORPAY_PRO_YEARLY_PLAN_ID",
};

// ------------------------------------------------------
// RAZORPAY CLIENT
// ------------------------------------------------------

const getRazorpay = () => {
  const keyId = env("RAZORPAY_KEY_ID");
  const keySecret = env("RAZORPAY_KEY_SECRET");

  const missing = [];

  if (!keyId) missing.push("RAZORPAY_KEY_ID");
  if (!keySecret) missing.push("RAZORPAY_KEY_SECRET");

  if (missing.length) {
    const error = new Error(
      `Missing Razorpay configuration: ${missing.join(", ")}`
    );

    error.statusCode = 503;
    error.code = "RAZORPAY_CONFIG_MISSING";
    error.missingVariables = missing;

    throw error;
  }

  return {
    keyId,
    keySecret,
    client: new Razorpay({
      key_id: keyId,
      key_secret: keySecret,
    }),
  };
};

// ------------------------------------------------------
// SAFE ERROR DETAILS FOR RENDER LOGS
// Never log API key or secret values.
// ------------------------------------------------------

const getSafeErrorDetails = (error) => {
  const root =
    error && typeof error === "object" ? error : {};

  const responseData = root.response?.data || {};

  const apiError =
    root.error && typeof root.error === "object"
      ? root.error
      : {};

  const responseError =
    responseData.error && typeof responseData.error === "object"
      ? responseData.error
      : responseData;

  return {
    name: root.name,
    message:
      root.message ||
      (typeof error === "string" ? error : undefined),
    statusCode:
      root.statusCode ||
      root.status ||
      root.response?.status,
    code:
      apiError.code ||
      responseError.code ||
      root.code,
    description:
      apiError.description ||
      responseError.description ||
      responseError.message ||
      root.description,
    field:
      apiError.field ||
      responseError.field ||
      root.field,
    source:
      apiError.source ||
      responseError.source,
    step:
      apiError.step ||
      responseError.step,
    reason:
      apiError.reason ||
      responseError.reason,
    missingVariables: root.missingVariables,
  };
};

// ------------------------------------------------------
// SUBSCRIPTION PLANS
// Amounts are in paise.
// ₹149 = 14900 paise.
// ------------------------------------------------------

const PLANS = {
  plus_monthly: {
    id: env("RAZORPAY_PLUS_MONTHLY_PLAN_ID"),
    envName: PLAN_ENV_NAMES.plus_monthly,
    name: "CultureBridge Plus Monthly",
    tier: "plus",
    period: "monthly",
    amount: 14900,
    totalCount: 12,
  },

  plus_yearly: {
    id: env("RAZORPAY_PLUS_YEARLY_PLAN_ID"),
    envName: PLAN_ENV_NAMES.plus_yearly,
    name: "CultureBridge Plus Yearly",
    tier: "plus",
    period: "yearly",
    amount: 149900,
    totalCount: 10,
  },

  pro_monthly: {
    id: env("RAZORPAY_PRO_MONTHLY_PLAN_ID"),
    envName: PLAN_ENV_NAMES.pro_monthly,
    name: "CultureBridge Pro Monthly",
    tier: "pro",
    period: "monthly",
    amount: 29900,
    totalCount: 12,
  },

  pro_yearly: {
    id: env("RAZORPAY_PRO_YEARLY_PLAN_ID"),
    envName: PLAN_ENV_NAMES.pro_yearly,
    name: "CultureBridge Pro Yearly",
    tier: "pro",
    period: "yearly",
    amount: 299900,
    totalCount: 10,
  },
};

// ------------------------------------------------------
// SUBSCRIPTION STATUS
// ------------------------------------------------------

const STATUS_MAP = {
  created: "created",
  authenticated: "authenticated",
  active: "active",
  pending: "pending",
  halted: "halted",
  cancelled: "cancelled",
  completed: "completed",
  expired: "expired",
  paused: "pending",
};

// ------------------------------------------------------
// HELPERS
// ------------------------------------------------------

const getUserId = (req) =>
  String(req.user?.id || req.user?._id || "");

const convertDate = (timestamp) => {
  if (timestamp === null || timestamp === undefined) {
    return null;
  }

  const value = Number(timestamp);

  if (!Number.isFinite(value) || value <= 0) {
    return null;
  }

  return new Date(value * 1000);
};

// ------------------------------------------------------
// GET LATEST STATUS FROM RAZORPAY
// ------------------------------------------------------

const syncSubscriptionStatus = async (client, subscription) => {
  if (!subscription?.razorpaySubscriptionId) {
    throw new Error("Razorpay subscription ID is missing.");
  }

  const remoteSubscription = await client.subscriptions.fetch(
    subscription.razorpaySubscriptionId
  );

  if (
    remoteSubscription.id !==
    subscription.razorpaySubscriptionId
  ) {
    throw new Error("Razorpay subscription ID does not match.");
  }

  if (
    remoteSubscription.plan_id &&
    remoteSubscription.plan_id !== subscription.planId
  ) {
    throw new Error("Razorpay plan ID does not match.");
  }

  subscription.status =
    STATUS_MAP[remoteSubscription.status] || "pending";

  subscription.currentStart = convertDate(
    remoteSubscription.current_start
  );

  subscription.currentEnd = convertDate(
    remoteSubscription.current_end
  );

  await subscription.save();

  return remoteSubscription;
};

// ======================================================
// 1. CREATE SUBSCRIPTION
// POST /api/billing/create-subscription
// ======================================================

router.post(
  "/create-subscription",
  protect("learner"),
  async (req, res) => {
    let requestedPlanKey = null;

    try {
      const userId = getUserId(req);

      if (!userId) {
        return res.status(401).json({
          message: "Please log in again.",
        });
      }

      const { planKey } = req.body || {};
      requestedPlanKey = planKey;

      const plan = PLANS[planKey];

      if (!plan) {
        return res.status(400).json({
          message: "Please select a valid subscription plan.",
        });
      }

      if (!plan.id) {
        return res.status(503).json({
          message: "This subscription plan is not configured on the server.",
          missingVariable: plan.envName,
        });
      }

      const existingActiveSubscription =
        await Subscription.findOne({
          user: userId,
          status: "active",
        }).select("_id");

      if (existingActiveSubscription) {
        return res.status(409).json({
          message: "You already have an active subscription.",
        });
      }

      const { keyId, client } = getRazorpay();

      console.log(
        "Creating Razorpay subscription:",
        JSON.stringify({
          userId,
          planKey,
          planId: plan.id,
        })
      );

      const razorpaySubscription =
        await client.subscriptions.create({
          plan_id: plan.id,
          total_count: plan.totalCount,
          quantity: 1,
          customer_notify: true,
          notes: {
            culturebridgeUserId: userId,
            planKey,
          },
        });

      if (!razorpaySubscription?.id) {
        throw new Error(
          "Razorpay did not return a subscription ID."
        );
      }

      await Subscription.create({
        user: userId,
        planId: plan.id,
        planName: plan.name,
        tier: plan.tier,
        billingPeriod: plan.period,
        amount: plan.amount,
        razorpaySubscriptionId: razorpaySubscription.id,
        status: "created",
      });

      return res.status(201).json({
        message: "Subscription created successfully.",
        keyId,
        subscriptionId: razorpaySubscription.id,
        shortUrl: razorpaySubscription.short_url || null,
        planName: plan.name,
        amount: plan.amount,
        currency: "INR",
      });
    } catch (error) {
      const details = getSafeErrorDetails(error);

      console.error(
        "CREATE SUBSCRIPTION FAILED:",
        JSON.stringify({
          planKey: requestedPlanKey,
          ...details,
        })
      );

      const statusCode =
        Number(error?.statusCode) === 503 ? 503 : 500;

      return res.status(statusCode).json({
        message: "Unable to create subscription.",
      });
    }
  }
);

// ======================================================
// 2. VERIFY CHECKOUT PAYMENT
// POST /api/billing/verify
// ======================================================

router.post(
  "/verify",
  protect("learner"),
  async (req, res) => {
    try {
      const userId = getUserId(req);

      const {
        razorpay_payment_id: paymentId,
        razorpay_subscription_id: razorpaySubscriptionId,
        razorpay_signature: receivedSignature,
      } = req.body || {};

      if (
        !userId ||
        !paymentId ||
        !razorpaySubscriptionId ||
        !receivedSignature
      ) {
        return res.status(400).json({
          message: "Payment verification details are incomplete.",
        });
      }

      const { client, keySecret } = getRazorpay();

      const subscription = await Subscription.findOne({
        user: userId,
        razorpaySubscriptionId,
      });

      if (!subscription) {
        return res.status(404).json({
          message: "Subscription not found for this account.",
        });
      }

      const expectedSignature = crypto
        .createHmac("sha256", keySecret)
        .update(
          `${paymentId}|${subscription.razorpaySubscriptionId}`
        )
        .digest("hex");

      const signature = String(receivedSignature)
        .trim()
        .toLowerCase();

      const validHexSignature =
        /^[a-f0-9]{64}$/.test(signature);

      const signatureIsValid =
        validHexSignature &&
        crypto.timingSafeEqual(
          Buffer.from(signature, "hex"),
          Buffer.from(expectedSignature, "hex")
        );

      if (!signatureIsValid) {
        return res.status(400).json({
          message:
            "Payment signature verification failed. Please check your Razorpay API credentials.",
        });
      }

      subscription.razorpayPaymentId = paymentId;
      subscription.status = "authenticated";

      await subscription.save();

      try {
        await syncSubscriptionStatus(client, subscription);

        const hasAccess =
          subscription.status === "active";

        return res.status(200).json({
          message: hasAccess
            ? "Subscription is active. Paid modules are unlocked."
            : "Payment was verified, but Razorpay has not activated the subscription yet.",
          status: subscription.status,
          tier: subscription.tier,
          hasAccess,
        });
      } catch (fetchError) {
        console.error(
          "SUBSCRIPTION STATUS FETCH FAILED:",
          JSON.stringify(
            getSafeErrorDetails(fetchError)
          )
        );

        return res.status(202).json({
          message:
            "Payment was verified. The latest subscription status could not be fetched yet.",
          status: subscription.status,
          hasAccess: false,
        });
      }
    } catch (error) {
      console.error(
        "PAYMENT VERIFICATION FAILED:",
        JSON.stringify(getSafeErrorDetails(error))
      );

      return res.status(500).json({
        message: "Unable to verify payment.",
      });
    }
  }
);

// ======================================================
// 3. GET CURRENT USER SUBSCRIPTION
// GET /api/billing/my-subscription
// ======================================================

router.get(
  "/my-subscription",
  protect("learner"),
  async (req, res) => {
    try {
      const userId = getUserId(req);

      if (!userId) {
        return res.status(401).json({
          message: "Please log in again.",
        });
      }

      const subscription = await Subscription.findOne({
        user: userId,
      }).sort({
        createdAt: -1,
      });

      if (!subscription) {
        return res.status(404).json({
          message: "No subscription found.",
          hasAccess: false,
        });
      }

      const { client } = getRazorpay();

      await syncSubscriptionStatus(client, subscription);

      const hasAccess =
        subscription.status === "active";

      return res.status(200).json({
        message: "Subscription status fetched successfully.",
        subscription: {
          planName: subscription.planName,
          tier: subscription.tier,
          billingPeriod: subscription.billingPeriod,
          amount: subscription.amount,
          status: subscription.status,
          currentStart: subscription.currentStart,
          currentEnd: subscription.currentEnd,
        },
        hasAccess,
      });
    } catch (error) {
      console.error(
        "GET SUBSCRIPTION FAILED:",
        JSON.stringify(getSafeErrorDetails(error))
      );

      return res.status(502).json({
        message:
          "Unable to fetch the latest subscription status from Razorpay.",
        hasAccess: false,
      });
    }
  }
);

module.exports = router;