// Generated from the shared database (public schema); other products' tables are left out.
export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      audit_log: {
        Row: {
          action: string
          after: Json | null
          before: Json | null
          created_at: string
          id: number
          row_id: string | null
          table_name: string | null
          tenant_id: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          after?: Json | null
          before?: Json | null
          created_at?: string
          id?: never
          row_id?: string | null
          table_name?: string | null
          tenant_id: string
          user_id?: string | null
        }
        Update: {
          action?: string
          after?: Json | null
          before?: Json | null
          created_at?: string
          id?: never
          row_id?: string | null
          table_name?: string | null
          tenant_id?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "audit_log_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cf_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "audit_log_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cl_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "audit_log_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "dr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "audit_log_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "gr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "audit_log_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ht_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "audit_log_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ph_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "audit_log_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "rn_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "audit_log_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "sc_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "audit_log_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "audit_log_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "audit_log_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "wh_owner_summary"
            referencedColumns: ["tenant_id"]
          },
        ]
      }
      billing_payments: {
        Row: {
          amount: number
          created_at: string
          decided_at: string | null
          decided_by: string | null
          id: string
          method: string
          months: number
          note: string | null
          reference: string
          status: string
          submitted_by: string
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          id?: string
          method?: string
          months: number
          note?: string | null
          reference: string
          status?: string
          submitted_by: string
          tenant_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          id?: string
          method?: string
          months?: number
          note?: string | null
          reference?: string
          status?: string
          submitted_by?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "billing_payments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cf_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "billing_payments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cl_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "billing_payments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "dr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "billing_payments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "gr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "billing_payments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ht_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "billing_payments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ph_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "billing_payments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "rn_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "billing_payments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "sc_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "billing_payments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "billing_payments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "billing_payments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "wh_owner_summary"
            referencedColumns: ["tenant_id"]
          },
        ]
      }
      bookings: {
        Row: {
          created_at: string
          customer_id: string | null
          ends_at: string
          id: string
          notes: string | null
          resource_id: string
          resource_type: string
          starts_at: string
          status: string
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          customer_id?: string | null
          ends_at: string
          id?: string
          notes?: string | null
          resource_id: string
          resource_type: string
          starts_at: string
          status?: string
          tenant_id?: string
        }
        Update: {
          created_at?: string
          customer_id?: string | null
          ends_at?: string
          id?: string
          notes?: string | null
          resource_id?: string
          resource_type?: string
          starts_at?: string
          status?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "bookings_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customer_balances"
            referencedColumns: ["customer_id"]
          },
          {
            foreignKeyName: "bookings_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cf_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "bookings_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cl_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "bookings_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "dr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "bookings_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "gr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "bookings_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ht_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "bookings_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ph_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "bookings_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "rn_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "bookings_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "sc_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "bookings_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "bookings_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "wh_owner_summary"
            referencedColumns: ["tenant_id"]
          },
        ]
      }
      bot_chat_state: {
        Row: {
          chat_id: string
          cmd_count: number
          last_tenant: string | null
          last_update_id: number | null
          window_start: string | null
        }
        ComputedFields: never
        Insert: {
          chat_id: string
          cmd_count?: number
          last_tenant?: string | null
          last_update_id?: number | null
          window_start?: string | null
        }
        Update: {
          chat_id?: string
          cmd_count?: number
          last_tenant?: string | null
          last_update_id?: number | null
          window_start?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "bot_chat_state_last_tenant_fkey"
            columns: ["last_tenant"]
            isOneToOne: false
            referencedRelation: "cf_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "bot_chat_state_last_tenant_fkey"
            columns: ["last_tenant"]
            isOneToOne: false
            referencedRelation: "cl_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "bot_chat_state_last_tenant_fkey"
            columns: ["last_tenant"]
            isOneToOne: false
            referencedRelation: "dr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "bot_chat_state_last_tenant_fkey"
            columns: ["last_tenant"]
            isOneToOne: false
            referencedRelation: "gr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "bot_chat_state_last_tenant_fkey"
            columns: ["last_tenant"]
            isOneToOne: false
            referencedRelation: "ht_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "bot_chat_state_last_tenant_fkey"
            columns: ["last_tenant"]
            isOneToOne: false
            referencedRelation: "ph_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "bot_chat_state_last_tenant_fkey"
            columns: ["last_tenant"]
            isOneToOne: false
            referencedRelation: "rn_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "bot_chat_state_last_tenant_fkey"
            columns: ["last_tenant"]
            isOneToOne: false
            referencedRelation: "sc_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "bot_chat_state_last_tenant_fkey"
            columns: ["last_tenant"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bot_chat_state_last_tenant_fkey"
            columns: ["last_tenant"]
            isOneToOne: false
            referencedRelation: "tr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "bot_chat_state_last_tenant_fkey"
            columns: ["last_tenant"]
            isOneToOne: false
            referencedRelation: "wh_owner_summary"
            referencedColumns: ["tenant_id"]
          },
        ]
      }
      bot_delivery_log: {
        Row: {
          alerted_at: string | null
          channel: string
          day: string
          failed: number
          folded: number
          sent: number
          skipped: number
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          alerted_at?: string | null
          channel: string
          day: string
          failed?: number
          folded?: number
          sent?: number
          skipped?: number
          tenant_id: string
        }
        Update: {
          alerted_at?: string | null
          channel?: string
          day?: string
          failed?: number
          folded?: number
          sent?: number
          skipped?: number
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "bot_delivery_log_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cf_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "bot_delivery_log_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cl_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "bot_delivery_log_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "dr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "bot_delivery_log_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "gr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "bot_delivery_log_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ht_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "bot_delivery_log_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ph_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "bot_delivery_log_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "rn_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "bot_delivery_log_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "sc_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "bot_delivery_log_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bot_delivery_log_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "bot_delivery_log_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "wh_owner_summary"
            referencedColumns: ["tenant_id"]
          },
        ]
      }
      bot_link_codes: {
        Row: {
          code_hash: string
          created_at: string
          created_by: string
          customer_id: string | null
          decided_at: string | null
          decision: string | null
          expires_at: string
          id: string
          kind: string
          pending_at: string | null
          pending_chat: string | null
          pending_name: string | null
          tenant_id: string
          used_at: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          code_hash: string
          created_at?: string
          created_by?: string
          customer_id?: string | null
          decided_at?: string | null
          decision?: string | null
          expires_at: string
          id?: string
          kind: string
          pending_at?: string | null
          pending_chat?: string | null
          pending_name?: string | null
          tenant_id: string
          used_at?: string | null
          user_id?: string | null
        }
        Update: {
          code_hash?: string
          created_at?: string
          created_by?: string
          customer_id?: string | null
          decided_at?: string | null
          decision?: string | null
          expires_at?: string
          id?: string
          kind?: string
          pending_at?: string | null
          pending_chat?: string | null
          pending_name?: string | null
          tenant_id?: string
          used_at?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "bot_link_codes_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customer_balances"
            referencedColumns: ["customer_id"]
          },
          {
            foreignKeyName: "bot_link_codes_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bot_link_codes_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cf_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "bot_link_codes_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cl_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "bot_link_codes_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "dr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "bot_link_codes_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "gr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "bot_link_codes_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ht_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "bot_link_codes_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ph_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "bot_link_codes_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "rn_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "bot_link_codes_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "sc_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "bot_link_codes_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bot_link_codes_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "bot_link_codes_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "wh_owner_summary"
            referencedColumns: ["tenant_id"]
          },
        ]
      }
      bot_links: {
        Row: {
          active: boolean
          brief_day: string | null
          chat_id: string
          created_at: string
          customer_id: string | null
          id: string
          kind: string
          lang: string
          revoked_at: string | null
          summary_day: string | null
          tenant_id: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          brief_day?: string | null
          chat_id: string
          created_at?: string
          customer_id?: string | null
          id?: string
          kind: string
          lang?: string
          revoked_at?: string | null
          summary_day?: string | null
          tenant_id: string
          user_id?: string | null
        }
        Update: {
          active?: boolean
          brief_day?: string | null
          chat_id?: string
          created_at?: string
          customer_id?: string | null
          id?: string
          kind?: string
          lang?: string
          revoked_at?: string | null
          summary_day?: string | null
          tenant_id?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "bot_links_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customer_balances"
            referencedColumns: ["customer_id"]
          },
          {
            foreignKeyName: "bot_links_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bot_links_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cf_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "bot_links_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cl_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "bot_links_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "dr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "bot_links_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "gr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "bot_links_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ht_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "bot_links_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ph_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "bot_links_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "rn_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "bot_links_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "sc_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "bot_links_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bot_links_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "bot_links_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "wh_owner_summary"
            referencedColumns: ["tenant_id"]
          },
        ]
      }
      bot_settings: {
        Row: {
          bot_username: string | null
          id: boolean
          notify_url: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          bot_username?: string | null
          id?: boolean
          notify_url?: string | null
          updated_at?: string
        }
        Update: {
          bot_username?: string | null
          id?: boolean
          notify_url?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      branches: {
        Row: {
          address: string | null
          created_at: string
          id: string
          name: string
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          created_at?: string
          id?: string
          name: string
          tenant_id?: string
        }
        Update: {
          address?: string | null
          created_at?: string
          id?: string
          name?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "branches_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cf_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "branches_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cl_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "branches_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "dr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "branches_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "gr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "branches_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ht_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "branches_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ph_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "branches_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "rn_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "branches_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "sc_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "branches_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "branches_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "branches_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "wh_owner_summary"
            referencedColumns: ["tenant_id"]
          },
        ]
      }
      credit_ledger: {
        Row: {
          amount: number
          created_at: string
          customer_id: string
          due_date: string | null
          id: string
          note: string | null
          ref_id: string | null
          ref_table: string | null
          tenant_id: string
          type: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          customer_id: string
          due_date?: string | null
          id?: string
          note?: string | null
          ref_id?: string | null
          ref_table?: string | null
          tenant_id?: string
          type: string
          user_id?: string | null
        }
        Update: {
          amount?: number
          created_at?: string
          customer_id?: string
          due_date?: string | null
          id?: string
          note?: string | null
          ref_id?: string | null
          ref_table?: string | null
          tenant_id?: string
          type?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "credit_ledger_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customer_balances"
            referencedColumns: ["customer_id"]
          },
          {
            foreignKeyName: "credit_ledger_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "credit_ledger_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cf_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "credit_ledger_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cl_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "credit_ledger_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "dr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "credit_ledger_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "gr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "credit_ledger_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ht_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "credit_ledger_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ph_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "credit_ledger_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "rn_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "credit_ledger_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "sc_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "credit_ledger_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "credit_ledger_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "credit_ledger_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "wh_owner_summary"
            referencedColumns: ["tenant_id"]
          },
        ]
      }
      customers: {
        Row: {
          created_at: string
          credit_limit: number | null
          id: string
          name: string
          notes: string | null
          phone: string | null
          telegram_chat_id: string | null
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          credit_limit?: number | null
          id?: string
          name: string
          notes?: string | null
          phone?: string | null
          telegram_chat_id?: string | null
          tenant_id?: string
        }
        Update: {
          created_at?: string
          credit_limit?: number | null
          id?: string
          name?: string
          notes?: string | null
          phone?: string | null
          telegram_chat_id?: string | null
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "customers_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cf_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "customers_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cl_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "customers_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "dr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "customers_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "gr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "customers_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ht_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "customers_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ph_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "customers_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "rn_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "customers_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "sc_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "customers_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "customers_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "customers_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "wh_owner_summary"
            referencedColumns: ["tenant_id"]
          },
        ]
      }
      dr_courses: {
        Row: {
          active: boolean
          created_at: string
          fee: number
          id: string
          lesson_minutes: number
          lessons_total: number
          licence_class: string | null
          name: string
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          fee: number
          id?: string
          lesson_minutes?: number
          lessons_total: number
          licence_class?: string | null
          name: string
          tenant_id?: string
        }
        Update: {
          active?: boolean
          created_at?: string
          fee?: number
          id?: string
          lesson_minutes?: number
          lessons_total?: number
          licence_class?: string | null
          name?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "dr_courses_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cf_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_courses_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cl_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_courses_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "dr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_courses_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "gr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_courses_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ht_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_courses_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ph_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_courses_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "rn_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_courses_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "sc_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_courses_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dr_courses_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_courses_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "wh_owner_summary"
            referencedColumns: ["tenant_id"]
          },
        ]
      }
      dr_documents: {
        Row: {
          enrollment_id: string
          file_path: string | null
          id: string
          kind: string
          received_at: string
          received_by: string | null
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          enrollment_id: string
          file_path?: string | null
          id?: string
          kind: string
          received_at?: string
          received_by?: string | null
          tenant_id?: string
        }
        Update: {
          enrollment_id?: string
          file_path?: string | null
          id?: string
          kind?: string
          received_at?: string
          received_by?: string | null
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "dr_documents_tenant_id_enrollment_id_fkey"
            columns: ["tenant_id", "enrollment_id"]
            isOneToOne: false
            referencedRelation: "dr_enrollments"
            referencedColumns: ["tenant_id", "id"]
          },
          {
            foreignKeyName: "dr_documents_tenant_id_enrollment_id_fkey"
            columns: ["tenant_id", "enrollment_id"]
            isOneToOne: false
            referencedRelation: "dr_student_board"
            referencedColumns: ["tenant_id", "id"]
          },
          {
            foreignKeyName: "dr_documents_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cf_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_documents_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cl_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_documents_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "dr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_documents_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "gr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_documents_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ht_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_documents_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ph_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_documents_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "rn_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_documents_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "sc_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_documents_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dr_documents_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_documents_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "wh_owner_summary"
            referencedColumns: ["tenant_id"]
          },
        ]
      }
      dr_enrollments: {
        Row: {
          balance: number | null
          birth_on: string | null
          client_ref: string | null
          course_id: string
          created_at: string
          created_by: string | null
          customer_id: string
          fee: number
          id: string
          lesson_minutes: number
          lessons_total: number
          national_id: string | null
          paid_total: number
          start_on: string
          status: string
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          balance?: never
          birth_on?: string | null
          client_ref?: string | null
          course_id: string
          created_at?: string
          created_by?: string | null
          customer_id: string
          fee: number
          id?: string
          lesson_minutes: number
          lessons_total: number
          national_id?: string | null
          paid_total?: number
          start_on: string
          status?: string
          tenant_id?: string
        }
        Update: {
          balance?: never
          birth_on?: string | null
          client_ref?: string | null
          course_id?: string
          created_at?: string
          created_by?: string | null
          customer_id?: string
          fee?: number
          id?: string
          lesson_minutes?: number
          lessons_total?: number
          national_id?: string | null
          paid_total?: number
          start_on?: string
          status?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "dr_enrollments_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customer_balances"
            referencedColumns: ["customer_id"]
          },
          {
            foreignKeyName: "dr_enrollments_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dr_enrollments_tenant_id_course_id_fkey"
            columns: ["tenant_id", "course_id"]
            isOneToOne: false
            referencedRelation: "dr_courses"
            referencedColumns: ["tenant_id", "id"]
          },
          {
            foreignKeyName: "dr_enrollments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cf_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_enrollments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cl_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_enrollments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "dr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_enrollments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "gr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_enrollments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ht_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_enrollments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ph_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_enrollments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "rn_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_enrollments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "sc_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_enrollments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dr_enrollments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_enrollments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "wh_owner_summary"
            referencedColumns: ["tenant_id"]
          },
        ]
      }
      dr_exam_checks: {
        Row: {
          checked_by: string | null
          exam_id: string
          id: string
          note: string | null
          requirement_id: string
          state: string
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          checked_by?: string | null
          exam_id: string
          id?: string
          note?: string | null
          requirement_id: string
          state: string
          tenant_id?: string
          updated_at?: string
        }
        Update: {
          checked_by?: string | null
          exam_id?: string
          id?: string
          note?: string | null
          requirement_id?: string
          state?: string
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "dr_exam_checks_exam_id_fkey"
            columns: ["exam_id"]
            isOneToOne: false
            referencedRelation: "dr_exams"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dr_exam_checks_requirement_id_fkey"
            columns: ["requirement_id"]
            isOneToOne: false
            referencedRelation: "dr_exam_requirements"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dr_exam_checks_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cf_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_exam_checks_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cl_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_exam_checks_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "dr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_exam_checks_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "gr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_exam_checks_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ht_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_exam_checks_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ph_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_exam_checks_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "rn_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_exam_checks_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "sc_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_exam_checks_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dr_exam_checks_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_exam_checks_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "wh_owner_summary"
            referencedColumns: ["tenant_id"]
          },
        ]
      }
      dr_exam_nudges: {
        Row: {
          created_at: string
          created_by: string | null
          exam_id: string
          notification_id: string | null
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          exam_id: string
          notification_id?: string | null
          tenant_id?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          exam_id?: string
          notification_id?: string | null
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "dr_exam_nudges_exam_id_fkey"
            columns: ["exam_id"]
            isOneToOne: true
            referencedRelation: "dr_exams"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dr_exam_nudges_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cf_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_exam_nudges_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cl_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_exam_nudges_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "dr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_exam_nudges_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "gr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_exam_nudges_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ht_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_exam_nudges_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ph_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_exam_nudges_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "rn_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_exam_nudges_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "sc_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_exam_nudges_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dr_exam_nudges_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_exam_nudges_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "wh_owner_summary"
            referencedColumns: ["tenant_id"]
          },
        ]
      }
      dr_exam_requirements: {
        Row: {
          active: boolean
          computed_rule: string | null
          created_at: string
          document_kind: string | null
          id: string
          kind: string
          name: string
          name_am: string | null
          name_om: string | null
          seed_key: string | null
          sort: number
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          computed_rule?: string | null
          created_at?: string
          document_kind?: string | null
          id?: string
          kind: string
          name: string
          name_am?: string | null
          name_om?: string | null
          seed_key?: string | null
          sort?: number
          tenant_id?: string
        }
        Update: {
          active?: boolean
          computed_rule?: string | null
          created_at?: string
          document_kind?: string | null
          id?: string
          kind?: string
          name?: string
          name_am?: string | null
          name_om?: string | null
          seed_key?: string | null
          sort?: number
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "dr_exam_requirements_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cf_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_exam_requirements_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cl_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_exam_requirements_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "dr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_exam_requirements_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "gr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_exam_requirements_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ht_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_exam_requirements_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ph_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_exam_requirements_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "rn_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_exam_requirements_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "sc_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_exam_requirements_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dr_exam_requirements_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_exam_requirements_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "wh_owner_summary"
            referencedColumns: ["tenant_id"]
          },
        ]
      }
      dr_exams: {
        Row: {
          client_ref: string | null
          created_at: string
          created_by: string | null
          enrollment_id: string
          exam_on: string
          id: string
          kind: string
          place: string | null
          result: string
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          client_ref?: string | null
          created_at?: string
          created_by?: string | null
          enrollment_id: string
          exam_on: string
          id?: string
          kind: string
          place?: string | null
          result?: string
          tenant_id?: string
        }
        Update: {
          client_ref?: string | null
          created_at?: string
          created_by?: string | null
          enrollment_id?: string
          exam_on?: string
          id?: string
          kind?: string
          place?: string | null
          result?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "dr_exams_tenant_id_enrollment_id_fkey"
            columns: ["tenant_id", "enrollment_id"]
            isOneToOne: false
            referencedRelation: "dr_enrollments"
            referencedColumns: ["tenant_id", "id"]
          },
          {
            foreignKeyName: "dr_exams_tenant_id_enrollment_id_fkey"
            columns: ["tenant_id", "enrollment_id"]
            isOneToOne: false
            referencedRelation: "dr_student_board"
            referencedColumns: ["tenant_id", "id"]
          },
          {
            foreignKeyName: "dr_exams_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cf_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_exams_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cl_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_exams_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "dr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_exams_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "gr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_exams_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ht_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_exams_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ph_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_exams_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "rn_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_exams_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "sc_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_exams_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dr_exams_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_exams_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "wh_owner_summary"
            referencedColumns: ["tenant_id"]
          },
        ]
      }
      dr_installments: {
        Row: {
          amount: number
          due_on: string
          enrollment_id: string
          id: string
          paid: number
          seq: number
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          due_on: string
          enrollment_id: string
          id?: string
          paid?: number
          seq: number
          tenant_id?: string
        }
        Update: {
          amount?: number
          due_on?: string
          enrollment_id?: string
          id?: string
          paid?: number
          seq?: number
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "dr_installments_tenant_id_enrollment_id_fkey"
            columns: ["tenant_id", "enrollment_id"]
            isOneToOne: false
            referencedRelation: "dr_enrollments"
            referencedColumns: ["tenant_id", "id"]
          },
          {
            foreignKeyName: "dr_installments_tenant_id_enrollment_id_fkey"
            columns: ["tenant_id", "enrollment_id"]
            isOneToOne: false
            referencedRelation: "dr_student_board"
            referencedColumns: ["tenant_id", "id"]
          },
          {
            foreignKeyName: "dr_installments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cf_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_installments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cl_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_installments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "dr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_installments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "gr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_installments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ht_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_installments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ph_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_installments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "rn_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_installments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "sc_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_installments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dr_installments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_installments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "wh_owner_summary"
            referencedColumns: ["tenant_id"]
          },
        ]
      }
      dr_instructors: {
        Row: {
          active: boolean
          created_at: string
          id: string
          name: string
          phone: string | null
          tenant_id: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          id?: string
          name: string
          phone?: string | null
          tenant_id?: string
          user_id?: string | null
        }
        Update: {
          active?: boolean
          created_at?: string
          id?: string
          name?: string
          phone?: string | null
          tenant_id?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "dr_instructors_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cf_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_instructors_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cl_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_instructors_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "dr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_instructors_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "gr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_instructors_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ht_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_instructors_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ph_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_instructors_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "rn_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_instructors_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "sc_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_instructors_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dr_instructors_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_instructors_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "wh_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_instructors_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      dr_lesson_skills: {
        Row: {
          created_at: string
          created_by: string | null
          enrollment_id: string
          id: string
          lesson_id: string
          skill: string
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          enrollment_id: string
          id?: string
          lesson_id: string
          skill: string
          tenant_id?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          enrollment_id?: string
          id?: string
          lesson_id?: string
          skill?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "dr_lesson_skills_tenant_id_enrollment_id_fkey"
            columns: ["tenant_id", "enrollment_id"]
            isOneToOne: false
            referencedRelation: "dr_enrollments"
            referencedColumns: ["tenant_id", "id"]
          },
          {
            foreignKeyName: "dr_lesson_skills_tenant_id_enrollment_id_fkey"
            columns: ["tenant_id", "enrollment_id"]
            isOneToOne: false
            referencedRelation: "dr_student_board"
            referencedColumns: ["tenant_id", "id"]
          },
          {
            foreignKeyName: "dr_lesson_skills_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cf_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_lesson_skills_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cl_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_lesson_skills_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "dr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_lesson_skills_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "gr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_lesson_skills_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ht_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_lesson_skills_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ph_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_lesson_skills_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "rn_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_lesson_skills_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "sc_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_lesson_skills_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dr_lesson_skills_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_lesson_skills_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "wh_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_lesson_skills_tenant_id_lesson_id_fkey"
            columns: ["tenant_id", "lesson_id"]
            isOneToOne: false
            referencedRelation: "dr_lesson_board"
            referencedColumns: ["tenant_id", "id"]
          },
          {
            foreignKeyName: "dr_lesson_skills_tenant_id_lesson_id_fkey"
            columns: ["tenant_id", "lesson_id"]
            isOneToOne: false
            referencedRelation: "dr_lessons"
            referencedColumns: ["tenant_id", "id"]
          },
        ]
      }
      dr_lessons: {
        Row: {
          client_ref: string | null
          created_at: string
          created_by: string | null
          ends_at: string
          enrollment_id: string
          id: string
          instructor_booking_id: string | null
          instructor_id: string
          marked_at: string | null
          marked_by: string | null
          starts_at: string
          status: string
          tenant_id: string
          vehicle_booking_id: string | null
          vehicle_id: string | null
        }
        ComputedFields: never
        Insert: {
          client_ref?: string | null
          created_at?: string
          created_by?: string | null
          ends_at: string
          enrollment_id: string
          id?: string
          instructor_booking_id?: string | null
          instructor_id: string
          marked_at?: string | null
          marked_by?: string | null
          starts_at: string
          status?: string
          tenant_id?: string
          vehicle_booking_id?: string | null
          vehicle_id?: string | null
        }
        Update: {
          client_ref?: string | null
          created_at?: string
          created_by?: string | null
          ends_at?: string
          enrollment_id?: string
          id?: string
          instructor_booking_id?: string | null
          instructor_id?: string
          marked_at?: string | null
          marked_by?: string | null
          starts_at?: string
          status?: string
          tenant_id?: string
          vehicle_booking_id?: string | null
          vehicle_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "dr_lessons_instructor_booking_id_fkey"
            columns: ["instructor_booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dr_lessons_tenant_id_enrollment_id_fkey"
            columns: ["tenant_id", "enrollment_id"]
            isOneToOne: false
            referencedRelation: "dr_enrollments"
            referencedColumns: ["tenant_id", "id"]
          },
          {
            foreignKeyName: "dr_lessons_tenant_id_enrollment_id_fkey"
            columns: ["tenant_id", "enrollment_id"]
            isOneToOne: false
            referencedRelation: "dr_student_board"
            referencedColumns: ["tenant_id", "id"]
          },
          {
            foreignKeyName: "dr_lessons_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cf_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_lessons_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cl_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_lessons_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "dr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_lessons_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "gr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_lessons_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ht_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_lessons_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ph_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_lessons_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "rn_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_lessons_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "sc_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_lessons_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dr_lessons_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_lessons_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "wh_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_lessons_tenant_id_instructor_id_fkey"
            columns: ["tenant_id", "instructor_id"]
            isOneToOne: false
            referencedRelation: "dr_instructors"
            referencedColumns: ["tenant_id", "id"]
          },
          {
            foreignKeyName: "dr_lessons_tenant_id_vehicle_id_fkey"
            columns: ["tenant_id", "vehicle_id"]
            isOneToOne: false
            referencedRelation: "dr_vehicles"
            referencedColumns: ["tenant_id", "id"]
          },
          {
            foreignKeyName: "dr_lessons_vehicle_booking_id_fkey"
            columns: ["vehicle_booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
        ]
      }
      dr_payments: {
        Row: {
          amount: number
          client_ref: string | null
          created_at: string
          created_by: string | null
          enrollment_id: string
          id: string
          method: Database["public"]["Enums"]["pay_method"]
          payment_id: string
          reference: string | null
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          client_ref?: string | null
          created_at?: string
          created_by?: string | null
          enrollment_id: string
          id?: string
          method: Database["public"]["Enums"]["pay_method"]
          payment_id: string
          reference?: string | null
          tenant_id?: string
        }
        Update: {
          amount?: number
          client_ref?: string | null
          created_at?: string
          created_by?: string | null
          enrollment_id?: string
          id?: string
          method?: Database["public"]["Enums"]["pay_method"]
          payment_id?: string
          reference?: string | null
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "dr_payments_payment_id_fkey"
            columns: ["payment_id"]
            isOneToOne: false
            referencedRelation: "payments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dr_payments_tenant_id_enrollment_id_fkey"
            columns: ["tenant_id", "enrollment_id"]
            isOneToOne: false
            referencedRelation: "dr_enrollments"
            referencedColumns: ["tenant_id", "id"]
          },
          {
            foreignKeyName: "dr_payments_tenant_id_enrollment_id_fkey"
            columns: ["tenant_id", "enrollment_id"]
            isOneToOne: false
            referencedRelation: "dr_student_board"
            referencedColumns: ["tenant_id", "id"]
          },
          {
            foreignKeyName: "dr_payments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cf_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_payments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cl_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_payments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "dr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_payments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "gr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_payments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ht_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_payments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ph_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_payments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "rn_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_payments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "sc_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_payments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dr_payments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_payments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "wh_owner_summary"
            referencedColumns: ["tenant_id"]
          },
        ]
      }
      dr_reminder_settings: {
        Row: {
          exams: boolean
          installments: boolean
          lessons: boolean
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          exams?: boolean
          installments?: boolean
          lessons?: boolean
          tenant_id?: string
          updated_at?: string
        }
        Update: {
          exams?: boolean
          installments?: boolean
          lessons?: boolean
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "dr_reminder_settings_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: true
            referencedRelation: "cf_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_reminder_settings_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: true
            referencedRelation: "cl_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_reminder_settings_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: true
            referencedRelation: "dr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_reminder_settings_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: true
            referencedRelation: "gr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_reminder_settings_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: true
            referencedRelation: "ht_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_reminder_settings_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: true
            referencedRelation: "ph_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_reminder_settings_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: true
            referencedRelation: "rn_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_reminder_settings_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: true
            referencedRelation: "sc_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_reminder_settings_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: true
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dr_reminder_settings_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: true
            referencedRelation: "tr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_reminder_settings_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: true
            referencedRelation: "wh_owner_summary"
            referencedColumns: ["tenant_id"]
          },
        ]
      }
      dr_reminders: {
        Row: {
          created_at: string
          enrollment_id: string
          for_day: string
          id: string
          kind: string
          notification_id: string | null
          ref_id: string
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          enrollment_id: string
          for_day: string
          id?: string
          kind: string
          notification_id?: string | null
          ref_id: string
          tenant_id?: string
        }
        Update: {
          created_at?: string
          enrollment_id?: string
          for_day?: string
          id?: string
          kind?: string
          notification_id?: string | null
          ref_id?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "dr_reminders_notification_id_fkey"
            columns: ["notification_id"]
            isOneToOne: false
            referencedRelation: "notifications"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dr_reminders_tenant_id_enrollment_id_fkey"
            columns: ["tenant_id", "enrollment_id"]
            isOneToOne: false
            referencedRelation: "dr_enrollments"
            referencedColumns: ["tenant_id", "id"]
          },
          {
            foreignKeyName: "dr_reminders_tenant_id_enrollment_id_fkey"
            columns: ["tenant_id", "enrollment_id"]
            isOneToOne: false
            referencedRelation: "dr_student_board"
            referencedColumns: ["tenant_id", "id"]
          },
          {
            foreignKeyName: "dr_reminders_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cf_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_reminders_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cl_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_reminders_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "dr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_reminders_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "gr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_reminders_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ht_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_reminders_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ph_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_reminders_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "rn_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_reminders_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "sc_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_reminders_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dr_reminders_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_reminders_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "wh_owner_summary"
            referencedColumns: ["tenant_id"]
          },
        ]
      }
      dr_vehicles: {
        Row: {
          active: boolean
          created_at: string
          id: string
          label: string | null
          plate: string
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          id?: string
          label?: string | null
          plate: string
          tenant_id?: string
        }
        Update: {
          active?: boolean
          created_at?: string
          id?: string
          label?: string | null
          plate?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "dr_vehicles_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cf_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_vehicles_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cl_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_vehicles_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "dr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_vehicles_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "gr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_vehicles_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ht_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_vehicles_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ph_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_vehicles_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "rn_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_vehicles_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "sc_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_vehicles_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dr_vehicles_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_vehicles_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "wh_owner_summary"
            referencedColumns: ["tenant_id"]
          },
        ]
      }
      holidays: {
        Row: {
          code: string
          day: string
          kind: string
          public_holiday: boolean
        }
        ComputedFields: never
        Insert: {
          code: string
          day: string
          kind: string
          public_holiday: boolean
        }
        Update: {
          code?: string
          day?: string
          kind?: string
          public_holiday?: boolean
        }
        Relationships: []
      }
      import_drafts: {
        Row: {
          confirm_ref: string | null
          confirm_result: Json | null
          created_at: string
          created_by: string
          extracted: Json | null
          id: string
          kind: string
          last_read_at: string | null
          photo_path: string
          read_attempts: number
          status: string
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          confirm_ref?: string | null
          confirm_result?: Json | null
          created_at?: string
          created_by: string
          extracted?: Json | null
          id?: string
          kind: string
          last_read_at?: string | null
          photo_path: string
          read_attempts?: number
          status?: string
          tenant_id?: string
          updated_at?: string
        }
        Update: {
          confirm_ref?: string | null
          confirm_result?: Json | null
          created_at?: string
          created_by?: string
          extracted?: Json | null
          id?: string
          kind?: string
          last_read_at?: string | null
          photo_path?: string
          read_attempts?: number
          status?: string
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "import_drafts_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cf_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "import_drafts_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cl_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "import_drafts_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "dr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "import_drafts_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "gr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "import_drafts_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ht_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "import_drafts_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ph_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "import_drafts_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "rn_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "import_drafts_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "sc_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "import_drafts_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "import_drafts_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "import_drafts_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "wh_owner_summary"
            referencedColumns: ["tenant_id"]
          },
        ]
      }
      import_reads: {
        Row: {
          created_at: string
          draft_id: string
          id: number
          tenant_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          draft_id: string
          id?: never
          tenant_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          draft_id?: string
          id?: never
          tenant_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "import_reads_draft_id_fkey"
            columns: ["draft_id"]
            isOneToOne: false
            referencedRelation: "import_drafts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "import_reads_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cf_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "import_reads_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cl_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "import_reads_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "dr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "import_reads_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "gr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "import_reads_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ht_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "import_reads_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ph_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "import_reads_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "rn_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "import_reads_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "sc_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "import_reads_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "import_reads_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "import_reads_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "wh_owner_summary"
            referencedColumns: ["tenant_id"]
          },
        ]
      }
      items: {
        Row: {
          active: boolean
          category: string | null
          cost: number
          created_at: string
          id: string
          name_am: string | null
          name_en: string
          name_om: string | null
          price: number
          reorder_level: number
          sku: string | null
          tenant_id: string
          tracks_expiry: boolean
          unit: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          category?: string | null
          cost?: number
          created_at?: string
          id?: string
          name_am?: string | null
          name_en: string
          name_om?: string | null
          price?: number
          reorder_level?: number
          sku?: string | null
          tenant_id?: string
          tracks_expiry?: boolean
          unit?: string
        }
        Update: {
          active?: boolean
          category?: string | null
          cost?: number
          created_at?: string
          id?: string
          name_am?: string | null
          name_en?: string
          name_om?: string | null
          price?: number
          reorder_level?: number
          sku?: string | null
          tenant_id?: string
          tracks_expiry?: boolean
          unit?: string
        }
        Relationships: [
          {
            foreignKeyName: "items_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cf_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "items_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cl_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "items_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "dr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "items_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "gr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "items_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ht_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "items_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ph_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "items_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "rn_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "items_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "sc_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "items_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "items_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "items_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "wh_owner_summary"
            referencedColumns: ["tenant_id"]
          },
        ]
      }
      notifications: {
        Row: {
          attempts: number
          body: string
          channel: string
          claimed_until: string | null
          class: string
          created_at: string
          folded_into: string | null
          id: string
          kind: string
          last_error: string | null
          payload: Json | null
          persona: string | null
          retry_at: string | null
          sent_at: string | null
          status: string
          tenant_id: string
          to_addr: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          body: string
          channel: string
          claimed_until?: string | null
          class?: string
          created_at?: string
          folded_into?: string | null
          id?: string
          kind?: string
          last_error?: string | null
          payload?: Json | null
          persona?: string | null
          retry_at?: string | null
          sent_at?: string | null
          status?: string
          tenant_id?: string
          to_addr: string
        }
        Update: {
          attempts?: number
          body?: string
          channel?: string
          claimed_until?: string | null
          class?: string
          created_at?: string
          folded_into?: string | null
          id?: string
          kind?: string
          last_error?: string | null
          payload?: Json | null
          persona?: string | null
          retry_at?: string | null
          sent_at?: string | null
          status?: string
          tenant_id?: string
          to_addr?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_folded_into_fkey"
            columns: ["folded_into"]
            isOneToOne: false
            referencedRelation: "notifications"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cf_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "notifications_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cl_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "notifications_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "dr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "notifications_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "gr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "notifications_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ht_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "notifications_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ph_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "notifications_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "rn_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "notifications_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "sc_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "notifications_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "notifications_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "wh_owner_summary"
            referencedColumns: ["tenant_id"]
          },
        ]
      }
      payment_events: {
        Row: {
          amount_santim: number
          channel: Database["public"]["Enums"]["pay_method"]
          client_ref: string
          confidence: number | null
          counterparty_name: string | null
          counterparty_phone: string | null
          direction: string
          id: string
          occurred_at: string
          parser_rule_id: string | null
          provider_txn_id: string | null
          received_at: string
          received_by: string
          source: string
          status: string
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          amount_santim: number
          channel: Database["public"]["Enums"]["pay_method"]
          client_ref: string
          confidence?: number | null
          counterparty_name?: string | null
          counterparty_phone?: string | null
          direction: string
          id?: string
          occurred_at: string
          parser_rule_id?: string | null
          provider_txn_id?: string | null
          received_at?: string
          received_by: string
          source?: string
          status?: string
          tenant_id?: string
        }
        Update: {
          amount_santim?: number
          channel?: Database["public"]["Enums"]["pay_method"]
          client_ref?: string
          confidence?: number | null
          counterparty_name?: string | null
          counterparty_phone?: string | null
          direction?: string
          id?: string
          occurred_at?: string
          parser_rule_id?: string | null
          provider_txn_id?: string | null
          received_at?: string
          received_by?: string
          source?: string
          status?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "payment_events_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cf_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "payment_events_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cl_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "payment_events_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "dr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "payment_events_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "gr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "payment_events_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ht_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "payment_events_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ph_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "payment_events_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "rn_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "payment_events_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "sc_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "payment_events_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_events_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "payment_events_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "wh_owner_summary"
            referencedColumns: ["tenant_id"]
          },
        ]
      }
      payments: {
        Row: {
          amount: number
          client_ref: string | null
          created_at: string
          customer_id: string | null
          id: string
          method: Database["public"]["Enums"]["pay_method"]
          ref_id: string | null
          ref_table: string | null
          reference: string | null
          tenant_id: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          amount: number
          client_ref?: string | null
          created_at?: string
          customer_id?: string | null
          id?: string
          method?: Database["public"]["Enums"]["pay_method"]
          ref_id?: string | null
          ref_table?: string | null
          reference?: string | null
          tenant_id?: string
          user_id?: string | null
        }
        Update: {
          amount?: number
          client_ref?: string | null
          created_at?: string
          customer_id?: string | null
          id?: string
          method?: Database["public"]["Enums"]["pay_method"]
          ref_id?: string | null
          ref_table?: string | null
          reference?: string | null
          tenant_id?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "payments_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customer_balances"
            referencedColumns: ["customer_id"]
          },
          {
            foreignKeyName: "payments_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cf_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "payments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cl_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "payments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "dr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "payments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "gr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "payments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ht_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "payments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ph_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "payments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "rn_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "payments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "sc_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "payments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "payments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "wh_owner_summary"
            referencedColumns: ["tenant_id"]
          },
        ]
      }
      profiles: {
        Row: {
          active: boolean
          created_at: string
          full_name: string
          phone: string | null
          role: Database["public"]["Enums"]["user_role"]
          sessions_revoked_at: string | null
          tenant_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          full_name: string
          phone?: string | null
          role?: Database["public"]["Enums"]["user_role"]
          sessions_revoked_at?: string | null
          tenant_id: string
          user_id: string
        }
        Update: {
          active?: boolean
          created_at?: string
          full_name?: string
          phone?: string | null
          role?: Database["public"]["Enums"]["user_role"]
          sessions_revoked_at?: string | null
          tenant_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cf_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "profiles_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cl_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "profiles_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "dr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "profiles_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "gr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "profiles_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ht_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "profiles_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ph_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "profiles_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "rn_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "profiles_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "sc_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "profiles_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "profiles_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "profiles_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "wh_owner_summary"
            referencedColumns: ["tenant_id"]
          },
        ]
      }
      sale_lines: {
        Row: {
          id: string
          item_id: string
          price: number
          qty: number
          sale_id: string
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          item_id: string
          price: number
          qty: number
          sale_id: string
          tenant_id?: string
        }
        Update: {
          id?: string
          item_id?: string
          price?: number
          qty?: number
          sale_id?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "sale_lines_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "item_stock"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "sale_lines_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sale_lines_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "ph_item_expiry"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "sale_lines_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sale_lines_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cf_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "sale_lines_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cl_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "sale_lines_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "dr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "sale_lines_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "gr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "sale_lines_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ht_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "sale_lines_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ph_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "sale_lines_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "rn_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "sale_lines_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "sc_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "sale_lines_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sale_lines_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "sale_lines_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "wh_owner_summary"
            referencedColumns: ["tenant_id"]
          },
        ]
      }
      sales: {
        Row: {
          client_ref: string | null
          created_at: string
          customer_id: string | null
          id: string
          method: Database["public"]["Enums"]["pay_method"] | null
          paid: number
          staff_id: string | null
          tenant_id: string
          total: number
        }
        ComputedFields: never
        Insert: {
          client_ref?: string | null
          created_at?: string
          customer_id?: string | null
          id?: string
          method?: Database["public"]["Enums"]["pay_method"] | null
          paid?: number
          staff_id?: string | null
          tenant_id?: string
          total?: number
        }
        Update: {
          client_ref?: string | null
          created_at?: string
          customer_id?: string | null
          id?: string
          method?: Database["public"]["Enums"]["pay_method"] | null
          paid?: number
          staff_id?: string | null
          tenant_id?: string
          total?: number
        }
        Relationships: [
          {
            foreignKeyName: "sales_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customer_balances"
            referencedColumns: ["customer_id"]
          },
          {
            foreignKeyName: "sales_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cf_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "sales_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cl_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "sales_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "dr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "sales_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "gr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "sales_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ht_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "sales_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ph_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "sales_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "rn_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "sales_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "sc_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "sales_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "sales_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "wh_owner_summary"
            referencedColumns: ["tenant_id"]
          },
        ]
      }
      staff_invites: {
        Row: {
          code: string
          created_at: string
          created_by: string
          display_name: string | null
          expires_at: string
          id: string
          phone: string | null
          role: Database["public"]["Enums"]["user_role"]
          tenant_id: string
          used_at: string | null
          used_by: string | null
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          created_by: string
          display_name?: string | null
          expires_at?: string
          id?: string
          phone?: string | null
          role: Database["public"]["Enums"]["user_role"]
          tenant_id: string
          used_at?: string | null
          used_by?: string | null
        }
        Update: {
          code?: string
          created_at?: string
          created_by?: string
          display_name?: string | null
          expires_at?: string
          id?: string
          phone?: string | null
          role?: Database["public"]["Enums"]["user_role"]
          tenant_id?: string
          used_at?: string | null
          used_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "staff_invites_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cf_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "staff_invites_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cl_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "staff_invites_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "dr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "staff_invites_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "gr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "staff_invites_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ht_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "staff_invites_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ph_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "staff_invites_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "rn_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "staff_invites_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "sc_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "staff_invites_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "staff_invites_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "staff_invites_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "wh_owner_summary"
            referencedColumns: ["tenant_id"]
          },
        ]
      }
      stock_batches: {
        Row: {
          batch_no: string | null
          cost: number
          expiry_date: string | null
          id: string
          item_id: string
          qty: number
          received_at: string
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          batch_no?: string | null
          cost?: number
          expiry_date?: string | null
          id?: string
          item_id: string
          qty?: number
          received_at?: string
          tenant_id?: string
        }
        Update: {
          batch_no?: string | null
          cost?: number
          expiry_date?: string | null
          id?: string
          item_id?: string
          qty?: number
          received_at?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "stock_batches_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "item_stock"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "stock_batches_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_batches_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "ph_item_expiry"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "stock_batches_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cf_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "stock_batches_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cl_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "stock_batches_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "dr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "stock_batches_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "gr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "stock_batches_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ht_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "stock_batches_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ph_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "stock_batches_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "rn_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "stock_batches_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "sc_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "stock_batches_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_batches_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "stock_batches_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "wh_owner_summary"
            referencedColumns: ["tenant_id"]
          },
        ]
      }
      stock_movements: {
        Row: {
          batch_id: string | null
          created_at: string
          id: string
          item_id: string
          qty: number
          reason: string | null
          ref_id: string | null
          ref_table: string | null
          tenant_id: string
          type: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          batch_id?: string | null
          created_at?: string
          id?: string
          item_id: string
          qty: number
          reason?: string | null
          ref_id?: string | null
          ref_table?: string | null
          tenant_id?: string
          type: string
          user_id?: string | null
        }
        Update: {
          batch_id?: string | null
          created_at?: string
          id?: string
          item_id?: string
          qty?: number
          reason?: string | null
          ref_id?: string | null
          ref_table?: string | null
          tenant_id?: string
          type?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "stock_movements_batch_id_fkey"
            columns: ["batch_id"]
            isOneToOne: false
            referencedRelation: "stock_batches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_movements_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "item_stock"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "stock_movements_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_movements_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "ph_item_expiry"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "stock_movements_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cf_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "stock_movements_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cl_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "stock_movements_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "dr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "stock_movements_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "gr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "stock_movements_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ht_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "stock_movements_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ph_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "stock_movements_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "rn_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "stock_movements_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "sc_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "stock_movements_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_movements_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "stock_movements_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "wh_owner_summary"
            referencedColumns: ["tenant_id"]
          },
        ]
      }
      subscriptions: {
        Row: {
          canceled_at: string | null
          exempt: boolean
          grace_days: number
          monthly_fee: number | null
          paid_until: string | null
          plan: string
          setup_fee: number | null
          tenant_id: string
          trial_days: number
          trial_started_on: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          canceled_at?: string | null
          exempt?: boolean
          grace_days?: number
          monthly_fee?: number | null
          paid_until?: string | null
          plan?: string
          setup_fee?: number | null
          tenant_id: string
          trial_days?: number
          trial_started_on?: string
          updated_at?: string
        }
        Update: {
          canceled_at?: string | null
          exempt?: boolean
          grace_days?: number
          monthly_fee?: number | null
          paid_until?: string | null
          plan?: string
          setup_fee?: number | null
          tenant_id?: string
          trial_days?: number
          trial_started_on?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "subscriptions_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: true
            referencedRelation: "cf_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "subscriptions_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: true
            referencedRelation: "cl_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "subscriptions_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: true
            referencedRelation: "dr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "subscriptions_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: true
            referencedRelation: "gr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "subscriptions_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: true
            referencedRelation: "ht_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "subscriptions_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: true
            referencedRelation: "ph_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "subscriptions_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: true
            referencedRelation: "rn_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "subscriptions_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: true
            referencedRelation: "sc_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "subscriptions_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: true
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "subscriptions_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: true
            referencedRelation: "tr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "subscriptions_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: true
            referencedRelation: "wh_owner_summary"
            referencedColumns: ["tenant_id"]
          },
        ]
      }
      tenant_notify_settings: {
        Row: {
          observance: string
          quiet_from: string
          quiet_to: string
          tenant_id: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          observance?: string
          quiet_from?: string
          quiet_to?: string
          tenant_id?: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          observance?: string
          quiet_from?: string
          quiet_to?: string
          tenant_id?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "tenant_notify_settings_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: true
            referencedRelation: "cf_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "tenant_notify_settings_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: true
            referencedRelation: "cl_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "tenant_notify_settings_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: true
            referencedRelation: "dr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "tenant_notify_settings_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: true
            referencedRelation: "gr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "tenant_notify_settings_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: true
            referencedRelation: "ht_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "tenant_notify_settings_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: true
            referencedRelation: "ph_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "tenant_notify_settings_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: true
            referencedRelation: "rn_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "tenant_notify_settings_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: true
            referencedRelation: "sc_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "tenant_notify_settings_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: true
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tenant_notify_settings_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: true
            referencedRelation: "tr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "tenant_notify_settings_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: true
            referencedRelation: "wh_owner_summary"
            referencedColumns: ["tenant_id"]
          },
        ]
      }
      tenant_signing_keys: {
        Row: {
          created_at: string
          id: string
          key_id: string
          public_key: string
          retired_at: string | null
          revoked_at: string | null
          revoked_reason: string | null
          rotate_requested_at: string | null
          status: string
          tenant_id: string
          vault_secret_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          key_id: string
          public_key: string
          retired_at?: string | null
          revoked_at?: string | null
          revoked_reason?: string | null
          rotate_requested_at?: string | null
          status?: string
          tenant_id: string
          vault_secret_id: string
        }
        Update: {
          created_at?: string
          id?: string
          key_id?: string
          public_key?: string
          retired_at?: string | null
          revoked_at?: string | null
          revoked_reason?: string | null
          rotate_requested_at?: string | null
          status?: string
          tenant_id?: string
          vault_secret_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tenant_signing_keys_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cf_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "tenant_signing_keys_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cl_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "tenant_signing_keys_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "dr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "tenant_signing_keys_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "gr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "tenant_signing_keys_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ht_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "tenant_signing_keys_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ph_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "tenant_signing_keys_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "rn_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "tenant_signing_keys_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "sc_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "tenant_signing_keys_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tenant_signing_keys_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "tenant_signing_keys_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "wh_owner_summary"
            referencedColumns: ["tenant_id"]
          },
        ]
      }
      tenants: {
        Row: {
          address: string | null
          created_at: string
          default_lang: string
          id: string
          logo_url: string | null
          name: string
          phone: string | null
          status: string
          vertical: Database["public"]["Enums"]["vertical"]
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          created_at?: string
          default_lang?: string
          id?: string
          logo_url?: string | null
          name: string
          phone?: string | null
          status?: string
          vertical: Database["public"]["Enums"]["vertical"]
        }
        Update: {
          address?: string | null
          created_at?: string
          default_lang?: string
          id?: string
          logo_url?: string | null
          name?: string
          phone?: string | null
          status?: string
          vertical?: Database["public"]["Enums"]["vertical"]
        }
        Relationships: []
      }
    }
    Views: {
      customer_balances: {
        Row: {
          balance: number | null
          credit_limit: number | null
          customer_id: string | null
          name: string | null
          oldest_debt_at: string | null
          phone: string | null
          tenant_id: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "customers_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cf_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "customers_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cl_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "customers_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "dr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "customers_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "gr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "customers_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ht_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "customers_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ph_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "customers_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "rn_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "customers_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "sc_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "customers_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "customers_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "customers_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "wh_owner_summary"
            referencedColumns: ["tenant_id"]
          },
        ]
      }
      dr_lesson_board: {
        Row: {
          ends_at: string | null
          enrollment_id: string | null
          id: string | null
          instructor_id: string | null
          instructor_name: string | null
          starts_at: string | null
          status: string | null
          student_name: string | null
          tenant_id: string | null
          vehicle_id: string | null
          vehicle_plate: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "dr_lessons_tenant_id_enrollment_id_fkey"
            columns: ["tenant_id", "enrollment_id"]
            isOneToOne: false
            referencedRelation: "dr_enrollments"
            referencedColumns: ["tenant_id", "id"]
          },
          {
            foreignKeyName: "dr_lessons_tenant_id_enrollment_id_fkey"
            columns: ["tenant_id", "enrollment_id"]
            isOneToOne: false
            referencedRelation: "dr_student_board"
            referencedColumns: ["tenant_id", "id"]
          },
          {
            foreignKeyName: "dr_lessons_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cf_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_lessons_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cl_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_lessons_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "dr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_lessons_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "gr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_lessons_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ht_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_lessons_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ph_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_lessons_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "rn_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_lessons_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "sc_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_lessons_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dr_lessons_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_lessons_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "wh_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_lessons_tenant_id_instructor_id_fkey"
            columns: ["tenant_id", "instructor_id"]
            isOneToOne: false
            referencedRelation: "dr_instructors"
            referencedColumns: ["tenant_id", "id"]
          },
          {
            foreignKeyName: "dr_lessons_tenant_id_vehicle_id_fkey"
            columns: ["tenant_id", "vehicle_id"]
            isOneToOne: false
            referencedRelation: "dr_vehicles"
            referencedColumns: ["tenant_id", "id"]
          },
        ]
      }
      dr_owner_summary: {
        Row: {
          attention_count: number | null
          cash_total: number | null
          credit_total: number | null
          day: string | null
          extra: Json | null
          owed_total: number | null
          sales_total: number | null
          tenant_id: string | null
          tx_count: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      dr_student_board: {
        Row: {
          balance: number | null
          course_name: string | null
          customer_id: string | null
          fee: number | null
          id: string | null
          lessons_attended: number | null
          lessons_booked: number | null
          lessons_total: number | null
          next_due_on: string | null
          next_exam_kind: string | null
          next_exam_on: string | null
          next_lesson_at: string | null
          overdue: number | null
          paid_total: number | null
          start_on: string | null
          status: string | null
          student_name: string | null
          student_phone: string | null
          tenant_id: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "dr_enrollments_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customer_balances"
            referencedColumns: ["customer_id"]
          },
          {
            foreignKeyName: "dr_enrollments_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dr_enrollments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cf_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_enrollments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cl_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_enrollments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "dr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_enrollments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "gr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_enrollments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ht_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_enrollments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ph_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_enrollments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "rn_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_enrollments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "sc_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_enrollments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dr_enrollments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "dr_enrollments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "wh_owner_summary"
            referencedColumns: ["tenant_id"]
          },
        ]
      }
      item_stock: {
        Row: {
          item_id: string | null
          name_am: string | null
          name_en: string | null
          name_om: string | null
          next_expiry: string | null
          qty_on_hand: number | null
          reorder_level: number | null
          tenant_id: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "items_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cf_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "items_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cl_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "items_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "dr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "items_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "gr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "items_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ht_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "items_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ph_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "items_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "rn_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "items_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "sc_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "items_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "items_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "items_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "wh_owner_summary"
            referencedColumns: ["tenant_id"]
          },
        ]
      }
      payment_match_queue: {
        Row: {
          amount_santim: number | null
          candidates: number | null
          channel: Database["public"]["Enums"]["pay_method"] | null
          counterparty_name: string | null
          counterparty_phone: string | null
          event_id: string | null
          match_state: string | null
          matched_sale_id: string | null
          occurred_at: string | null
          provider_txn_id: string | null
          received_at: string | null
          status: string | null
          tenant_id: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "payment_events_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cf_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "payment_events_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "cl_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "payment_events_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "dr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "payment_events_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "gr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "payment_events_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ht_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "payment_events_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "ph_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "payment_events_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "rn_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "payment_events_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "sc_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "payment_events_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_events_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tr_owner_summary"
            referencedColumns: ["tenant_id"]
          },
          {
            foreignKeyName: "payment_events_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "wh_owner_summary"
            referencedColumns: ["tenant_id"]
          },
        ]
      }
    }
    Functions: {
      adjust_stock: {
        Args: { p_batch: string; p_new_qty: number; p_reason: string }
        Returns: undefined
      }
      billing_decide_payment: {
        Args: { p_approve: boolean; p_id: string; p_note?: string }
        Returns: string
      }
      billing_status: {
        Args: Record<PropertyKey, never>
        Returns: {
          days_left: number
          grace_days: number
          paid_until: string
          plan: string
          status: string
        }[]
      }
      billing_submit_payment: {
        Args: { p_amount: number; p_months: number; p_reference: string }
        Returns: string
      }
      bot_bind_chat: {
        Args: { p_chat: string; p_chat_name?: string; p_code: string }
        Returns: Json
      }
      bot_chat_lang: { Args: { p_chat: string }; Returns: string }
      bot_create_link_code: {
        Args: { p_customer?: string; p_kind: string; p_user?: string }
        Returns: string
      }
      bot_cron_secret_ok: { Args: { p_candidate: string }; Returns: boolean }
      bot_notify_claim: {
        Args: { p_channels: string[]; p_limit: number }
        Returns: {
          attempts: number
          body: string
          channel: string
          id: string
          tenant_id: string
          to_addr: string
        }[]
      }
      bot_notify_result: {
        Args: {
          p_error?: string
          p_id: string
          p_outcome: string
          p_retry_after?: number
        }
        Returns: string
      }
      bot_rate_check: { Args: { p_chat: string }; Returns: string }
      bot_revoke_link: { Args: { p_link: string }; Returns: undefined }
      bot_seen_update: {
        Args: { p_chat: string; p_update_id: number }
        Returns: boolean
      }
      bot_set_lang: {
        Args: { p_chat: string; p_lang: string }
        Returns: number
      }
      bot_set_tenant: {
        Args: { p_chat: string; p_tenant: string }
        Returns: boolean
      }
      bot_stop_chat: { Args: { p_chat: string }; Returns: number }
      create_tenant: {
        Args: {
          p_full_name: string
          p_lang?: string
          p_name: string
          p_phone: string
          p_vertical: Database["public"]["Enums"]["vertical"]
        }
        Returns: string
      }
      dr_add_exam: {
        Args: {
          p_client_ref?: string
          p_enrollment: string
          p_exam_on: string
          p_kind: string
          p_place?: string
        }
        Returns: string
      }
      dr_attach_document: {
        Args: { p_enrollment: string; p_kind: string; p_path: string }
        Returns: string
      }
      dr_book_lesson: {
        Args: {
          p_client_ref?: string
          p_enrollment: string
          p_instructor: string
          p_starts_at: string
          p_vehicle: string
        }
        Returns: string
      }
      dr_enroll: {
        Args: {
          p_client_ref?: string
          p_course: string
          p_documents?: string[]
          p_down?: number
          p_first_due?: string
          p_installments?: number
          p_method?: Database["public"]["Enums"]["pay_method"]
          p_name: string
          p_national_id?: string
          p_phone: string
          p_start: string
        }
        Returns: string
      }
      dr_exam_readiness: {
        Args: { p_exams: string[] }
        Returns: {
          auto: boolean
          enrollment_id: string
          exam_id: string
          note: string
          reason: string
          requirement_id: string
          state: string
        }[]
      }
      dr_exam_result: {
        Args: { p_exam: string; p_result: string }
        Returns: undefined
      }
      dr_load_demo: { Args: Record<PropertyKey, never>; Returns: undefined }
      dr_mark_lesson: {
        Args: { p_lesson: string; p_status: string }
        Returns: undefined
      }
      dr_pay: {
        Args: {
          p_amount: number
          p_client_ref?: string
          p_enrollment: string
          p_method?: Database["public"]["Enums"]["pay_method"]
          p_reference?: string
        }
        Returns: string
      }
      dr_queue_exam_nudges: { Args: { p_exams: string[] }; Returns: number }
      dr_queue_reminders: { Args: Record<PropertyKey, never>; Returns: number }
      dr_save_requirement: {
        Args: {
          p_computed_rule?: string
          p_document_kind?: string
          p_id: string
          p_kind: string
          p_name: string
          p_name_am: string
          p_name_om: string
          p_sort?: number
        }
        Returns: string
      }
      dr_set_birth_date: {
        Args: { p_birth_on: string; p_enrollment: string }
        Returns: undefined
      }
      dr_set_check: {
        Args: {
          p_exam: string
          p_note?: string
          p_requirement: string
          p_state: string
        }
        Returns: undefined
      }
      dr_set_lesson_skills: {
        Args: { p_lesson: string; p_skills: string[] }
        Returns: string[]
      }
      dr_toggle_requirement: {
        Args: { p_active: boolean; p_id: string }
        Returns: undefined
      }
      holiday_window: {
        Args: {
          p_code: string
          p_days_after?: number
          p_days_before?: number
          p_year: number
        }
        Returns: {
          from_day: string
          holiday_day: string
          last_year_day: string
          to_day: string
        }[]
      }
      import_draft_begin_read: {
        Args: { p_id: string }
        Returns: {
          kind: string
          photo_path: string
        }[]
      }
      import_draft_confirm: {
        Args: { p_client_ref: string; p_id: string; p_rows: Json }
        Returns: Json
      }
      import_draft_create: {
        Args: { p_kind: string; p_photo_path: string }
        Returns: string
      }
      import_draft_discard: { Args: { p_id: string }; Returns: boolean }
      import_draft_save_reading: {
        Args: { p_id: string; p_rows: Json }
        Returns: boolean
      }
      payment_event_ingest: {
        Args: {
          p_amount_santim: number
          p_channel: Database["public"]["Enums"]["pay_method"]
          p_client_ref: string
          p_confidence?: number
          p_counterparty_name?: string
          p_counterparty_phone?: string
          p_direction: string
          p_occurred_at: string
          p_provider_txn_id?: string
          p_rule_id?: string
          p_source?: string
        }
        Returns: {
          id: string
          outcome: string
        }[]
      }
      receive_stock: {
        Args: {
          p_batch?: string
          p_cost: number
          p_expiry?: string
          p_item: string
          p_qty: number
        }
        Returns: string
      }
      record_repayment: {
        Args: {
          p_amount: number
          p_client_ref?: string
          p_customer: string
          p_method?: Database["public"]["Enums"]["pay_method"]
          p_reference?: string
        }
        Returns: string
      }
      record_sale: {
        Args: {
          p_client_ref?: string
          p_customer?: string
          p_due?: string
          p_lines: Json
          p_method?: Database["public"]["Enums"]["pay_method"]
          p_paid?: number
        }
        Returns: string
      }
      signing_key_lookup: {
        Args: { p_key_ids: string[] }
        Returns: {
          key_id: string
          public_key: string
          revoked_at: string
          status: string
        }[]
      }
      signing_keys_due: {
        Args: { p_limit?: number }
        Returns: {
          reason: string
          tenant_id: string
        }[]
      }
      signing_private_key: {
        Args: { p_tenant: string }
        Returns: {
          key_id: string
          private_pkcs8: string
        }[]
      }
      signing_receipt_facts: {
        Args: { p_kind: string; p_ref: string; p_user: string }
        Returns: {
          business: string
          issued_at: number
          key_id: string
          receipt_no: string
          tenant_id: string
          total_cents: number
        }[]
      }
      signing_request_rotation: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      signing_revoke_key: {
        Args: { p_key_id: string; p_reason?: string }
        Returns: boolean
      }
      signing_store_key: {
        Args: {
          p_key_id: string
          p_private_pkcs8: string
          p_public_key: string
          p_tenant: string
        }
        Returns: string
      }
      staff_create_invite: {
        Args: {
          p_name?: string
          p_phone?: string
          p_role: Database["public"]["Enums"]["user_role"]
        }
        Returns: {
          code: string
          expires_at: string
          id: string
        }[]
      }
      staff_redeem_invite: {
        Args: { p_code: string; p_full_name?: string }
        Returns: {
          status: string
          tenant_id: string
        }[]
      }
      staff_revoke_invite: { Args: { p_id: string }; Returns: boolean }
      staff_set_active: {
        Args: { p_active: boolean; p_user: string }
        Returns: boolean
      }
      staff_set_role: {
        Args: {
          p_role: Database["public"]["Enums"]["user_role"]
          p_user: string
        }
        Returns: boolean
      }
      tenant_notify_settings_get: {
        Args: Record<PropertyKey, never>
        Returns: {
          observance: string
          quiet_from: string
          quiet_to: string
          saved: boolean
        }[]
      }
      tenant_notify_settings_set: {
        Args: { p_observance: string; p_quiet_from: string; p_quiet_to: string }
        Returns: undefined
      }
      upcoming_holidays: {
        Args: { p_lead_days?: number; p_today: string }
        Returns: {
          code: string
          day: string
          expected: boolean
          kind: string
          public_holiday: boolean
        }[]
      }
    }
    Enums: {
      pay_method: "cash" | "telebirr" | "cbe_birr" | "chapa" | "bank" | "other"
      user_role: "owner" | "manager" | "staff"
      vertical:
        | "clinic"
        | "pharmacy"
        | "school"
        | "hotel"
        | "garage"
        | "wholesale"
        | "transport"
        | "coffee"
        | "driving"
        | "rentals"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      pay_method: ["cash", "telebirr", "cbe_birr", "chapa", "bank", "other"],
      user_role: ["owner", "manager", "staff"],
      vertical: [
        "clinic",
        "pharmacy",
        "school",
        "hotel",
        "garage",
        "wholesale",
        "transport",
        "coffee",
        "driving",
        "rentals",
      ],
    },
  },
} as const
