"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Check, Crown, Sparkles, ShieldCheck, Loader2 } from "lucide-react";
import { post } from "@/lib/api";

declare global {
  interface Window {
    Razorpay: any;
  }
}

type PlanKey =
  | "plus_monthly"
  | "plus_yearly"
  | "pro_monthly"
  | "pro_yearly";

const plans = [
  {
    name: "Free",
    description: "Start learning with essential features.",
    monthly: 0,
    yearly: 0,
    features: [
      "Access to free workshops",
      "Basic learning dashboard",
      "Learning progress tracking",
      "Basic account support",
    ],
    popular: false,
  },
  {
    name: "Plus",
    description: "Unlock more learning opportunities.",
    monthly: 149,
    yearly: 1499,
    features: [
      "Everything in Free",
      "Access to Plus modules",
      "More learning resources",
      "Advanced workshop access",
      "Priority learning support",
    ],
    popular: true,
  },
  {
    name: "Pro",
    description: "Get the complete learning experience.",
    monthly: 299,
    yearly: 2999,
    features: [
      "Everything in Plus",
      "Access to Pro modules",
      "Advanced learning resources",
      "Premium workshop access",
      "Priority support",
    ],
    popular: false,
  },
];

async function loadRazorpayScript(): Promise<boolean> {
  if (typeof window === "undefined") return false;

  if (window.Razorpay) return true;

  return new Promise((resolve) => {
    const existingScript = document.querySelector(
      'script[src="https://checkout.razorpay.com/v1/checkout.js"]'
    );

    if (existingScript) {
      existingScript.addEventListener("load", () => resolve(true), {
        once: true,
      });
      existingScript.addEventListener("error", () => resolve(false), {
        once: true,
      });
      return;
    }

    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export default function PricingPage() {
  const router = useRouter();

  const [billingPeriod, setBillingPeriod] = useState<
    "monthly" | "yearly"
  >("monthly");

  const [loadingPlan, setLoadingPlan] = useState<string | null>(null);
  const [message, setMessage] = useState("");

  async function handlePurchase(tier: "plus" | "pro") {
    const token = localStorage.getItem("token");

    if (!token) {
      router.push("/login");
      return;
    }

    const planKey = `${tier}_${billingPeriod}` as PlanKey;

    try {
      setLoadingPlan(planKey);
      setMessage("");

      const scriptLoaded = await loadRazorpayScript();

      if (!scriptLoaded || !window.Razorpay) {
        throw new Error(
          "Unable to load Razorpay Checkout. Please try again."
        );
      }

      const result = await post("/billing/create-subscription", {
        planKey,
      });

      if (!result?.subscriptionId || !result?.keyId) {
        throw new Error(
          "The backend did not return the subscription details."
        );
      }

      let user: any = {};

      try {
        user = JSON.parse(localStorage.getItem("user") || "{}");
      } catch {
        user = {};
      }

      const checkout = new window.Razorpay({
        key: result.keyId,
        subscription_id: result.subscriptionId,
        name: "CultureBridge",
        description: result.planName,
        image: "/favicon.ico",
        prefill: {
          name: user.name || "",
          email: user.email || "",
        },
        theme: {
          color: "#06b6d4",
        },
        handler: async function (response: any) {
          try {
            setMessage("Verifying your payment...");

            const verification = await post("/billing/verify", {
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_subscription_id:
                response.razorpay_subscription_id,
              razorpay_signature: response.razorpay_signature,
            });

            if (verification.hasAccess) {
              setMessage(
                "Your subscription is active! Redirecting..."
              );
              router.push("/learner");
              router.refresh();
            } else {
              setMessage(
                "Payment verified. Your subscription is not active yet. Please check your subscription status shortly."
              );
            }
          } catch (error: any) {
            setMessage(
              error.message || "Payment verification failed."
            );
          } finally {
            setLoadingPlan(null);
          }
        },
        modal: {
          ondismiss: function () {
            setLoadingPlan(null);
            setMessage("Checkout was closed.");
          },
        },
      });

      checkout.on("payment.failed", function (response: any) {
        setLoadingPlan(null);
        setMessage(
          response.error?.description ||
            "Payment failed. Please try again."
        );
      });

      checkout.open();
    } catch (error: any) {
      setMessage(
        error.message || "Unable to start checkout. Please try again."
      );
      setLoadingPlan(null);
    }
  }

  return (
    <main className="mx-auto min-h-screen w-full max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <section className="mx-auto max-w-3xl text-center">
        <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-4 py-2 text-sm font-semibold text-cyan-500">
          <Sparkles size={16} />
          CultureBridge Membership
        </div>

        <h1 className="text-4xl font-extrabold tracking-tight text-[var(--text)] sm:text-5xl">
          Choose Your Learning Plan
        </h1>

        <p className="mt-5 text-base leading-7 text-[var(--muted)] sm:text-lg">
          Learn, grow and improve your global professional skills
          with CultureBridge.
        </p>

        <div className="mt-8 inline-flex rounded-xl border border-[var(--border)] bg-[var(--surface)] p-1">
          <button
            type="button"
            onClick={() => setBillingPeriod("monthly")}
            className={`rounded-lg px-5 py-2.5 text-sm font-bold transition ${
              billingPeriod === "monthly"
                ? "bg-cyan-500 text-white shadow"
                : "text-[var(--text)]"
            }`}
          >
            Monthly
          </button>

          <button
            type="button"
            onClick={() => setBillingPeriod("yearly")}
            className={`rounded-lg px-5 py-2.5 text-sm font-bold transition ${
              billingPeriod === "yearly"
                ? "bg-cyan-500 text-white shadow"
                : "text-[var(--text)]"
            }`}
          >
            Yearly
            <span className="ml-2 text-xs">Save more</span>
          </button>
        </div>
      </section>

      {message && (
        <div
          role="status"
          className="mx-auto mt-8 max-w-2xl rounded-xl border border-cyan-500/30 bg-cyan-500/10 p-4 text-center text-sm text-[var(--text)]"
        >
          {message}
        </div>
      )}

      <section className="mt-12 grid gap-6 md:grid-cols-3">
        {plans.map((plan) => {
          const price =
            billingPeriod === "monthly"
              ? plan.monthly
              : plan.yearly;

          const isPaid = plan.name !== "Free";
          const tier = plan.name.toLowerCase() as "plus" | "pro";
          const planKey = `${tier}_${billingPeriod}`;

          return (
            <article
              key={plan.name}
              className={`relative flex flex-col rounded-3xl border p-7 shadow-xl ${
                plan.popular
                  ? "border-cyan-500 bg-cyan-500/5"
                  : "border-[var(--border)] bg-[var(--surface)]"
              }`}
            >
              {plan.popular && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-cyan-500 px-4 py-1 text-xs font-bold text-white">
                  MOST POPULAR
                </div>
              )}

              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-cyan-500/10 text-cyan-500">
                  {plan.name === "Pro" ? (
                    <Crown size={23} />
                  ) : (
                    <Sparkles size={23} />
                  )}
                </div>

                <h2 className="text-2xl font-extrabold text-[var(--text)]">
                  {plan.name}
                </h2>
              </div>

              <p className="mt-4 min-h-12 text-sm leading-6 text-[var(--muted)]">
                {plan.description}
              </p>

              <div className="mt-6">
                <span className="text-4xl font-extrabold text-[var(--text)]">
                  ₹{price.toLocaleString("en-IN")}
                </span>

                <span className="ml-2 text-sm text-[var(--muted)]">
                  / {isPaid ? billingPeriod : "forever"}
                </span>
              </div>

              <div className="my-7 h-px bg-[var(--border)]" />

              <ul className="flex-1 space-y-4">
                {plan.features.map((feature) => (
                  <li
                    key={feature}
                    className="flex items-start gap-3 text-sm text-[var(--text)]"
                  >
                    <Check
                      size={18}
                      className="mt-0.5 shrink-0 text-cyan-500"
                    />
                    {feature}
                  </li>
                ))}
              </ul>

              {isPaid ? (
                <button
                  type="button"
                  disabled={loadingPlan !== null}
                  onClick={() => handlePurchase(tier)}
                  className="mt-8 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-violet-600 px-5 py-3.5 text-sm font-bold text-white shadow-lg transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {loadingPlan === planKey ? (
                    <>
                      <Loader2 size={18} className="animate-spin" />
                      Processing...
                    </>
                  ) : (
                    "Buy Now"
                  )}
                </button>
              ) : (
                <Link
                  href="/register"
                  className="mt-8 flex w-full items-center justify-center rounded-xl border border-[var(--border)] px-5 py-3.5 text-sm font-bold text-[var(--text)] transition hover:border-cyan-500"
                >
                  Get Started Free
                </Link>
              )}
            </article>
          );
        })}
      </section>

      <section className="mx-auto mt-12 max-w-2xl rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 text-center">
        <ShieldCheck
          size={28}
          className="mx-auto text-cyan-500"
        />

        <h2 className="mt-3 text-lg font-bold text-[var(--text)]">
          Secure Payments
        </h2>

        <p className="mt-2 text-sm leading-6 text-[var(--muted)]">
          Payments are processed through Razorpay. CultureBridge
          does not store your card details or UPI PIN.
        </p>

        <p className="mt-3 text-xs text-[var(--muted)]">
          Test Mode payments do not collect real money.
        </p>
      </section>
    </main>
  );
}