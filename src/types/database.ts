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
      store_addresses: {
        Row: {
          apartment_no: string | null
          building_no: string | null
          city: string
          country_code: string
          created_at: string
          district: string
          floor: string | null
          id: string
          label: string
          neighborhood: string | null
          phone: string
          postal_code: string | null
          recipient: string
          street: string
          user_id: string
        }
        Insert: {
          apartment_no?: string | null
          building_no?: string | null
          city: string
          country_code?: string
          created_at?: string
          district: string
          floor?: string | null
          id?: string
          label: string
          neighborhood?: string | null
          phone: string
          postal_code?: string | null
          recipient: string
          street: string
          user_id: string
        }
        Update: {
          apartment_no?: string | null
          building_no?: string | null
          city?: string
          country_code?: string
          created_at?: string
          district?: string
          floor?: string | null
          id?: string
          label?: string
          neighborhood?: string | null
          phone?: string
          postal_code?: string | null
          recipient?: string
          street?: string
          user_id?: string
        }
        Relationships: []
      }
      store_audit_log: {
        Row: {
          action: string
          actor_id: string | null
          created_at: string
          id: string
          record_id: string | null
          table_name: string
        }
        Insert: {
          action: string
          actor_id?: string | null
          created_at?: string
          id?: string
          record_id?: string | null
          table_name: string
        }
        Update: {
          action?: string
          actor_id?: string | null
          created_at?: string
          id?: string
          record_id?: string | null
          table_name?: string
        }
        Relationships: []
      }
      store_bundle_items: {
        Row: {
          bundle_variant_id: string
          component_variant_id: string
          quantity: number
        }
        Insert: {
          bundle_variant_id: string
          component_variant_id: string
          quantity: number
        }
        Update: {
          bundle_variant_id?: string
          component_variant_id?: string
          quantity?: number
        }
        Relationships: [
          {
            foreignKeyName: "store_bundle_items_bundle_variant_id_fkey"
            columns: ["bundle_variant_id"]
            isOneToOne: false
            referencedRelation: "store_variants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "store_bundle_items_component_variant_id_fkey"
            columns: ["component_variant_id"]
            isOneToOne: false
            referencedRelation: "store_variants"
            referencedColumns: ["id"]
          },
        ]
      }
      store_categories: {
        Row: {
          active: boolean
          id: string
          name: Json
          parent_id: string | null
          position: number
          slug: string
        }
        Insert: {
          active?: boolean
          id: string
          name: Json
          parent_id?: string | null
          position?: number
          slug: string
        }
        Update: {
          active?: boolean
          id?: string
          name?: Json
          parent_id?: string | null
          position?: number
          slug?: string
        }
        Relationships: [
          {
            foreignKeyName: "store_categories_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "store_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      store_coupon_redemptions: {
        Row: {
          coupon_id: string
          created_at: string
          email: string | null
          order_id: string
          user_id: string | null
        }
        Insert: {
          coupon_id: string
          created_at?: string
          email?: string | null
          order_id: string
          user_id?: string | null
        }
        Update: {
          coupon_id?: string
          created_at?: string
          email?: string | null
          order_id?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "store_coupon_redemptions_coupon_id_fkey"
            columns: ["coupon_id"]
            isOneToOne: false
            referencedRelation: "store_coupons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "store_coupon_redemptions_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "store_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      store_product_sets: {
        Row: { active: boolean; created_at: string; featured: boolean; id: string; name_en: string; name_tr: string; position: number; price_cents: number; product_id: string; updated_at: string }
        Insert: { active?: boolean; created_at?: string; featured?: boolean; id?: string; name_en: string; name_tr: string; position?: number; price_cents: number; product_id: string; updated_at?: string }
        Update: { active?: boolean; created_at?: string; featured?: boolean; id?: string; name_en?: string; name_tr?: string; position?: number; price_cents?: number; product_id?: string; updated_at?: string }
        Relationships: [
          { foreignKeyName: "store_product_sets_product_id_fkey"; columns: ["product_id"]; isOneToOne: false; referencedRelation: "store_products"; referencedColumns: ["id"] },
        ]
      }
      store_product_set_items: {
        Row: { addon_id: string; quantity: number; set_id: string }
        Insert: { addon_id: string; quantity?: number; set_id: string }
        Update: { addon_id?: string; quantity?: number; set_id?: string }
        Relationships: [
          { foreignKeyName: "store_product_set_items_set_id_fkey"; columns: ["set_id"]; isOneToOne: false; referencedRelation: "store_product_sets"; referencedColumns: ["id"] },
          { foreignKeyName: "store_product_set_items_addon_id_fkey"; columns: ["addon_id"]; isOneToOne: false; referencedRelation: "store_products"; referencedColumns: ["id"] },
        ]
      }
      store_analytics_events: {
        Row: { created_at: string; device: string | null; id: number; kind: string; locale: string | null; path: string; product_id: string | null; referrer: string | null; visitor: string }
        Insert: never
        Update: never
        Relationships: []
      }
      store_coupons: {
        Row: {
          active: boolean
          code: string
          created_at: string
          ends_at: string | null
          id: string
          kind: string
          minimum_cents: number
          note: string | null
          once_per_customer: boolean
          starts_at: string
          usage_limit: number | null
          value: number
        }
        Insert: {
          active?: boolean
          code: string
          created_at?: string
          note?: string | null
          once_per_customer?: boolean
          ends_at?: string | null
          id?: string
          kind: string
          minimum_cents?: number
          starts_at?: string
          usage_limit?: number | null
          value: number
        }
        Update: {
          active?: boolean
          code?: string
          created_at?: string
          note?: string | null
          once_per_customer?: boolean
          ends_at?: string | null
          id?: string
          kind?: string
          minimum_cents?: number
          starts_at?: string
          usage_limit?: number | null
          value?: number
        }
        Relationships: []
      }
      store_cross_sells: {
        Row: {
          active: boolean
          ends_at: string | null
          id: string
          placement: string
          priority: number
          source_product_id: string
          starts_at: string | null
          target_product_id: string
        }
        Insert: {
          active?: boolean
          ends_at?: string | null
          id?: string
          placement?: string
          priority?: number
          source_product_id: string
          starts_at?: string | null
          target_product_id: string
        }
        Update: {
          active?: boolean
          ends_at?: string | null
          id?: string
          placement?: string
          priority?: number
          source_product_id?: string
          starts_at?: string | null
          target_product_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "store_cross_sells_source_product_id_fkey"
            columns: ["source_product_id"]
            isOneToOne: false
            referencedRelation: "store_products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "store_cross_sells_target_product_id_fkey"
            columns: ["target_product_id"]
            isOneToOne: false
            referencedRelation: "store_products"
            referencedColumns: ["id"]
          },
        ]
      }
      store_delivery_areas: {
        Row: {
          active: boolean
          city: string
          district: string
          id: string
          neighborhood: string
        }
        Insert: {
          active?: boolean
          city: string
          district: string
          id: string
          neighborhood: string
        }
        Update: {
          active?: boolean
          city?: string
          district?: string
          id?: string
          neighborhood?: string
        }
        Relationships: []
      }
      store_delivery_slots: {
        Row: {
          capacity: number
          cutoff_at: string
          ends_at: string
          id: string
          reserved: number
          starts_at: string
          zone_id: string
        }
        Insert: {
          capacity: number
          cutoff_at: string
          ends_at: string
          id?: string
          reserved?: number
          starts_at: string
          zone_id: string
        }
        Update: {
          capacity?: number
          cutoff_at?: string
          ends_at?: string
          id?: string
          reserved?: number
          starts_at?: string
          zone_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "store_delivery_slots_zone_id_fkey"
            columns: ["zone_id"]
            isOneToOne: false
            referencedRelation: "store_delivery_zones"
            referencedColumns: ["id"]
          },
        ]
      }
      store_delivery_zones: {
        Row: {
          active: boolean
          city: string
          districts: string[]
          fee_cents: number
          id: string
          name: string
        }
        Insert: {
          active?: boolean
          city: string
          districts: string[]
          fee_cents: number
          id?: string
          name: string
        }
        Update: {
          active?: boolean
          city?: string
          districts?: string[]
          fee_cents?: number
          id?: string
          name?: string
        }
        Relationships: []
      }
      store_favorites: {
        Row: {
          created_at: string
          product_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          product_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          product_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "store_favorites_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "store_products"
            referencedColumns: ["id"]
          },
        ]
      }
      store_inventory: {
        Row: {
          low_stock_threshold: number
          on_hand: number
          reserved: number
          updated_at: string
          variant_id: string
        }
        Insert: {
          low_stock_threshold?: number
          on_hand?: number
          reserved?: number
          updated_at?: string
          variant_id: string
        }
        Update: {
          low_stock_threshold?: number
          on_hand?: number
          reserved?: number
          updated_at?: string
          variant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "store_inventory_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: true
            referencedRelation: "store_variants"
            referencedColumns: ["id"]
          },
        ]
      }
      store_order_events: {
        Row: {
          actor_id: string | null
          created_at: string
          id: string
          note: string | null
          order_id: string
          status: string
        }
        Insert: {
          actor_id?: string | null
          created_at?: string
          id?: string
          note?: string | null
          order_id: string
          status: string
        }
        Update: {
          actor_id?: string | null
          created_at?: string
          id?: string
          note?: string | null
          order_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "store_order_events_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "store_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      store_order_items: {
        Row: {
          cart_position: number | null
          configuration: Json
          id: string
          line_total_cents: number | null
          name_snapshot: string
          order_id: string
          product_id: string | null
          quantity: number
          sku_snapshot: string
          unit_price_cents: number
          variant_id: string | null
          vat_rate: number | null
        }
        Insert: {
          cart_position?: number | null
          configuration?: Json
          id?: string
          line_total_cents?: number | null
          name_snapshot: string
          order_id: string
          product_id?: string | null
          quantity: number
          sku_snapshot: string
          unit_price_cents: number
          variant_id?: string | null
          vat_rate?: number | null
        }
        Update: {
          cart_position?: number | null
          configuration?: Json
          id?: string
          line_total_cents?: number | null
          name_snapshot?: string
          order_id?: string
          product_id?: string | null
          quantity?: number
          sku_snapshot?: string
          unit_price_cents?: number
          variant_id?: string | null
          vat_rate?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "store_order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "store_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "store_order_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "store_products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "store_order_items_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "store_variants"
            referencedColumns: ["id"]
          },
        ]
      }
      store_orders: {
        Row: {
          billing_address: Json | null
          checkout_fingerprint: string | null
          created_at: string
          currency: string
          delivery_address: Json
          delivery_cents: number
          delivery_slot_id: string | null
          discount_cents: number
          email: string
          fulfillment_method: string
          coupon_code: string | null
          gift_message: string | null
          id: string
          idempotency_key: string
          is_test: boolean
          legal_accepted_at: string | null
          legal_version: string | null
          source_occasion: string | null
          number: number
          paid_at: string | null
          paid_by: string | null
          payment_due_at: string | null
          payment_method: string | null
          payment_status: string
          status: string
          subtotal_cents: number
          total_cents: number | null
          tracking_code: string
          user_id: string | null
        }
        Insert: {
          billing_address?: Json | null
          checkout_fingerprint?: string | null
          created_at?: string
          currency?: string
          delivery_address: Json
          delivery_cents?: number
          delivery_slot_id?: string | null
          discount_cents?: number
          email: string
          fulfillment_method?: string
          coupon_code?: string | null
          gift_message?: string | null
          id?: string
          idempotency_key: string
          is_test?: boolean
          legal_accepted_at?: string | null
          legal_version?: string | null
          source_occasion?: string | null
          number?: never
          paid_at?: string | null
          paid_by?: string | null
          payment_due_at?: string | null
          payment_method?: string | null
          payment_status?: string
          status?: string
          subtotal_cents: number
          total_cents?: number | null
          tracking_code?: string
          user_id?: string | null
        }
        Update: {
          billing_address?: Json | null
          checkout_fingerprint?: string | null
          created_at?: string
          currency?: string
          delivery_address?: Json
          delivery_cents?: number
          delivery_slot_id?: string | null
          discount_cents?: number
          email?: string
          fulfillment_method?: string
          coupon_code?: string | null
          gift_message?: string | null
          id?: string
          idempotency_key?: string
          is_test?: boolean
          legal_accepted_at?: string | null
          legal_version?: string | null
          source_occasion?: string | null
          number?: never
          paid_at?: string | null
          paid_by?: string | null
          payment_due_at?: string | null
          payment_method?: string | null
          payment_status?: string
          status?: string
          subtotal_cents?: number
          total_cents?: number | null
          tracking_code?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "store_orders_delivery_slot_id_fkey"
            columns: ["delivery_slot_id"]
            isOneToOne: false
            referencedRelation: "store_delivery_slots"
            referencedColumns: ["id"]
          },
        ]
      }
      store_product_categories: {
        Row: {
          category_id: string
          product_id: string
        }
        Insert: {
          category_id: string
          product_id: string
        }
        Update: {
          category_id?: string
          product_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "store_product_categories_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "store_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "store_product_categories_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "store_products"
            referencedColumns: ["id"]
          },
        ]
      }
      store_product_media: {
        Row: {
          alt: Json
          height: number | null
          id: string
          path: string
          position: number
          product_id: string
          width: number | null
        }
        Insert: {
          alt?: Json
          height?: number | null
          id?: string
          path: string
          position?: number
          product_id: string
          width?: number | null
        }
        Update: {
          alt?: Json
          height?: number | null
          id?: string
          path?: string
          position?: number
          product_id?: string
          width?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "store_product_media_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "store_products"
            referencedColumns: ["id"]
          },
        ]
      }
      store_product_translations: {
        Row: {
          description: string
          details: Json
          locale: string
          name: string
          product_id: string
          // Address of the English page; optional until 20261216120000_english_slugs.sql is applied.
          slug?: string | null
          summary: string
        }
        Insert: {
          description?: string
          details?: Json
          locale: string
          name: string
          product_id: string
          slug?: string | null
          summary?: string
        }
        Update: {
          description?: string
          details?: Json
          locale?: string
          name?: string
          product_id?: string
          slug?: string | null
          summary?: string
        }
        Relationships: [
          {
            foreignKeyName: "store_product_translations_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "store_products"
            referencedColumns: ["id"]
          },
        ]
      }
      store_products: {
        Row: {
          // Optional until 20261205130000_product_merchandising.sql is applied everywhere.
          bestseller_pinned?: boolean
          compare_at_price_cents?: number | null
          created_at: string
          currency: string
          id: string
          kind: string
          presentation: Json
          price_cents: number
          seo: Json
          sku: string
          slug: string
          status: string
          track_inventory: boolean
          updated_at: string
          vat_rate?: number | null
          // Optional until 20261213140000_product_facts.sql is applied.
          facts?: Json
          flavors?: Json
          // Optional until 20261220120000_product_trash.sql is applied.
          deleted_at?: string | null
          deleted_by?: string | null
          status_before_delete?: string | null
        }
        Insert: {
          bestseller_pinned?: boolean
          compare_at_price_cents?: number | null
          created_at?: string
          currency?: string
          id: string
          kind: string
          presentation?: Json
          price_cents: number
          seo?: Json
          sku: string
          slug: string
          status?: string
          track_inventory?: boolean
          updated_at?: string
          vat_rate?: number | null
          // Optional until 20261213140000_product_facts.sql is applied.
          facts?: Json
          flavors?: Json
          // Optional until 20261220120000_product_trash.sql is applied.
          deleted_at?: string | null
          deleted_by?: string | null
          status_before_delete?: string | null
        }
        Update: {
          bestseller_pinned?: boolean
          compare_at_price_cents?: number | null
          created_at?: string
          currency?: string
          id?: string
          kind?: string
          presentation?: Json
          price_cents?: number
          seo?: Json
          sku?: string
          slug?: string
          status?: string
          track_inventory?: boolean
          updated_at?: string
          vat_rate?: number | null
          // Optional until 20261213140000_product_facts.sql is applied.
          facts?: Json
          flavors?: Json
          // Optional until 20261220120000_product_trash.sql is applied.
          deleted_at?: string | null
          deleted_by?: string | null
          status_before_delete?: string | null
        }
        Relationships: []
      }
      store_profiles: {
        Row: {
          created_at: string
          full_name: string
          locale: string
          marketing_consent_at: string | null
          phone: string | null
          avatar_path?: string | null
          user_id: string
        }
        Insert: {
          created_at?: string
          full_name?: string
          locale?: string
          marketing_consent_at?: string | null
          phone?: string | null
          avatar_path?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          full_name?: string
          locale?: string
          marketing_consent_at?: string | null
          phone?: string | null
          avatar_path?: string | null
          user_id?: string
        }
        Relationships: []
      }
      store_settings: {
        Row: { id: boolean; sales_live: boolean; maintenance: boolean; maintenance_title_tr: string; maintenance_title_en: string; maintenance_message_tr: string; maintenance_message_en: string; orders_open: boolean; orders_closed_message_tr: string; orders_closed_message_en: string; announcement_tr: string; announcement_en: string; contact_phone: string; contact_email: string; whatsapp: string; instagram: string; address: string; updated_at: string; updated_by: string | null; vat_rate: number; transfer_enabled: boolean; transfer_accounts: Json; transfer_hours: number; transfer_note_tr: string; transfer_note_en: string; cod_enabled: boolean; cod_note_tr: string; cod_note_en: string; delivery_windows: Json; delivery_cutoff_minutes: number; pickup_discount_cents: number; store_lat: number | null; store_lng: number | null; delivery_free_km: number; delivery_per_km_cents: number; delivery_max_km: number | null }
        Insert: { id?: boolean; sales_live?: boolean; maintenance?: boolean; maintenance_title_tr?: string; maintenance_title_en?: string; maintenance_message_tr?: string; maintenance_message_en?: string; orders_open?: boolean; orders_closed_message_tr?: string; orders_closed_message_en?: string; announcement_tr?: string; announcement_en?: string; contact_phone?: string; contact_email?: string; whatsapp?: string; instagram?: string; address?: string; updated_at?: string; updated_by?: string | null; vat_rate?: number; transfer_enabled?: boolean; transfer_accounts?: Json; transfer_hours?: number; transfer_note_tr?: string; transfer_note_en?: string; cod_enabled?: boolean; cod_note_tr?: string; cod_note_en?: string; delivery_windows?: Json; delivery_cutoff_minutes?: number; pickup_discount_cents?: number; store_lat?: number | null; store_lng?: number | null; delivery_free_km?: number; delivery_per_km_cents?: number; delivery_max_km?: number | null }
        Update: { id?: boolean; sales_live?: boolean; maintenance?: boolean; maintenance_title_tr?: string; maintenance_title_en?: string; maintenance_message_tr?: string; maintenance_message_en?: string; orders_open?: boolean; orders_closed_message_tr?: string; orders_closed_message_en?: string; announcement_tr?: string; announcement_en?: string; contact_phone?: string; contact_email?: string; whatsapp?: string; instagram?: string; address?: string; updated_at?: string; updated_by?: string | null; vat_rate?: number; transfer_enabled?: boolean; transfer_accounts?: Json; transfer_hours?: number; transfer_note_tr?: string; transfer_note_en?: string; cod_enabled?: boolean; cod_note_tr?: string; cod_note_en?: string; delivery_windows?: Json; delivery_cutoff_minutes?: number; pickup_discount_cents?: number; store_lat?: number | null; store_lng?: number | null; delivery_free_km?: number; delivery_per_km_cents?: number; delivery_max_km?: number | null }
        Relationships: []
      }
      store_roles: {
        Row: { key: string; name: string; description: string; permissions: string[]; system: boolean; created_at: string; updated_at: string }
        Insert: { key: string; name: string; description?: string; permissions?: string[]; system?: boolean; created_at?: string; updated_at?: string }
        Update: { key?: string; name?: string; description?: string; permissions?: string[]; system?: boolean; created_at?: string; updated_at?: string }
        Relationships: []
      }
      store_staff: {
        Row: {
          active: boolean
          protected: boolean
          created_at: string
          role: string
          user_id: string
        }
        Insert: {
          active?: boolean
          protected?: boolean
          created_at?: string
          role: string
          user_id: string
        }
        Update: {
          active?: boolean
          created_at?: string
          role?: string
          user_id?: string
        }
        Relationships: []
      }
      store_stock_movements: {
        Row: {
          actor_id: string | null
          created_at: string
          delta: number
          id: string
          reason: string
          variant_id: string
        }
        Insert: {
          actor_id?: string | null
          created_at?: string
          delta: number
          id?: string
          reason: string
          variant_id: string
        }
        Update: {
          actor_id?: string | null
          created_at?: string
          delta?: number
          id?: string
          reason?: string
          variant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "store_stock_movements_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "store_variants"
            referencedColumns: ["id"]
          },
        ]
      }
      store_variants: {
        Row: {
          active: boolean
          id: string
          options: Json
          price_cents: number | null
          product_id: string
          sku: string
        }
        Insert: {
          active?: boolean
          id?: string
          options?: Json
          price_cents?: number | null
          product_id: string
          sku: string
        }
        Update: {
          active?: boolean
          id?: string
          options?: Json
          price_cents?: number | null
          product_id?: string
          sku?: string
        }
        Relationships: [
          {
            foreignKeyName: "store_variants_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "store_products"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      store_composition_options: { Args: {target:string}; Returns: {pid:string;sku:string;tr:string|null;en:string|null;available:boolean;units:number|null;sort_order:number|null}[] }
      store_save_composed_product: { Args: {input:Json;creating:boolean;components:Json}; Returns: undefined }
      store_stock_panel: { Args: Record<string, never>; Returns: Json }
      store_stock_save: { Args: { item:string; mode:string; amount:number; warning:number; revision:number }; Returns: undefined }
      store_bundle_boxes: { Args: Record<string, never>; Returns: {pid:string;boxes:Json}[] }
      store_sold_out: { Args: Record<string, never>; Returns: string[] }
      store_bestsellers: { Args: Record<string, never>; Returns: { product_id: string; rank: number }[] }
      store_change_order_status: { Args: { p_order: string; p_expected: string; p_status: string; p_note?: string }; Returns: undefined }
      store_track_order: { Args: { p_reference: string; p_code: string }; Returns: Json }
      store_record_legal_consent: { Args: { p_reference: string; p_code: string; p_version: string }; Returns: boolean }
      store_record_order_source: { Args: { p_reference: string; p_code: string; p_source: string }; Returns: boolean }
      store_product_reviews: { Args: { p_product: string }; Returns: Json }
      store_submit_review: { Args: { p_product: string; p_rating: number; p_body: string }; Returns: undefined }
      store_admin_reviews: { Args: { p_status: string }; Returns: Json }
      store_moderate_review: { Args: { p_id: string; p_status: string }; Returns: undefined }
      store_update_product_media: { Args: { input: Json }; Returns: undefined }
      store_create_product: { Args: { input: Json }; Returns: string }
      store_palais_checkout: { Args: { input: Json }; Returns: Json }
      store_box_note_history: { Args: {p_order:string}; Returns: {item_id:string;copy_no:number;revision:number;message:string;edited_at:string}[] }
      store_save_box_note: { Args: {p_order:string;p_item:string;p_copy:number;p_expected:number;p_message:string}; Returns: number }
      store_palais_photos: { Args: { target: string }; Returns: Json }
      store_create_test_order: { Args: { input: Json }; Returns: Json }
      store_check_coupon: { Args: { p_code: string; p_subtotal: number; p_email?: string | null }; Returns: Json }
      store_track: { Args: { p_kind: string; p_path: string; p_product: string | null; p_referrer: string | null; p_device: string | null; p_locale: string | null; p_ip: string | null; p_agent: string | null }; Returns: undefined }
      store_admin_analytics: { Args: { p_days: number; p_tests?: boolean; p_locale?: string }; Returns: Json }
      store_update_product: { Args: { input: Json }; Returns: undefined }
      store_my_access: { Args: Record<string, never>; Returns: Json }
      store_team: { Args: Record<string, never>; Returns: Json }
      store_team_invite: { Args: { p_email: string; p_role: string }; Returns: string }
      store_team_update: { Args: { p_user: string; p_role: string; p_active: boolean }; Returns: undefined }
      store_team_remove: { Args: { p_user: string }; Returns: undefined }
      store_team_revoke: { Args: { p_email: string }; Returns: undefined }
      store_role_save: { Args: { p_key: string | null; p_name: string; p_description: string; p_permissions: string[] }; Returns: string }
      store_role_delete: { Args: { p_key: string }; Returns: undefined }
      store_settings_save: { Args: { p: Json }; Returns: undefined }
      store_payment_settings_save: { Args: { p: Json }; Returns: undefined }
      store_delivery_hours_save: { Args: { p_windows: Json; p_cutoff: number }; Returns: undefined }
      store_pickup_discount_save: { Args: { p_cents: number }; Returns: undefined }
      store_delivery_pricing_save: { Args: { p_lat: number | null; p_lng: number | null; p_free_km: number; p_per_km_cents: number; p_max_km: number | null }; Returns: undefined }
      store_product_trash: { Args: { p_id: string }; Returns: undefined }
      store_product_restore: { Args: { p_id: string }; Returns: undefined }
      store_product_purge: { Args: { p_id: string }; Returns: undefined }
      store_mark_order_paid: { Args: { p_order: string; p_note?: string }; Returns: undefined }
      store_profile_avatar_save: { Args: { p_path: string | null }; Returns: string | null }
      store_next_sku: { Args: { p_name: string }; Returns: string }
      store_profile_save: { Args: { p_full_name: string; p_phone: string; p_locale: string; p_marketing: boolean }; Returns: undefined }
    }
    Enums: {
      [_ in never]: never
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
    Enums: {},
  },
} as const
