export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      studies: {
        Row: {
          id: string
          user_id: string
          file_name: string
          study_date: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          file_name: string
          study_date: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          file_name?: string
          study_date?: string
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      biomarkers: {
        Row: {
          id: string
          study_id: string
          user_id: string
          name: string
          normalized_name: string
          value: number
          unit: string
          ref_min: number | null
          ref_max: number | null
          created_at: string
        }
        Insert: {
          id?: string
          study_id: string
          user_id: string
          name: string
          normalized_name: string
          value: number
          unit: string
          ref_min?: number | null
          ref_max?: number | null
          created_at?: string
        }
        Update: {
          id?: string
          study_id?: string
          user_id?: string
          name?: string
          normalized_name?: string
          value?: number
          unit?: string
          ref_min?: number | null
          ref_max?: number | null
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "biomarkers_study_id_fkey"
            columns: ["study_id"]
            isOneToOne: false
            referencedRelation: "studies"
            referencedColumns: ["id"]
          }
        ]
      }
      user_settings: {
        Row: {
          id: string
          user_id: string
          openai_api_key_encrypted: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          openai_api_key_encrypted?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          openai_api_key_encrypted?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: []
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

// Helper types
export type Study = Database['public']['Tables']['studies']['Row']
export type Biomarker = Database['public']['Tables']['biomarkers']['Row']
export type UserSettings = Database['public']['Tables']['user_settings']['Row']
