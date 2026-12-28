import { createClient } from "@supabase/supabase-js"

// Mirrors supabase/migrations/001_create_history.sql. Declared with type
// aliases, not interfaces: Supabase's schema constraint needs the implicit
// index signature that only aliases get.
type HistoryRow = {
  id: string
  user_id: string
  latex: string
  raw_response: string | null
  elapsed_ms: number
  source_tab: string
  created_at: string
}

export type Database = {
  public: {
    Tables: {
      history: {
        Row: HistoryRow
        Insert: Omit<HistoryRow, "id" | "created_at">
        Update: Partial<HistoryRow>
        Relationships: []
      }
    }
    Views: Record<string, never>
    Functions: Record<string, never>
  }
}

let client: ReturnType<typeof createClient<Database>> | null = null

export function getSupabase() {
  if (client) return client
  const url = process.env.SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) return null
  client = createClient<Database>(url, key)
  return client
}
