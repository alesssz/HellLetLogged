
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "public": {
          Tables: {
            "allowlist": {
                  Row: {
                    "created_at": string,"email": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"email": string
                  }
                  Update: {
                    "created_at"?: string,"email"?: string
                  }
                  Relationships: [
                    
                  ]
                },"clan_tags": {
                  Row: {
                    "tag": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "tag": string,"user_id"?: string
                  }
                  Update: {
                    "tag"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "clan_tags_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"maps": {
                  Row: {
                    "hidden": boolean,"kind": string,"name": string
                  }
                  ComputedFields: never
                  Insert: {
                    "hidden"?: boolean,"kind": string,"name": string
                  }
                  Update: {
                    "hidden"?: boolean,"kind"?: string,"name"?: string
                  }
                  Relationships: [
                    
                  ]
                },"matches": {
                  Row: {
                    "abilities_used": number | null,"accuracy": number | null,"artillery_deaths": number | null,"artillery_kills": number | null,"at_gun_kills": number | null,"at_guns_built": number | null,"attack_score": number | null,"average_life": number | null,"bandages_used": number | null,"commander_kills": number | null,"created_at": string,"date": string,"deaths": number,"defence_score": number | null,"deploys_at_airhead": number | null,"deploys_at_base": number | null,"deploys_at_garrison": number | null,"deploys_at_half_track": number | null,"deploys_at_outpost": number | null,"fuel_spent": number | null,"garrisons_destroyed": number | null,"grenade_kills": number | null,"grenades_thrown": number | null,"headshots": number | null,"id": string,"infantry_kills": number,"kd_ratio": number | null,"kill_score": number | null,"kill_streak": number | null,"kills_in_vehicle": number | null,"level": number | null,"longest_headshot": number | null,"longest_kill": number | null,"longest_life": number | null,"manpower_spent": number | null,"map": string,"match": number,"melee_deaths": number | null,"melee_kills": number | null,"mine_kills": number | null,"munitions_spent": number | null,"nemesis": string | null,"nemesis_kills": number | null,"nodes_built": number | null,"note": string | null,"officer_kills": number | null,"outposts_destroyed": number | null,"party": string,"result": string,"revives": number | null,"roadkills": number | null,"role": string,"satchel_kills": number | null,"sector_captures": number | null,"server": string | null,"shortest_life": number | null,"shots_fired": number | null,"shots_hit": number | null,"squad_score": number | null,"structures_built": number | null,"structures_destroyed": number | null,"supplies_delivered": number | null,"support_score": number | null,"team_kills": number | null,"times_bandaged": number | null,"times_given_up": number | null,"times_revived": number | null,"type": string,"user_id": string,"vehicle_kills": number | null,"victim": string | null,"victim_kills": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "abilities_used"?: number | null,"accuracy"?: number | null,"artillery_deaths"?: number | null,"artillery_kills"?: number | null,"at_gun_kills"?: number | null,"at_guns_built"?: number | null,"attack_score"?: number | null,"average_life"?: number | null,"bandages_used"?: number | null,"commander_kills"?: number | null,"created_at"?: string,"date": string,"deaths": number,"defence_score"?: number | null,"deploys_at_airhead"?: number | null,"deploys_at_base"?: number | null,"deploys_at_garrison"?: number | null,"deploys_at_half_track"?: number | null,"deploys_at_outpost"?: number | null,"fuel_spent"?: number | null,"garrisons_destroyed"?: number | null,"grenade_kills"?: number | null,"grenades_thrown"?: number | null,"headshots"?: number | null,"id"?: string,"infantry_kills": number,"kd_ratio"?: number | null,"kill_score"?: number | null,"kill_streak"?: number | null,"kills_in_vehicle"?: number | null,"level"?: number | null,"longest_headshot"?: number | null,"longest_kill"?: number | null,"longest_life"?: number | null,"manpower_spent"?: number | null,"map": string,"match": number,"melee_deaths"?: number | null,"melee_kills"?: number | null,"mine_kills"?: number | null,"munitions_spent"?: number | null,"nemesis"?: string | null,"nemesis_kills"?: number | null,"nodes_built"?: number | null,"note"?: string | null,"officer_kills"?: number | null,"outposts_destroyed"?: number | null,"party": string,"result": string,"revives"?: number | null,"roadkills"?: number | null,"role": string,"satchel_kills"?: number | null,"sector_captures"?: number | null,"server"?: string | null,"shortest_life"?: number | null,"shots_fired"?: number | null,"shots_hit"?: number | null,"squad_score"?: number | null,"structures_built"?: number | null,"structures_destroyed"?: number | null,"supplies_delivered"?: number | null,"support_score"?: number | null,"team_kills"?: number | null,"times_bandaged"?: number | null,"times_given_up"?: number | null,"times_revived"?: number | null,"type": string,"user_id"?: string,"vehicle_kills"?: number | null,"victim"?: string | null,"victim_kills"?: number | null
                  }
                  Update: {
                    "abilities_used"?: number | null,"accuracy"?: number | null,"artillery_deaths"?: number | null,"artillery_kills"?: number | null,"at_gun_kills"?: number | null,"at_guns_built"?: number | null,"attack_score"?: number | null,"average_life"?: number | null,"bandages_used"?: number | null,"commander_kills"?: number | null,"created_at"?: string,"date"?: string,"deaths"?: number,"defence_score"?: number | null,"deploys_at_airhead"?: number | null,"deploys_at_base"?: number | null,"deploys_at_garrison"?: number | null,"deploys_at_half_track"?: number | null,"deploys_at_outpost"?: number | null,"fuel_spent"?: number | null,"garrisons_destroyed"?: number | null,"grenade_kills"?: number | null,"grenades_thrown"?: number | null,"headshots"?: number | null,"id"?: string,"infantry_kills"?: number,"kd_ratio"?: number | null,"kill_score"?: number | null,"kill_streak"?: number | null,"kills_in_vehicle"?: number | null,"level"?: number | null,"longest_headshot"?: number | null,"longest_kill"?: number | null,"longest_life"?: number | null,"manpower_spent"?: number | null,"map"?: string,"match"?: number,"melee_deaths"?: number | null,"melee_kills"?: number | null,"mine_kills"?: number | null,"munitions_spent"?: number | null,"nemesis"?: string | null,"nemesis_kills"?: number | null,"nodes_built"?: number | null,"note"?: string | null,"officer_kills"?: number | null,"outposts_destroyed"?: number | null,"party"?: string,"result"?: string,"revives"?: number | null,"roadkills"?: number | null,"role"?: string,"satchel_kills"?: number | null,"sector_captures"?: number | null,"server"?: string | null,"shortest_life"?: number | null,"shots_fired"?: number | null,"shots_hit"?: number | null,"squad_score"?: number | null,"structures_built"?: number | null,"structures_destroyed"?: number | null,"supplies_delivered"?: number | null,"support_score"?: number | null,"team_kills"?: number | null,"times_bandaged"?: number | null,"times_given_up"?: number | null,"times_revived"?: number | null,"type"?: string,"user_id"?: string,"vehicle_kills"?: number | null,"victim"?: string | null,"victim_kills"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "matches_map_fkey"
      columns: ["map"]
isOneToOne: false
      referencedRelation: "maps"
      referencedColumns: ["name"]
    },{
      foreignKeyName: "matches_party_fkey"
      columns: ["party"]
isOneToOne: false
      referencedRelation: "parties"
      referencedColumns: ["name"]
    },{
      foreignKeyName: "matches_role_fkey"
      columns: ["role"]
isOneToOne: false
      referencedRelation: "roles"
      referencedColumns: ["name"]
    },{
      foreignKeyName: "matches_type_fkey"
      columns: ["type"]
isOneToOne: false
      referencedRelation: "types"
      referencedColumns: ["name"]
    },{
      foreignKeyName: "matches_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"parties": {
                  Row: {
                    "hidden": boolean,"kind": string,"name": string
                  }
                  ComputedFields: never
                  Insert: {
                    "hidden"?: boolean,"kind": string,"name": string
                  }
                  Update: {
                    "hidden"?: boolean,"kind"?: string,"name"?: string
                  }
                  Relationships: [
                    
                  ]
                },"player_progress": {
                  Row: {
                    "hours_on": string | null,"hours_played": number | null,"started_on": string | null,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "hours_on"?: string | null,"hours_played"?: number | null,"started_on"?: string | null,"user_id"?: string
                  }
                  Update: {
                    "hours_on"?: string | null,"hours_played"?: number | null,"started_on"?: string | null,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "player_progress_user_id_fkey"
      columns: ["user_id"]
isOneToOne: true
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "created_at": string,"id": string,"is_admin": boolean,"name": string,"shares_matches": boolean
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id": string,"is_admin"?: boolean,"name": string,"shares_matches"?: boolean
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"is_admin"?: boolean,"name"?: string,"shares_matches"?: boolean
                  }
                  Relationships: [
                    
                  ]
                },"role_levels": {
                  Row: {
                    "level": number,"reached_on": string | null,"role": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "level": number,"reached_on"?: string | null,"role": string,"user_id"?: string
                  }
                  Update: {
                    "level"?: number,"reached_on"?: string | null,"role"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "role_levels_role_fkey"
      columns: ["role"]
isOneToOne: false
      referencedRelation: "roles"
      referencedColumns: ["name"]
    },{
      foreignKeyName: "role_levels_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"roles": {
                  Row: {
                    "hidden": boolean,"kind": string,"name": string
                  }
                  ComputedFields: never
                  Insert: {
                    "hidden"?: boolean,"kind": string,"name": string
                  }
                  Update: {
                    "hidden"?: boolean,"kind"?: string,"name"?: string
                  }
                  Relationships: [
                    
                  ]
                },"types": {
                  Row: {
                    "hidden": boolean,"kind": string,"name": string
                  }
                  ComputedFields: never
                  Insert: {
                    "hidden"?: boolean,"kind": string,"name": string
                  }
                  Update: {
                    "hidden"?: boolean,"kind"?: string,"name"?: string
                  }
                  Relationships: [
                    
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "import_history":
{ Args: { "moves": Json,"new_clan_tags": (string)[],"new_hours_on": string,"new_hours_played": number,"new_matches": Json,"new_role_levels": Json,"new_started_on": string }; Returns: undefined
                           },
"my_access":
{ Args: Record<PropertyKey, never>; Returns: {
              "email": string,"is_admin": boolean,"is_member": boolean,"user_id": string
            }[]
                           },
"notes_of":
{ Args: { "owner": string }; Returns: {
              "match": number,"note": string
            }[]
                           },
"players":
{ Args: Record<PropertyKey, never>; Returns: {
              "deaths": number,"id": string,"kills": number,"last_played": string,"matches": number,"name": string,"won": number
            }[]
                           },
"save_progress":
{ Args: { "new_hours_on": string,"new_hours_played": number,"new_role_levels": Json,"new_started_on": string }; Returns: undefined
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "public": {
          Enums: {
            
          }
        }
} as const
