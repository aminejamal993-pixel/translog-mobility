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
    PostgrestVersion: "17.2"
  }
  public: {
    Tables: {
      app_users: {
        Row: {
          auth_user_id: string | null
          avatar_initials: string
          company_id: string | null
          created_at: string
          email: string
          id: string
          is_suspended: boolean
          loyalty_points: number
          name: string
          phone: string
          phone_verified: boolean
          role: string
        }
        ComputedFields: never
        Insert: {
          auth_user_id?: string | null
          avatar_initials: string
          company_id?: string | null
          created_at?: string
          email: string
          id: string
          is_suspended?: boolean
          loyalty_points?: number
          name: string
          phone: string
          phone_verified?: boolean
          role: string
        }
        Update: {
          auth_user_id?: string | null
          avatar_initials?: string
          company_id?: string | null
          created_at?: string
          email?: string
          id?: string
          is_suspended?: boolean
          loyalty_points?: number
          name?: string
          phone?: string
          phone_verified?: boolean
          role?: string
        }
        Relationships: [
          {
            foreignKeyName: "app_users_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      booking_stops: {
        Row: {
          address: string
          booking_id: string
          coordinate: NonNullable<Json>
          id: string
          stop_order: number
        }
        ComputedFields: never
        Insert: {
          address: string
          booking_id: string
          coordinate: NonNullable<Json>
          id: string
          stop_order: number
        }
        Update: {
          address?: string
          booking_id?: string
          coordinate?: NonNullable<Json>
          id?: string
          stop_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "booking_stops_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
        ]
      }
      bookings: {
        Row: {
          cargo_details: Json | null
          client_id: string
          client_name: string
          company_id: string | null
          created_at: string
          destination_address: string
          destination_coord: NonNullable<Json>
          distance_km: number
          driver_current_coord: Json | null
          driver_id: string | null
          driver_name: string | null
          estimated_duration_min: number
          id: string
          is_immediate: boolean
          is_quote_request: boolean
          moto_details: Json | null
          moving_details: Json | null
          origin_address: string
          origin_coord: NonNullable<Json>
          payment_method: string
          payment_status: string
          price_breakdown: NonNullable<Json>
          promo_code_used: string | null
          proof_of_delivery: NonNullable<Json>
          reference: string
          route_optimized: boolean
          scheduled_at: string
          service: string
          status: string
          updated_at: string
          vehicle_id: string | null
          vehicle_type_id: string
          vehicle_type_name: string
        }
        ComputedFields: never
        Insert: {
          cargo_details?: Json | null
          client_id: string
          client_name: string
          company_id?: string | null
          created_at?: string
          destination_address: string
          destination_coord: NonNullable<Json>
          distance_km: number
          driver_current_coord?: Json | null
          driver_id?: string | null
          driver_name?: string | null
          estimated_duration_min: number
          id: string
          is_immediate?: boolean
          is_quote_request?: boolean
          moto_details?: Json | null
          moving_details?: Json | null
          origin_address: string
          origin_coord: NonNullable<Json>
          payment_method: string
          payment_status: string
          price_breakdown: NonNullable<Json>
          promo_code_used?: string | null
          proof_of_delivery: NonNullable<Json>
          reference: string
          route_optimized?: boolean
          scheduled_at: string
          service: string
          status: string
          updated_at?: string
          vehicle_id?: string | null
          vehicle_type_id: string
          vehicle_type_name: string
        }
        Update: {
          cargo_details?: Json | null
          client_id?: string
          client_name?: string
          company_id?: string | null
          created_at?: string
          destination_address?: string
          destination_coord?: NonNullable<Json>
          distance_km?: number
          driver_current_coord?: Json | null
          driver_id?: string | null
          driver_name?: string | null
          estimated_duration_min?: number
          id?: string
          is_immediate?: boolean
          is_quote_request?: boolean
          moto_details?: Json | null
          moving_details?: Json | null
          origin_address?: string
          origin_coord?: NonNullable<Json>
          payment_method?: string
          payment_status?: string
          price_breakdown?: NonNullable<Json>
          promo_code_used?: string | null
          proof_of_delivery?: NonNullable<Json>
          reference?: string
          route_optimized?: boolean
          scheduled_at?: string
          service?: string
          status?: string
          updated_at?: string
          vehicle_id?: string | null
          vehicle_type_id?: string
          vehicle_type_name?: string
        }
        Relationships: [
          {
            foreignKeyName: "bookings_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_driver_id_fkey"
            columns: ["driver_id"]
            isOneToOne: false
            referencedRelation: "drivers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_vehicle_id_fkey"
            columns: ["vehicle_id"]
            isOneToOne: false
            referencedRelation: "vehicles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_vehicle_type_id_fkey"
            columns: ["vehicle_type_id"]
            isOneToOne: false
            referencedRelation: "vehicle_types"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_messages: {
        Row: {
          booking_id: string
          created_at: string
          id: string
          sender_id: string
          sender_name: string
          sender_role: string
          text: string
        }
        ComputedFields: never
        Insert: {
          booking_id: string
          created_at?: string
          id: string
          sender_id: string
          sender_name: string
          sender_role: string
          text: string
        }
        Update: {
          booking_id?: string
          created_at?: string
          id?: string
          sender_id?: string
          sender_name?: string
          sender_role?: string
          text?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_messages_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chat_messages_sender_id_fkey"
            columns: ["sender_id"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
        ]
      }
      companies: {
        Row: {
          active_orders_count: number
          address: string
          collaborators: string[]
          created_at: string
          id: string
          monthly_budget_mad: number
          name: string
          spent_this_month_mad: number
          tax_id: string
        }
        ComputedFields: never
        Insert: {
          active_orders_count?: number
          address: string
          collaborators?: string[]
          created_at?: string
          id: string
          monthly_budget_mad?: number
          name: string
          spent_this_month_mad?: number
          tax_id: string
        }
        Update: {
          active_orders_count?: number
          address?: string
          collaborators?: string[]
          created_at?: string
          id?: string
          monthly_budget_mad?: number
          name?: string
          spent_this_month_mad?: number
          tax_id?: string
        }
        Relationships: []
      }
      complaints: {
        Row: {
          booking_id: string
          booking_ref: string
          created_at: string
          description: string
          id: string
          resolution_note: string | null
          status: string
          subject: string
          user_id: string
          user_name: string
        }
        ComputedFields: never
        Insert: {
          booking_id: string
          booking_ref: string
          created_at?: string
          description: string
          id: string
          resolution_note?: string | null
          status: string
          subject: string
          user_id: string
          user_name: string
        }
        Update: {
          booking_id?: string
          booking_ref?: string
          created_at?: string
          description?: string
          id?: string
          resolution_note?: string | null
          status?: string
          subject?: string
          user_id?: string
          user_name?: string
        }
        Relationships: [
          {
            foreignKeyName: "complaints_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "complaints_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
        ]
      }
      driver_documents: {
        Row: {
          driver_id: string
          expiry_date: string
          id: string
          label: string
          reference_number: string
          status: string
          type: string
        }
        ComputedFields: never
        Insert: {
          driver_id: string
          expiry_date: string
          id: string
          label: string
          reference_number: string
          status: string
          type: string
        }
        Update: {
          driver_id?: string
          expiry_date?: string
          id?: string
          label?: string
          reference_number?: string
          status?: string
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "driver_documents_driver_id_fkey"
            columns: ["driver_id"]
            isOneToOne: false
            referencedRelation: "drivers"
            referencedColumns: ["id"]
          },
        ]
      }
      drivers: {
        Row: {
          commission_rate: number
          id: string
          is_online: boolean
          is_verified: boolean
          location: NonNullable<Json>
          name: string
          phone: string
          rating: number
          services: string[]
          total_earnings_mad: number
          total_trips: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          commission_rate?: number
          id: string
          is_online?: boolean
          is_verified?: boolean
          location: NonNullable<Json>
          name: string
          phone: string
          rating?: number
          services?: string[]
          total_earnings_mad?: number
          total_trips?: number
          user_id: string
        }
        Update: {
          commission_rate?: number
          id?: string
          is_online?: boolean
          is_verified?: boolean
          location?: NonNullable<Json>
          name?: string
          phone?: string
          rating?: number
          services?: string[]
          total_earnings_mad?: number
          total_trips?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "drivers_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
        ]
      }
      invoices: {
        Row: {
          amount_ht_mad: number
          amount_ttc_mad: number
          booking_id: string
          booking_ref: string
          client_name: string
          company_name: string | null
          id: string
          invoice_number: string
          issued_at: string
          tva_mad: number
        }
        ComputedFields: never
        Insert: {
          amount_ht_mad: number
          amount_ttc_mad: number
          booking_id: string
          booking_ref: string
          client_name: string
          company_name?: string | null
          id: string
          invoice_number: string
          issued_at?: string
          tva_mad: number
        }
        Update: {
          amount_ht_mad?: number
          amount_ttc_mad?: number
          booking_id?: string
          booking_ref?: string
          client_name?: string
          company_name?: string | null
          id?: string
          invoice_number?: string
          issued_at?: string
          tva_mad?: number
        }
        Relationships: [
          {
            foreignKeyName: "invoices_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          body: string
          booking_id: string | null
          created_at: string
          id: string
          read: boolean
          title: string
          type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          booking_id?: string | null
          created_at?: string
          id: string
          read?: boolean
          title: string
          type: string
          user_id: string
        }
        Update: {
          body?: string
          booking_id?: string | null
          created_at?: string
          id?: string
          read?: boolean
          title?: string
          type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
        ]
      }
      payments: {
        Row: {
          amount_mad: number
          booking_id: string
          booking_ref: string
          client_id: string
          commission_mad: number
          created_at: string
          id: string
          method: string
          status: string
        }
        ComputedFields: never
        Insert: {
          amount_mad: number
          booking_id: string
          booking_ref: string
          client_id: string
          commission_mad: number
          created_at?: string
          id: string
          method: string
          status: string
        }
        Update: {
          amount_mad?: number
          booking_id?: string
          booking_ref?: string
          client_id?: string
          commission_mad?: number
          created_at?: string
          id?: string
          method?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "payments_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
        ]
      }
      pricing_rules: {
        Row: {
          base_fare_mad: number
          commission_pct: number
          label: string
          per_km_mad: number
          per_min_mad: number
          service: string
        }
        ComputedFields: never
        Insert: {
          base_fare_mad: number
          commission_pct: number
          label: string
          per_km_mad: number
          per_min_mad: number
          service: string
        }
        Update: {
          base_fare_mad?: number
          commission_pct?: number
          label?: string
          per_km_mad?: number
          per_min_mad?: number
          service?: string
        }
        Relationships: []
      }
      promotions: {
        Row: {
          applicable_services: string[]
          code: string
          description: string
          discount_pct: number
          expires_at: string
          id: string
          is_active: boolean
          max_discount_mad: number
          title: string
        }
        ComputedFields: never
        Insert: {
          applicable_services?: string[]
          code: string
          description: string
          discount_pct: number
          expires_at: string
          id: string
          is_active?: boolean
          max_discount_mad: number
          title: string
        }
        Update: {
          applicable_services?: string[]
          code?: string
          description?: string
          discount_pct?: number
          expires_at?: string
          id?: string
          is_active?: boolean
          max_discount_mad?: number
          title?: string
        }
        Relationships: []
      }
      quote_offers: {
        Row: {
          booking_id: string
          created_at: string
          driver_id: string
          driver_name: string
          driver_rating: number
          estimated_arrival_min: number
          id: string
          note: string
          proposed_price_mad: number
          status: string
          vehicle_label: string
        }
        ComputedFields: never
        Insert: {
          booking_id: string
          created_at?: string
          driver_id: string
          driver_name: string
          driver_rating: number
          estimated_arrival_min: number
          id: string
          note: string
          proposed_price_mad: number
          status: string
          vehicle_label: string
        }
        Update: {
          booking_id?: string
          created_at?: string
          driver_id?: string
          driver_name?: string
          driver_rating?: number
          estimated_arrival_min?: number
          id?: string
          note?: string
          proposed_price_mad?: number
          status?: string
          vehicle_label?: string
        }
        Relationships: [
          {
            foreignKeyName: "quote_offers_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quote_offers_driver_id_fkey"
            columns: ["driver_id"]
            isOneToOne: false
            referencedRelation: "drivers"
            referencedColumns: ["id"]
          },
        ]
      }
      reviews: {
        Row: {
          booking_id: string
          client_id: string
          client_name: string
          comment: string
          created_at: string
          driver_id: string
          id: string
          rating: number
          tags: string[]
        }
        ComputedFields: never
        Insert: {
          booking_id: string
          client_id: string
          client_name: string
          comment: string
          created_at?: string
          driver_id: string
          id: string
          rating: number
          tags?: string[]
        }
        Update: {
          booking_id?: string
          client_id?: string
          client_name?: string
          comment?: string
          created_at?: string
          driver_id?: string
          id?: string
          rating?: number
          tags?: string[]
        }
        Relationships: [
          {
            foreignKeyName: "reviews_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reviews_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reviews_driver_id_fkey"
            columns: ["driver_id"]
            isOneToOne: false
            referencedRelation: "drivers"
            referencedColumns: ["id"]
          },
        ]
      }
      saved_addresses: {
        Row: {
          address: string
          coord: NonNullable<Json>
          icon: string
          id: string
          label: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          address: string
          coord: NonNullable<Json>
          icon: string
          id: string
          label: string
          user_id?: string | null
        }
        Update: {
          address?: string
          coord?: NonNullable<Json>
          icon?: string
          id?: string
          label?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "saved_addresses_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
        ]
      }
      vehicle_types: {
        Row: {
          base_multiplier: number
          capacity_label: string
          icon_name: string
          id: string
          max_volume_m3: number
          max_weight_kg: number
          name: string
          service: string
          subtitle: string
        }
        ComputedFields: never
        Insert: {
          base_multiplier?: number
          capacity_label: string
          icon_name: string
          id: string
          max_volume_m3: number
          max_weight_kg: number
          name: string
          service: string
          subtitle: string
        }
        Update: {
          base_multiplier?: number
          capacity_label?: string
          icon_name?: string
          id?: string
          max_volume_m3?: number
          max_weight_kg?: number
          name?: string
          service?: string
          subtitle?: string
        }
        Relationships: []
      }
      vehicles: {
        Row: {
          brand_model: string
          color: string
          driver_id: string
          id: string
          is_active: boolean
          max_volume_m3: number
          max_weight_kg: number
          plate_number: string
          service: string
          type_id: string
        }
        ComputedFields: never
        Insert: {
          brand_model: string
          color: string
          driver_id: string
          id: string
          is_active?: boolean
          max_volume_m3: number
          max_weight_kg: number
          plate_number: string
          service: string
          type_id: string
        }
        Update: {
          brand_model?: string
          color?: string
          driver_id?: string
          id?: string
          is_active?: boolean
          max_volume_m3?: number
          max_weight_kg?: number
          plate_number?: string
          service?: string
          type_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "vehicles_driver_id_fkey"
            columns: ["driver_id"]
            isOneToOne: false
            referencedRelation: "drivers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vehicles_type_id_fkey"
            columns: ["type_id"]
            isOneToOne: false
            referencedRelation: "vehicle_types"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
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
