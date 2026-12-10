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
      cadastros: {
        Row: {
          aceite_comunicacoes: boolean | null
          aceite_termos: boolean
          aplique: string
          created_at: string
          declara_maioridade: boolean | null
          dia: string | null
          email: string
          id: string
          loja: string | null
          moldura: string
          nome: string
          palavra: string | null
          telefone: string
          versao_termo: string
        }
        ComputedFields: never
        Insert: {
          aceite_comunicacoes?: boolean | null
          aceite_termos: boolean
          aplique?: string
          created_at?: string
          declara_maioridade?: boolean | null
          dia?: never
          email: string
          id?: string
          loja?: string | null
          moldura: string
          nome: string
          palavra?: string | null
          telefone: string
          versao_termo: string
        }
        Update: {
          aceite_comunicacoes?: boolean | null
          aceite_termos?: boolean
          aplique?: string
          created_at?: string
          declara_maioridade?: boolean | null
          dia?: never
          email?: string
          id?: string
          loja?: string | null
          moldura?: string
          nome?: string
          palavra?: string | null
          telefone?: string
          versao_termo?: string
        }
        Relationships: []
      }
      configuracoes: {
        Row: {
          atualizado_em: string
          atualizado_por: string | null
          atualizado_por_email: string | null
          dados: NonNullable<Json>
          id: number
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          atualizado_por?: string | null
          atualizado_por_email?: string | null
          dados: NonNullable<Json>
          id: number
        }
        Update: {
          atualizado_em?: string
          atualizado_por?: string | null
          atualizado_por_email?: string | null
          dados?: NonNullable<Json>
          id?: number
        }
        Relationships: []
      }
      configuracoes_historico: {
        Row: {
          dados: NonNullable<Json>
          id: string
          salvo_em: string
          salvo_por: string | null
          salvo_por_email: string | null
        }
        ComputedFields: never
        Insert: {
          dados: NonNullable<Json>
          id?: string
          salvo_em?: string
          salvo_por?: string | null
          salvo_por_email?: string | null
        }
        Update: {
          dados?: NonNullable<Json>
          id?: string
          salvo_em?: string
          salvo_por?: string | null
          salvo_por_email?: string | null
        }
        Relationships: []
      }
      cupons: {
        Row: {
          cadastro_id: string | null
          codigo: string
          created_at: string
          id: string
          usado_em: string | null
        }
        ComputedFields: never
        Insert: {
          cadastro_id?: string | null
          codigo: string
          created_at?: string
          id?: string
          usado_em?: string | null
        }
        Update: {
          cadastro_id?: string | null
          codigo?: string
          created_at?: string
          id?: string
          usado_em?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "cupons_cadastro_id_fkey"
            columns: ["cadastro_id"]
            isOneToOne: false
            referencedRelation: "cadastros"
            referencedColumns: ["id"]
          },
        ]
      }
      erros_app: {
        Row: {
          created_at: string
          detalhe: string
          etapa: string
          id: string
          loja: string | null
          mensagem: string
          modelo_tela: string
          navegador: string
          plataforma: string
          versao_app: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          detalhe?: string
          etapa: string
          id?: string
          loja?: string | null
          mensagem: string
          modelo_tela: string
          navegador: string
          plataforma: string
          versao_app: string
        }
        Update: {
          created_at?: string
          detalhe?: string
          etapa?: string
          id?: string
          loja?: string | null
          mensagem?: string
          modelo_tela?: string
          navegador?: string
          plataforma?: string
          versao_app?: string
        }
        Relationships: []
      }
      eventos: {
        Row: {
          aplique: string | null
          created_at: string
          dia: string | null
          id: string
          loja: string | null
          modo: string | null
          moldura: string | null
          palavra: string | null
          plataforma: string
          tipo: string
        }
        ComputedFields: never
        Insert: {
          aplique?: string | null
          created_at?: string
          dia?: never
          id?: string
          loja?: string | null
          modo?: string | null
          moldura?: string | null
          palavra?: string | null
          plataforma?: string
          tipo: string
        }
        Update: {
          aplique?: string | null
          created_at?: string
          dia?: never
          id?: string
          loja?: string | null
          modo?: string | null
          moldura?: string | null
          palavra?: string | null
          plataforma?: string
          tipo?: string
        }
        Relationships: []
      }
      lojas: {
        Row: {
          ajustes: NonNullable<Json>
          ativa: boolean
          cidade: string
          codigo: string
          created_at: string
          id: string
          nome: string
          uf: string
        }
        ComputedFields: never
        Insert: {
          ajustes?: NonNullable<Json>
          ativa?: boolean
          cidade: string
          codigo: string
          created_at?: string
          id?: string
          nome: string
          uf: string
        }
        Update: {
          ajustes?: NonNullable<Json>
          ativa?: boolean
          cidade?: string
          codigo?: string
          created_at?: string
          id?: string
          nome?: string
          uf?: string
        }
        Relationships: []
      }
      produtos: {
        Row: {
          ativo: boolean
          created_at: string
          destaque: boolean
          id: string
          imagem_url: string
          link: string
          lojas: string[]
          nome: string
          ordem: number
          palavras: string[]
          preco_texto: string | null
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          created_at?: string
          destaque?: boolean
          id?: string
          imagem_url: string
          link: string
          lojas?: string[]
          nome: string
          ordem?: number
          palavras?: string[]
          preco_texto?: string | null
        }
        Update: {
          ativo?: boolean
          created_at?: string
          destaque?: boolean
          id?: string
          imagem_url?: string
          link?: string
          lojas?: string[]
          nome?: string
          ordem?: number
          palavras?: string[]
          preco_texto?: string | null
        }
        Relationships: []
      }
      solicitacoes_lgpd: {
        Row: {
          concluida_em: string | null
          created_at: string
          dia: string | null
          email: string
          id: string
          mensagem: string
          nota_interna: string
          status: string
          telefone: string
          tipo: string
        }
        ComputedFields: never
        Insert: {
          concluida_em?: string | null
          created_at?: string
          dia?: string | null
          email: string
          id?: string
          mensagem?: string
          nota_interna?: string
          status?: string
          telefone: string
          tipo: string
        }
        Update: {
          concluida_em?: string | null
          created_at?: string
          dia?: string | null
          email?: string
          id?: string
          mensagem?: string
          nota_interna?: string
          status?: string
          telefone?: string
          tipo?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      cadastros_totais_loja: {
        Row: {
          loja: string | null
          total: number | null
        }
        ComputedFields: never
        Relationships: []
      }
    }
    Functions: {
      e_dono_do_app: { Args: Record<PropertyKey, never>; Returns: boolean }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      metricas: {
        Args: { fim?: string; inicio?: string; p_loja?: string }
        Returns: Json
      }
      registrar_cadastro: {
        Args: {
          p_aceite_comunicacoes?: boolean
          p_aceite_termos: boolean
          p_aplique?: string
          p_dry_run?: boolean
          p_email: string
          p_loja?: string
          p_maioridade?: boolean
          p_moldura?: string
          p_nome: string
          p_palavra?: string
          p_telefone: string
          p_versao_termo: string
        }
        Returns: Json
      }
      resumo_erros_app: {
        Args: {
          p_etapa?: string
          p_fim?: string
          p_inicio?: string
          p_loja?: string
          p_plataforma?: string
        }
        Returns: Json
      }
      zerar_dados_teste: { Args: Record<PropertyKey, never>; Returns: Json }
    }
    Enums: {
      app_role: "admin"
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
      app_role: ["admin"],
    },
  },
} as const
