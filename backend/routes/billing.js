const router = require("express").Router();
const Razorpay = require("razorpay");
const crypto = require("crypto");

const { protect } = require("../middleware/auth");
const Subscription = require("../models/Subscription");

// ------------------------------------------------------
// Razorpay client
// ------------------------------------------------------
const getRazorpay = () => {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;

  if (!keyId || !keySecret) {
    throw new Error("Razorpay API keys are not configured.");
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
// Subscription plans
// The plan IDs must match the plans in Razorpay Dashboard.
// Amounts are in paise (₹149 = 14900 paise).
// ------------------------------------------------------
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

// Only an active subscription grants access in this implementation.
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

const getUserId = (req) => String(req.user?.id || req.user?._id || "");

const convertDate = (timestamp) => {
  if (timestamp === null || timestamp === undefined) return null;

  const value = Number(timestamp);
  if (!Number.isFinite(value) || value <= 0) return null;

  return new Date(value * 1000);
};

// Fetch the subscription's latest status directly from Razorpay.
const syncSubscriptionStatus = async (client, subscription) => {
  if (!subscription?.razorpaySubscriptionId) {
    throw new Error("Razorpay subscription ID is missing.");
  }

  const remoteSubscription = await client.subscriptions.fetch(
    subscription.razorpaySubscriptionId
  );

  if (remoteSubscription.id !== subscription.razorpaySubscriptionId) {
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
  subscription.currentStart = convertDate(remoteSubscription.current_start);
  subscription.currentEnd = convertDate(remoteSubscription.current_end);

  await subscription.save();
  return remoteSubscription;
};

// ------------------------------------------------------
// 1. CREATE SUBSCRIPTION
// POST /api/billing/create-subscription
// ------------------------------------------------------
router.post("/create-subscription", protect("learner"), async (req, res) => {
  try {
    const userId = getUserId(req);
    if (!userId) {
      return res.status(401).json({ message: "Please log in again." });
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
        message: "This subscription plan is not configured on the server.",
      });
    }

    const existingActiveSubscription = await Subscription.findOne({
      user: userId,
      status: "active",
    }).select("_id");

    if (existingActiveSubscription) {
      return res.status(409).json({
        message: "You already have an active subscription.",
      });
    }

    const { keyId, client } = getRazorpay();

    const razorpaySubscription = await client.subscriptions.create({
      plan_id: plan.id,
      total_count: plan.totalCount,
      quantity: 1,
      customer_notify: true,
      notes: {
        culturebridgeUserId: userId,
        planKey,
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
      keyId,
      subscriptionId: razorpaySubscription.id,
      planName: plan.name,
      amount: plan.amount,
      currency: "INR",
    });
  } catch (error) {
    console.error("Create subscription error:", error.message);
    return res.status(500).json({
      message: "Unable to create subscription.",
    });
  }
});

// ------------------------------------------------------
// 2. VERIFY CHECKOUT PAYMENT
// POST /api/billing/verify
// ------------------------------------------------------
router.post("/verify", protect("learner"), async (req, res) => {
  try {
    const userId = getUserId(req);
    const {
      razorpay_payment_id: paymentId,
      razorpay_subscription_id: razorpaySubscriptionId,
      razorpay_signature: receivedSignature,
    } = req.body || {};

    if (!userId || !paymentId || !razorpaySubscriptionId || !receivedSignature) {
      return res.status(400).json({
        message: "Payment verification details are incomplete.",
      });
    }

    const { client, keySecret } = getRazorpay();

    // Find the subscription in this user's own database records.
    // Do not trust a subscription ID supplied by the browser by itself.
    const subscription = await Subscription.findOne({
      user: userId,
      razorpaySubscriptionId,
    });

    if (!subscription) {
      return res.status(404).json({
        message: "Subscription not found for this account.",
      });
    }

    // IMPORTANT: Razorpay subscription checkout signature format is:
    // HMAC-SHA256(payment_id + "|" + subscription_id, API key secret)
    // The order of these two IDs matters.
    const expectedSignature = crypto
      .createHmac("sha256", keySecret)
      .update(`${paymentId}|${subscription.razorpaySubscriptionId}`)
      .digest("hex");

    const signature = String(receivedSignature).trim();
    const validHexSignature = /^[a-f0-9]{64}$/i.test(signature);

    const signatureIsValid =
      validHexSignature &&
      crypto.timingSafeEqual(
        Buffer.from(signature, "hex"),
        Buffer.from(expectedSignature, "hex")
      );

    if (!signatureIsValid) {
      return res.status(400).json({
        message:
          "Payment signature verification failed. Check that the backend uses the same Razorpay API key pair that created this subscription.",
      });
    }

    // Signature is valid. Save the payment ID, then ask Razorpay for
    // the current subscription status. A verified signature alone does
    // not mean the subscription is already active.
    subscription.razorpayPaymentId = paymentId;
    subscription.status = "authenticated";
    await subscription.save();

    try {
      await syncSubscriptionStatus(client, subscription);

      const hasAccess = subscription.status === "active";

      return res.status(200).json({
        message: hasAccess
          ? "Subscription is active. Paid modules are unlocked."
          : "Payment signature verified. Razorpay has not marked the subscription active yet. Check the subscription status again shortly.",
        status: subscription.status,
        tier: subscription.tier,
        hasAccess,
      });
    } catch (fetchError) {
      console.error(
        "Razorpay subscription status fetch error:",
        fetchError.message
      );

      return res.status(202).json({
        message:
          "Payment signature verified, but the latest subscription status could not be fetched. Please check again shortly.",
        status: subscription.status,
        hasAccess: false,
      });
    }
  } catch (error) {
    console.error("Payment verification error:", error.message);
    return res.status(500).json({
      message: "Unable to verify payment.",
    });
  }
});

// ------------------------------------------------------
// 3. GET CURRENT USER SUBSCRIPTION
// GET /api/billing/my-subscription
// ------------------------------------------------------
router.get("/my-subscription", protect("learner"), async (req, res) => {
  try {
    const userId = getUserId(req);
    if (!userId) {
      return res.status(401).json({ message: "Please log in again." });
    }

    const subscription = await Subscription.findOne({ user: userId }).sort({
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

    const hasAccess = subscription.status === "active";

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
    console.error("Get subscription error:", error.message);
    return res.status(502).json({
      message:
        "Unable to fetch the latest subscription status from Razorpay. Please try again.",
      hasAccess: false,
    });
  }
});

module.exports = router;
