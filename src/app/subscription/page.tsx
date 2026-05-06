"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const plans = [
  {
    name: "Free",
    monthlyPrice: 0,
    annualPrice: 0,
    description: "Perfect for trying things out.",
    features: [
      "5 AI-generated components / month",
      "Preview & export code",
      "Community support",
    ],
    cta: "Get Started",
    highlighted: false,
  },
  {
    name: "Pro",
    monthlyPrice: 19,
    annualPrice: 15,
    description: "For individuals building real products.",
    features: [
      "Unlimited AI-generated components",
      "Save & manage projects",
      "Code editor with Monaco",
      "Priority support",
      "Early access to new features",
    ],
    cta: "Start Free Trial",
    highlighted: true,
  },
  {
    name: "Team",
    monthlyPrice: 49,
    annualPrice: 39,
    description: "Collaborate across your entire team.",
    features: [
      "Everything in Pro",
      "Up to 10 team members",
      "Shared project workspace",
      "Team usage analytics",
      "Dedicated support",
    ],
    cta: "Contact Sales",
    highlighted: false,
  },
];

export default function SubscriptionPage() {
  const [annual, setAnnual] = useState(false);

  return (
    <div className="min-h-screen bg-neutral-50">
      {/* Header */}
      <div className="border-b border-neutral-200/60 bg-white">
        <div className="max-w-6xl mx-auto px-6 h-14 flex items-center">
          <a href="/" className="text-lg font-semibold text-neutral-900 tracking-tight">
            React Component Generator
          </a>
        </div>
      </div>

      {/* Hero */}
      <div className="max-w-6xl mx-auto px-6 py-16 text-center">
        <h1 className="text-4xl font-bold text-neutral-900 mb-4 tracking-tight">
          Simple, transparent pricing
        </h1>
        <p className="text-neutral-500 text-lg mb-10">
          Choose a plan that works for you. Upgrade or cancel at any time.
        </p>

        {/* Billing toggle */}
        <div className="inline-flex items-center gap-3 bg-white border border-neutral-200 rounded-full px-2 py-1.5 shadow-sm">
          <button
            onClick={() => setAnnual(false)}
            className={cn(
              "px-4 py-1.5 rounded-full text-sm font-medium transition-all",
              !annual
                ? "bg-neutral-900 text-white shadow-sm"
                : "text-neutral-500 hover:text-neutral-700"
            )}
          >
            Monthly
          </button>
          <button
            onClick={() => setAnnual(true)}
            className={cn(
              "px-4 py-1.5 rounded-full text-sm font-medium transition-all flex items-center gap-2",
              annual
                ? "bg-neutral-900 text-white shadow-sm"
                : "text-neutral-500 hover:text-neutral-700"
            )}
          >
            Annual
            <span
              className={cn(
                "text-xs px-1.5 py-0.5 rounded-full font-semibold",
                annual ? "bg-white/20 text-white" : "bg-emerald-100 text-emerald-700"
              )}
            >
              Save 20%
            </span>
          </button>
        </div>
      </div>

      {/* Pricing Cards */}
      <div className="max-w-6xl mx-auto px-6 pb-24">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {plans.map((plan) => {
            const price = annual ? plan.annualPrice : plan.monthlyPrice;

            return (
              <div
                key={plan.name}
                className={cn(
                  "relative rounded-2xl p-8 flex flex-col",
                  plan.highlighted
                    ? "bg-neutral-900 text-white shadow-xl ring-1 ring-neutral-900"
                    : "bg-white border border-neutral-200 shadow-sm"
                )}
              >
                {plan.highlighted && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                    <span className="bg-gradient-to-r from-blue-500 to-violet-500 text-white text-xs font-semibold px-3 py-1 rounded-full shadow">
                      Most Popular
                    </span>
                  </div>
                )}

                <div className="mb-6">
                  <h2
                    className={cn(
                      "text-lg font-semibold mb-1",
                      plan.highlighted ? "text-white" : "text-neutral-900"
                    )}
                  >
                    {plan.name}
                  </h2>
                  <p
                    className={cn(
                      "text-sm",
                      plan.highlighted ? "text-neutral-400" : "text-neutral-500"
                    )}
                  >
                    {plan.description}
                  </p>
                </div>

                <div className="mb-8">
                  <span
                    className={cn(
                      "text-5xl font-bold tracking-tight",
                      plan.highlighted ? "text-white" : "text-neutral-900"
                    )}
                  >
                    ${price}
                  </span>
                  {price > 0 && (
                    <span
                      className={cn(
                        "text-sm ml-1",
                        plan.highlighted ? "text-neutral-400" : "text-neutral-500"
                      )}
                    >
                      / mo{annual ? ", billed annually" : ""}
                    </span>
                  )}
                </div>

                <ul className="space-y-3 mb-8 flex-1">
                  {plan.features.map((feature) => (
                    <li key={feature} className="flex items-start gap-2.5 text-sm">
                      <svg
                        className={cn(
                          "mt-0.5 size-4 shrink-0",
                          plan.highlighted ? "text-blue-400" : "text-emerald-500"
                        )}
                        viewBox="0 0 16 16"
                        fill="none"
                      >
                        <circle cx="8" cy="8" r="7.5" stroke="currentColor" strokeOpacity="0.3" />
                        <path
                          d="M5 8l2 2 4-4"
                          stroke="currentColor"
                          strokeWidth="1.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                      <span
                        className={cn(
                          plan.highlighted ? "text-neutral-300" : "text-neutral-600"
                        )}
                      >
                        {feature}
                      </span>
                    </li>
                  ))}
                </ul>

                <Button
                  className={cn(
                    "w-full font-medium",
                    plan.highlighted
                      ? "bg-white text-neutral-900 hover:bg-neutral-100"
                      : ""
                  )}
                  variant={plan.highlighted ? "secondary" : "default"}
                  size="lg"
                >
                  {plan.cta}
                </Button>
              </div>
            );
          })}
        </div>

        {/* Footer note */}
        <p className="text-center text-sm text-neutral-400 mt-10">
          All plans include a 14-day free trial. No credit card required.
        </p>
      </div>
    </div>
  );
}
