const router = require("express").Router();
const Razorpay = require("razorpay");
const crypto = require("crypto");

const { protect } = require("../middleware/auth");
const Subscription = require("../models/Subscription");

// Initialize Razorpay
const getRazorpay = () => {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;

  if (!keyId || !keySecret) {
    throw new Error("Razorpay API keys are not configured.");
  }

  return {
    keyId,
    client: new Razorpay({
      key_id: keyId,
      key_secret: keySecret,
    }),
  };
};

// Subscription plans
const PLANS = {
  plus_monthly: {
    id: process.env.RAZORPAY_PLUS_MONTHLY_PLAN_ID,
    name: "CultureBridge Plus Monthly",
    tier: "plus",
    period: "monthly",
    amount: 14900,
    totalCount: 12,
  },

  plus_yearly: {
    id: process.env.RAZORPAY_PLUS_YEARLY_PLAN_ID,
    name: "CultureBridge Plus Yearly",
    tier: "plus",
    period: "yearly",
    amount: 149900,
    totalCount: 10,
  },

  pro_monthly: {
    id: process.env.RAZORPAY_PRO_MONTHLY_PLAN_ID,
    name: "CultureBridge Pro Monthly",
    tier: "pro",
    period: "monthly",
    amount: 29900,
    totalCount: 12,
  },

  pro_yearly: {
    id: process.env.RAZORPAY_PRO_YEARLY_PLAN_ID,
    name: "CultureBridge Pro Yearly",
    tier: "pro",
    period: "yearly",
    amount: 299900,
    totalCount: 10,
  },
};

// Convert Razorpay status into our database status.
// Only "active" will grant paid access.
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

// Convert Razorpay timestamp into JavaScript Date
const convertDate = (timestamp) => {
  if (!timestamp) return null;

  const value = Number(timestamp);

  if (!Number.isFinite(value) || value <= 0) {
    return null;
  }

  return new Date(value * 1000);
};

// Fetch latest status directly from Razorpay and update MongoDB
const syncSubscriptionStatus = async (client, subscription) => {
  const razorpaySubscription =
    await client.subscriptions.fetch(
      subscription.razorpaySubscriptionId
    );

  // Make sure Razorpay returned the expected subscription
  if (
    razorpaySubscription.id !==
    subscription.razorpaySubscriptionId
  ) {
    throw new Error("Razorpay subscription ID does not match.");
  }

  // Make sure the subscription belongs to the expected plan
  if (
    razorpaySubscription.plan_id &&
    razorpaySubscription.plan_id !== subscription.planId
  ) {
    throw new Error("Razorpay plan ID does not match.");
  }

  subscription.status =
    STATUS_MAP[razorpaySubscription.status] || "pending";

  subscription.currentStart = convertDate(
    razorpaySubscription.current_start
  );

  subscription.currentEnd = convertDate(
    razorpaySubscription.current_end
  );

  await subscription.save();

  return razorpaySubscription;
};

// ======================================================
// 1. CREATE SUBSCRIPTION
// POST /api/billing/create-subscription
// ======================================================

router.post(
  "/create-subscription",
  protect("learner"),
  async (req, res) => {
    try {
      const userId = String(req.user?.id || "");

      if (!userId) {
        return res.status(401).json({
          message: "Please log in again.",
        });
      }

      const { planKey } = req.body || {};
      const plan = PLANS[planKey];

      if (!plan) {
        return res.status(400).json({
          message: "Please select a valid subscription plan.",
        });
      }

      if (!plan.id) {
        return res.status(503).json({
          message: "This subscription plan is not configured.",
        });
      }

      const existing = await Subscription.findOne({
        user: userId,
        status: "active",
      });

      if (existing) {
        return res.status(409).json({
          message: "You already have an active subscription.",
        });
      }

      const { keyId, client } = getRazorpay();

      const razorpaySubscription =
        await client.subscriptions.create({
          plan_id: plan.id,
          total_count: plan.totalCount,
          quantity: 1,
          customer_notify: true,
          notes: {
            culturebridgeUserId: userId,
            planKey: planKey,
          },
        });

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
        keyId: keyId,
        subscriptionId: razorpaySubscription.id,
        planName: plan.name,
        amount: plan.amount,
        currency: "INR",
      });
    } catch (error) {
      console.error("Create subscription error:", error);

      return res.status(500).json({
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
      const userId = String(req.user?.id || "");

      const {
        razorpay_payment_id,
        razorpay_subscription_id,
        razorpay_signature,
      } = req.body || {};

      if (
        !userId ||
        !razorpay_payment_id ||
        !razorpay_subscription_id ||
        !razorpay_signature
      ) {
        return res.status(400).json({
          message: "Payment verification details are incomplete.",
        });
      }

      const { client } = getRazorpay();

      // Find this user's subscription
      const subscription = await Subscription.findOne({
        user: userId,
        razorpaySubscriptionId: razorpay_subscription_id,
      });

      if (!subscription) {
        return res.status(404).json({
          message: "Subscription not found.",
        });
      }

      const secret = process.env.RAZORPAY_KEY_SECRET;

      // Verify Razorpay checkout signature
      const expectedSignature = crypto
        .createHmac("sha256", secret)
        .update(
          `${razorpay_subscription_id}|${razorpay_payment_id}`
        )
        .digest("hex");

      const signatureIsValid =
        /^[a-f0-9]{64}$/i.test(String(razorpay_signature)) &&
        crypto.timingSafeEqual(
          Buffer.from(String(razorpay_signature), "hex"),
          Buffer.from(expectedSignature, "hex")
        );

      if (!signatureIsValid) {
        return res.status(400).json({
          message: "Payment signature verification failed.",
        });
      }

      // Save verified checkout details.
      // This does NOT itself grant paid access.
      subscription.razorpayPaymentId = razorpay_payment_id;
      subscription.status = "authenticated";

      await subscription.save();

      // Ask Razorpay for the actual subscription status
      try {
        const remoteSubscription =
          await syncSubscriptionStatus(client, subscription);

        const hasAccess =
          subscription.status === "active";

        return res.status(200).json({
          message: hasAccess
            ? "Subscription is active."
            : "Payment signature verified. Subscription is not active yet.",

          status: subscription.status,
          tier: subscription.tier,
          hasAccess: hasAccess,
        });
      } catch (fetchError) {
        console.error(
          "Razorpay subscription status fetch error:",
          fetchError
        );

        return res.status(202).json({
          message:
            "Payment signature verified. Please check subscription status again shortly.",
          status: subscription.status,
          hasAccess: false,
        });
      }
    } catch (error) {
      console.error("Payment verification error:", error);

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
      const userId = String(req.user?.id || "");

      if (!userId) {
        return res.status(401).json({
          message: "Please log in again.",
        });
      }

      const subscription = await Subscription.findOne({
        user: userId,
      }).sort({ createdAt: -1 });

      if (!subscription) {
        return res.status(404).json({
          message: "No subscription found.",
          hasAccess: false,
        });
      }

      const { client } = getRazorpay();

      // Refresh the status directly from Razorpay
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

        hasAccess: hasAccess,
      });
    } catch (error) {
      console.error("Get subscription error:", error);

      return res.status(502).json({
        message:
          "Unable to fetch the latest subscription status from Razorpay. Please try again.",
        hasAccess: false,
      });
    }
  }
);

module.exports = router;