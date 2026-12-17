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
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      ambassador_records: {
        Row: {
          approved_at: string | null
          approved_by: string | null
          created_at: string
          id: string
          staff_id: string
        }
        ComputedFields: never
        Insert: {
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string
          id?: string
          staff_id: string
        }
        Update: {
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string
          id?: string
          staff_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ambassador_records_approved_by_fkey"
            columns: ["approved_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ambassador_records_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      app_settings: {
        Row: {
          key: string
          updated_at: string
          value: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          key: string
          updated_at?: string
          value: NonNullable<Json>
        }
        Update: {
          key?: string
          updated_at?: string
          value?: NonNullable<Json>
        }
        Relationships: []
      }
      audit_log: {
        Row: {
          action: string
          actor_id: string | null
          at: string
          created_at: string
          entity: string
          entity_id: string | null
          id: string
          meta: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          at?: string
          created_at?: string
          entity: string
          entity_id?: string | null
          id?: string
          meta?: NonNullable<Json>
        }
        Update: {
          action?: string
          actor_id?: string | null
          at?: string
          created_at?: string
          entity?: string
          entity_id?: string | null
          id?: string
          meta?: NonNullable<Json>
        }
        Relationships: []
      }
      business_offerings: {
        Row: {
          business_id: string
          created_at: string
          description_ar: string | null
          description_en: string | null
          display_order: number
          id: string
          is_available: boolean
          is_published: boolean
          offering_type: string
          price_label_ar: string | null
          price_label_en: string | null
          title_ar: string | null
          title_en: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          business_id: string
          created_at?: string
          description_ar?: string | null
          description_en?: string | null
          display_order?: number
          id?: string
          is_available?: boolean
          is_published?: boolean
          offering_type: string
          price_label_ar?: string | null
          price_label_en?: string | null
          title_ar?: string | null
          title_en: string
          updated_at?: string
        }
        Update: {
          business_id?: string
          created_at?: string
          description_ar?: string | null
          description_en?: string | null
          display_order?: number
          id?: string
          is_available?: boolean
          is_published?: boolean
          offering_type?: string
          price_label_ar?: string | null
          price_label_en?: string | null
          title_ar?: string | null
          title_en?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "business_offerings_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      businesses: {
        Row: {
          area: string | null
          category: string | null
          contact_email: string | null
          contact_phone: string | null
          contact_public: boolean
          created_at: string
          description_ar: string | null
          description_en: string | null
          id: string
          is_demo: boolean
          is_youth_led: boolean
          latitude: number | null
          longitude: number | null
          maps_url: string | null
          name_ar: string | null
          name_en: string | null
          owner_id: string
          photo_paths: string[]
          rejection_reason: string | null
          status: Database["public"]["Enums"]["business_status"]
        }
        ComputedFields: never
        Insert: {
          area?: string | null
          category?: string | null
          contact_email?: string | null
          contact_phone?: string | null
          contact_public?: boolean
          created_at?: string
          description_ar?: string | null
          description_en?: string | null
          id?: string
          is_demo?: boolean
          is_youth_led?: boolean
          latitude?: number | null
          longitude?: number | null
          maps_url?: string | null
          name_ar?: string | null
          name_en?: string | null
          owner_id: string
          photo_paths?: string[]
          rejection_reason?: string | null
          status?: Database["public"]["Enums"]["business_status"]
        }
        Update: {
          area?: string | null
          category?: string | null
          contact_email?: string | null
          contact_phone?: string | null
          contact_public?: boolean
          created_at?: string
          description_ar?: string | null
          description_en?: string | null
          id?: string
          is_demo?: boolean
          is_youth_led?: boolean
          latitude?: number | null
          longitude?: number | null
          maps_url?: string | null
          name_ar?: string | null
          name_en?: string | null
          owner_id?: string
          photo_paths?: string[]
          rejection_reason?: string | null
          status?: Database["public"]["Enums"]["business_status"]
        }
        Relationships: [
          {
            foreignKeyName: "businesses_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      collection_experiences: {
        Row: {
          collection_id: string
          created_at: string
          experience_id: string
          id: string
          is_demo: boolean
        }
        ComputedFields: never
        Insert: {
          collection_id: string
          created_at?: string
          experience_id: string
          id?: string
          is_demo?: boolean
        }
        Update: {
          collection_id?: string
          created_at?: string
          experience_id?: string
          id?: string
          is_demo?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "collection_experiences_collection_id_fkey"
            columns: ["collection_id"]
            isOneToOne: false
            referencedRelation: "collections"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "collection_experiences_experience_id_fkey"
            columns: ["experience_id"]
            isOneToOne: false
            referencedRelation: "experiences"
            referencedColumns: ["id"]
          },
        ]
      }
      collections: {
        Row: {
          created_at: string
          glyph: string | null
          id: string
          is_demo: boolean
          is_paused: boolean
          name_ar: string | null
          name_en: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          glyph?: string | null
          id?: string
          is_demo?: boolean
          is_paused?: boolean
          name_ar?: string | null
          name_en?: string | null
        }
        Update: {
          created_at?: string
          glyph?: string | null
          id?: string
          is_demo?: boolean
          is_paused?: boolean
          name_ar?: string | null
          name_en?: string | null
        }
        Relationships: []
      }
      contact_shares: {
        Row: {
          business_id: string
          consented_at: string
          contact_value: string
          created_at: string
          feedback_id: string
          id: string
        }
        ComputedFields: never
        Insert: {
          business_id: string
          consented_at?: string
          contact_value: string
          created_at?: string
          feedback_id: string
          id?: string
        }
        Update: {
          business_id?: string
          consented_at?: string
          contact_value?: string
          created_at?: string
          feedback_id?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "contact_shares_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contact_shares_feedback_id_fkey"
            columns: ["feedback_id"]
            isOneToOne: true
            referencedRelation: "feedback"
            referencedColumns: ["id"]
          },
        ]
      }
      destinations: {
        Row: {
          category: string | null
          created_at: string
          id: string
          is_demo: boolean
          is_paused: boolean
          is_verified: boolean
          maps_url: string | null
          name_ar: string | null
          name_en: string | null
          region_ar: string | null
          region_en: string | null
          summary_ar: string | null
          summary_en: string | null
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          created_at?: string
          id?: string
          is_demo?: boolean
          is_paused?: boolean
          is_verified?: boolean
          maps_url?: string | null
          name_ar?: string | null
          name_en?: string | null
          region_ar?: string | null
          region_en?: string | null
          summary_ar?: string | null
          summary_en?: string | null
        }
        Update: {
          category?: string | null
          created_at?: string
          id?: string
          is_demo?: boolean
          is_paused?: boolean
          is_verified?: boolean
          maps_url?: string | null
          name_ar?: string | null
          name_en?: string | null
          region_ar?: string | null
          region_en?: string | null
          summary_ar?: string | null
          summary_en?: string | null
        }
        Relationships: []
      }
      experiences: {
        Row: {
          allow_owner_stamping: boolean
          business_id: string | null
          created_at: string
          description_ar: string | null
          description_en: string | null
          destination_id: string | null
          how_to_ar: string | null
          how_to_en: string | null
          id: string
          is_demo: boolean
          stamp_border: string | null
          stamp_glyph: string | null
          stamp_ink: string | null
          stamp_shape: string | null
          stamp_text: string | null
          status: Database["public"]["Enums"]["experience_status"]
          story_ar: string | null
          story_en: string | null
          title_ar: string | null
          title_en: string | null
        }
        ComputedFields: never
        Insert: {
          allow_owner_stamping?: boolean
          business_id?: string | null
          created_at?: string
          description_ar?: string | null
          description_en?: string | null
          destination_id?: string | null
          how_to_ar?: string | null
          how_to_en?: string | null
          id?: string
          is_demo?: boolean
          stamp_border?: string | null
          stamp_glyph?: string | null
          stamp_ink?: string | null
          stamp_shape?: string | null
          stamp_text?: string | null
          status?: Database["public"]["Enums"]["experience_status"]
          story_ar?: string | null
          story_en?: string | null
          title_ar?: string | null
          title_en?: string | null
        }
        Update: {
          allow_owner_stamping?: boolean
          business_id?: string | null
          created_at?: string
          description_ar?: string | null
          description_en?: string | null
          destination_id?: string | null
          how_to_ar?: string | null
          how_to_en?: string | null
          id?: string
          is_demo?: boolean
          stamp_border?: string | null
          stamp_glyph?: string | null
          stamp_ink?: string | null
          stamp_shape?: string | null
          stamp_text?: string | null
          status?: Database["public"]["Enums"]["experience_status"]
          story_ar?: string | null
          story_en?: string | null
          title_ar?: string | null
          title_en?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "experiences_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "experiences_destination_id_fkey"
            columns: ["destination_id"]
            isOneToOne: false
            referencedRelation: "destinations"
            referencedColumns: ["id"]
          },
        ]
      }
      feedback: {
        Row: {
          comment: string | null
          created_at: string
          enjoyed_tags: string[]
          id: string
          improve_tags: string[]
          is_demo: boolean
          rating: number | null
          stamp_id: string
          visitor_id: string
          would_return: Database["public"]["Enums"]["return_intent"] | null
        }
        ComputedFields: never
        Insert: {
          comment?: string | null
          created_at?: string
          enjoyed_tags?: string[]
          id?: string
          improve_tags?: string[]
          is_demo?: boolean
          rating?: number | null
          stamp_id: string
          visitor_id: string
          would_return?: Database["public"]["Enums"]["return_intent"] | null
        }
        Update: {
          comment?: string | null
          created_at?: string
          enjoyed_tags?: string[]
          id?: string
          improve_tags?: string[]
          is_demo?: boolean
          rating?: number | null
          stamp_id?: string
          visitor_id?: string
          would_return?: Database["public"]["Enums"]["return_intent"] | null
        }
        Relationships: [
          {
            foreignKeyName: "feedback_stamp_id_fkey"
            columns: ["stamp_id"]
            isOneToOne: true
            referencedRelation: "stamps"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "feedback_visitor_id_fkey"
            columns: ["visitor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      insight_summaries: {
        Row: {
          business_id: string
          created_at: string
          generated_at: string
          id: string
          is_demo: boolean
          response_count: number
          themes: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          business_id: string
          created_at?: string
          generated_at?: string
          id?: string
          is_demo?: boolean
          response_count?: number
          themes?: NonNullable<Json>
        }
        Update: {
          business_id?: string
          created_at?: string
          generated_at?: string
          id?: string
          is_demo?: boolean
          response_count?: number
          themes?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "insight_summaries_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      pilot_notes: {
        Row: {
          author_id: string | null
          created_at: string
          id: string
          is_demo: boolean
          participants: string | null
          place: string | null
          session_date: string | null
          what_confused: string | null
          what_we_changed: string | null
          what_worked: string | null
        }
        ComputedFields: never
        Insert: {
          author_id?: string | null
          created_at?: string
          id?: string
          is_demo?: boolean
          participants?: string | null
          place?: string | null
          session_date?: string | null
          what_confused?: string | null
          what_we_changed?: string | null
          what_worked?: string | null
        }
        Update: {
          author_id?: string | null
          created_at?: string
          id?: string
          is_demo?: boolean
          participants?: string | null
          place?: string | null
          session_date?: string | null
          what_confused?: string | null
          what_we_changed?: string | null
          what_worked?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pilot_notes_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          beyond_id: string
          created_at: string
          display_name: string
          guardian_consent_at: string | null
          id: string
          is_demo: boolean
          is_minor: boolean
          is_youth: boolean
          language: string
        }
        ComputedFields: never
        Insert: {
          beyond_id: string
          created_at?: string
          display_name: string
          guardian_consent_at?: string | null
          id: string
          is_demo?: boolean
          is_minor?: boolean
          is_youth?: boolean
          language?: string
        }
        Update: {
          beyond_id?: string
          created_at?: string
          display_name?: string
          guardian_consent_at?: string | null
          id?: string
          is_demo?: boolean
          is_minor?: boolean
          is_youth?: boolean
          language?: string
        }
        Relationships: []
      }
      scan_tokens: {
        Row: {
          created_at: string
          expires_at: string
          id: string
          short_code: string
          token_hash: string
          used_at: string | null
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          expires_at: string
          id?: string
          short_code: string
          token_hash: string
          used_at?: string | null
          visitor_id: string
        }
        Update: {
          created_at?: string
          expires_at?: string
          id?: string
          short_code?: string
          token_hash?: string
          used_at?: string | null
          visitor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "scan_tokens_visitor_id_fkey"
            columns: ["visitor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      shifts: {
        Row: {
          created_at: string
          ended_at: string | null
          experience_id: string
          id: string
          staff_id: string
          started_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          ended_at?: string | null
          experience_id: string
          id?: string
          staff_id: string
          started_at?: string
        }
        Update: {
          created_at?: string
          ended_at?: string | null
          experience_id?: string
          id?: string
          staff_id?: string
          started_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "shifts_experience_id_fkey"
            columns: ["experience_id"]
            isOneToOne: false
            referencedRelation: "experiences"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shifts_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      staff_assignments: {
        Row: {
          active: boolean
          created_at: string
          experience_id: string
          id: string
          staff_id: string
          supervisor_name: string | null
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          experience_id: string
          id?: string
          staff_id: string
          supervisor_name?: string | null
        }
        Update: {
          active?: boolean
          created_at?: string
          experience_id?: string
          id?: string
          staff_id?: string
          supervisor_name?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "staff_assignments_experience_id_fkey"
            columns: ["experience_id"]
            isOneToOne: false
            referencedRelation: "experiences"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "staff_assignments_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      stamps: {
        Row: {
          created_at: string
          experience_id: string
          id: string
          is_demo: boolean
          issued_at: string
          issued_by: string | null
          method: Database["public"]["Enums"]["stamp_method"]
          shift_id: string | null
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          experience_id: string
          id?: string
          is_demo?: boolean
          issued_at?: string
          issued_by?: string | null
          method: Database["public"]["Enums"]["stamp_method"]
          shift_id?: string | null
          visitor_id: string
        }
        Update: {
          created_at?: string
          experience_id?: string
          id?: string
          is_demo?: boolean
          issued_at?: string
          issued_by?: string | null
          method?: Database["public"]["Enums"]["stamp_method"]
          shift_id?: string | null
          visitor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "stamps_experience_id_fkey"
            columns: ["experience_id"]
            isOneToOne: false
            referencedRelation: "experiences"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stamps_issued_by_fkey"
            columns: ["issued_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stamps_shift_id_fkey"
            columns: ["shift_id"]
            isOneToOne: false
            referencedRelation: "shifts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stamps_visitor_id_fkey"
            columns: ["visitor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          status: Database["public"]["Enums"]["role_status"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          status?: Database["public"]["Enums"]["role_status"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          status?: Database["public"]["Enums"]["role_status"]
          user_id?: string
        }
        Relationships: []
      }
      youth_applications: {
        Row: {
          applicant_id: string
          created_at: string
          id: string
          note: string | null
          opportunity_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          applicant_id: string
          created_at?: string
          id?: string
          note?: string | null
          opportunity_id: string
          status?: string
        }
        Update: {
          applicant_id?: string
          created_at?: string
          id?: string
          note?: string | null
          opportunity_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "youth_applications_applicant_id_fkey"
            columns: ["applicant_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "youth_applications_opportunity_id_fkey"
            columns: ["opportunity_id"]
            isOneToOne: false
            referencedRelation: "youth_opportunities"
            referencedColumns: ["id"]
          },
        ]
      }
      youth_opportunities: {
        Row: {
          area: string | null
          category: string
          created_at: string
          created_by: string
          description_ar: string | null
          description_en: string
          eligibility_ar: string | null
          eligibility_en: string | null
          end_date: string | null
          id: string
          is_demo: boolean
          organizer_business_id: string | null
          skills_ar: string | null
          skills_en: string | null
          start_date: string | null
          status: string
          supervisor_label: string | null
          title_ar: string | null
          title_en: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          area?: string | null
          category?: string
          created_at?: string
          created_by: string
          description_ar?: string | null
          description_en: string
          eligibility_ar?: string | null
          eligibility_en?: string | null
          end_date?: string | null
          id?: string
          is_demo?: boolean
          organizer_business_id?: string | null
          skills_ar?: string | null
          skills_en?: string | null
          start_date?: string | null
          status?: string
          supervisor_label?: string | null
          title_ar?: string | null
          title_en: string
          updated_at?: string
        }
        Update: {
          area?: string | null
          category?: string
          created_at?: string
          created_by?: string
          description_ar?: string | null
          description_en?: string
          eligibility_ar?: string | null
          eligibility_en?: string | null
          end_date?: string | null
          id?: string
          is_demo?: boolean
          organizer_business_id?: string | null
          skills_ar?: string | null
          skills_en?: string | null
          start_date?: string | null
          status?: string
          supervisor_label?: string | null
          title_ar?: string | null
          title_en?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "youth_opportunities_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "youth_opportunities_organizer_business_id_fkey"
            columns: ["organizer_business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      business_feedback: {
        Row: {
          business_id: string | null
          comment: string | null
          enjoyed_tags: string[] | null
          experience_id: string | null
          id: string | null
          improve_tags: string[] | null
          is_demo: boolean | null
          rating: number | null
          submitted_on: string | null
          would_return: Database["public"]["Enums"]["return_intent"] | null
        }
        ComputedFields: never
        Relationships: []
      }
      businesses_public: {
        Row: {
          area: string | null
          category: string | null
          contact_email: string | null
          contact_phone: string | null
          description_ar: string | null
          description_en: string | null
          id: string | null
          is_demo: boolean | null
          is_youth_led: boolean | null
          latitude: number | null
          longitude: number | null
          maps_url: string | null
          name_ar: string | null
          name_en: string | null
          photo_paths: string[] | null
        }
        ComputedFields: never
        Relationships: []
      }
    }
    Functions: {
      business_feedback_rows: {
        Args: Record<PropertyKey, never>
        Returns: {
          business_id: string
          comment: string
          enjoyed_tags: string[]
          experience_id: string
          id: string
          improve_tags: string[]
          is_demo: boolean
          rating: number
          submitted_on: string
          would_return: Database["public"]["Enums"]["return_intent"]
        }[]
      }
      business_photos: { Args: { _business_id: string }; Returns: string[] }
      business_stamp_days: {
        Args: { _business_id: string }
        Returns: {
          day: string
          stamps: number
        }[]
      }
      close_stale_shifts: { Args: { _staff_id: string }; Returns: undefined }
      end_shift: { Args: { _staff_id: string }; Returns: Json }
      evidence_counts: { Args: { _include_demo: boolean }; Returns: Json }
      experience_story: {
        Args: { _experience_id: string }
        Returns: {
          story_ar: string
          story_en: string
        }[]
      }
      generate_beyond_id: { Args: Record<PropertyKey, never>; Returns: string }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      has_role_request: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      load_demo_data: {
        Args: { _owner: string; _staff: string; _visitor: string }
        Returns: undefined
      }
      my_recent_stamps: {
        Args: { _experience_id: string; _shift_id: string }
        Returns: {
          first_name: string
          id: string
          issued_at: string
          method: Database["public"]["Enums"]["stamp_method"]
        }[]
      }
      my_shift_timeline: {
        Args: Record<PropertyKey, never>
        Returns: {
          ended_at: string
          experience_id: string
          shift_id: string
          stamp_count: number
          started_at: string
          title_ar: string
          title_en: string
        }[]
      }
      my_staff_totals: {
        Args: Record<PropertyKey, never>
        Returns: {
          finished_seconds: number
          finished_shifts: number
          places_covered: number
          stamps_issued: number
        }[]
      }
      own_feedback_business: { Args: { _feedback_id: string }; Returns: string }
      redeem_stamp: {
        Args: {
          _actor_id: string
          _beyond_id: string
          _code: string
          _method: Database["public"]["Enums"]["stamp_method"]
          _owner_experience_id: string
          _token_hash: string
        }
        Returns: Json
      }
      remove_demo_data: { Args: Record<PropertyKey, never>; Returns: string[] }
      start_shift: {
        Args: { _experience_id: string; _staff_id: string }
        Returns: Json
      }
      verified_business_rows: {
        Args: Record<PropertyKey, never>
        Returns: {
          area: string
          category: string
          contact_email: string
          contact_phone: string
          description_ar: string
          description_en: string
          id: string
          is_demo: boolean
          is_youth_led: boolean
          latitude: number
          longitude: number
          maps_url: string
          name_ar: string
          name_en: string
          photo_paths: string[]
        }[]
      }
    }
    Enums: {
      app_role: "visitor" | "business" | "staff" | "admin"
      business_status: "pending" | "verified" | "rejected"
      experience_status: "draft" | "live" | "paused"
      return_intent: "yes" | "maybe" | "no"
      role_status: "pending" | "active" | "rejected"
      stamp_method: "qr" | "code"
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
      app_role: ["visitor", "business", "staff", "admin"],
      business_status: ["pending", "verified", "rejected"],
      experience_status: ["draft", "live", "paused"],
      return_intent: ["yes", "maybe", "no"],
      role_status: ["pending", "active", "rejected"],
      stamp_method: ["qr", "code"],
    },
  },
} as const
