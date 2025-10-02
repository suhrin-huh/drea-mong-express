import "dotenv/config";
import { createClient } from "@supabase/supabase-js/src/index";

if (!process.env.SUPABASE_URL) {
  throw new Error("Missing SUPABASE_URL in environment variables");
}

if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
  throw new Error("Missing SUPABASE_SERVICE_ROLE_KEY in environment variables");
}

export const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);
