#!/usr/bin/env node
/**
 * Prints the Setup Profile inputs and the AI plan/result returned by the
 * Bodiva backend, plus a human-readable "workspace view" summary of the
 * content that the workspace will display.
 *
 * Usage:
 *   node scripts/print-plan.mjs
 *   node scripts/print-plan.mjs --profile '{"gender":"female",...}'
 *   node scripts/print-plan.mjs --profile profile.json
 *
 * The backend URL comes from client/deployment.config.json by default and can
 * be overridden with BODIVA_API_BASE_URL or VITE_API_BASE_URL.
 */

import { readFileSync } from "node:fs";
import { printPlanToConsole } from "./planSummary.mjs";

const deploymentConfig = JSON.parse(
  readFileSync(new URL("../client/deployment.config.json", import.meta.url), "utf8"),
);
const apiBaseUrl = (
  process.env.BODIVA_API_BASE_URL ||
  process.env.VITE_API_BASE_URL ||
  process.env.VITE_API_URL ||
  deploymentConfig.apiBaseUrl
)
  .trim()
  .replace(/\/+$/, "");

const DEFAULT_PROFILE = {
  gender: "female",
  age: "29",
  height: "168",
  heightUnit: "cm",
  weight: "64",
  weightUnit: "kg",
  activityLevel: "moderately-active",
  goal: "weight-loss",
  additionalInfo: "Train 4 days a week, mild knee sensitivity, prefer home-friendly options.",
};

function parseArguments(argv) {
  const args = { profile: null };
  for (let index = 0; index < argv.length; index += 1) {
    if (argv[index] === "--profile") {
      args.profile = argv[index + 1];
      index += 1;
    } else if (argv[index] === "--help" || argv[index] === "-h") {
      args.help = true;
    }
  }
  return args;
}

async function main() {
  const args = parseArguments(process.argv.slice(2));
  if (args.help) {
    console.log("Usage: node scripts/print-plan.mjs [--profile '<json>'] [--profile path.json]");
    return;
  }

  let profile = DEFAULT_PROFILE;
  if (args.profile) {
    try {
      const raw = args.profile.startsWith("{") ? args.profile : readFileSync(args.profile, "utf8");
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("Profile JSON must be an object");
      profile = parsed;
    } catch (error) {
      console.error("Could not read profile:", error.message);
      process.exit(1);
    }
  }

  let response;
  try {
    response = await fetch(`${apiBaseUrl}/api/v1/recommendations`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(profile),
    });
  } catch (error) {
    console.error(`Could not reach the Bodiva backend at ${apiBaseUrl}.`);
    console.error("Set BODIVA_API_BASE_URL or start the backend, then try again.");
    console.error(error.message);
    process.exit(1);
  }

  const body = await response.json().catch(() => null);
  if (!response.ok || !body?.data) {
    console.error("AI plan request failed:", response.status, body?.error?.message || "Unknown error");
    process.exit(1);
  }

  const plan = body.data;
  printPlanToConsole({ profile, plan });
}

main();
