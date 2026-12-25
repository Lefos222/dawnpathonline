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
      arena_duels: {
        Row: {
          challenger_id: string
          created_at: string
          gold_reward: number
          honor_delta: number
          id: string
          opponent_id: string
          result: NonNullable<Json>
          victory: boolean
        }
        ComputedFields: never
        Insert: {
          challenger_id: string
          created_at?: string
          gold_reward: number
          honor_delta: number
          id: string
          opponent_id: string
          result: NonNullable<Json>
          victory: boolean
        }
        Update: {
          challenger_id?: string
          created_at?: string
          gold_reward?: number
          honor_delta?: number
          id?: string
          opponent_id?: string
          result?: NonNullable<Json>
          victory?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "arena_duels_challenger_id_fkey"
            columns: ["challenger_id"]
            isOneToOne: false
            referencedRelation: "characters"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "arena_duels_opponent_id_fkey"
            columns: ["opponent_id"]
            isOneToOne: false
            referencedRelation: "characters"
            referencedColumns: ["id"]
          },
        ]
      }
      castle_raids: {
        Row: {
          attack: number
          attacker_id: string
          attacker_name: string
          created_at: string
          defence: number
          defender_id: string
          defender_name: string
          gold: number
          id: string
          raid_day: string
          request_id: string
          stone: number
          won: boolean
          wood: number
        }
        ComputedFields: never
        Insert: {
          attack: number
          attacker_id: string
          attacker_name: string
          created_at?: string
          defence: number
          defender_id: string
          defender_name: string
          gold?: number
          id?: string
          raid_day: string
          request_id: string
          stone?: number
          won: boolean
          wood?: number
        }
        Update: {
          attack?: number
          attacker_id?: string
          attacker_name?: string
          created_at?: string
          defence?: number
          defender_id?: string
          defender_name?: string
          gold?: number
          id?: string
          raid_day?: string
          request_id?: string
          stone?: number
          won?: boolean
          wood?: number
        }
        Relationships: [
          {
            foreignKeyName: "castle_raids_attacker_id_fkey"
            columns: ["attacker_id"]
            isOneToOne: false
            referencedRelation: "characters"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "castle_raids_defender_id_fkey"
            columns: ["defender_id"]
            isOneToOne: false
            referencedRelation: "characters"
            referencedColumns: ["id"]
          },
        ]
      }
      castles: {
        Row: {
          army: NonNullable<Json>
          buildings: NonNullable<Json>
          character_id: string
          construction: Json | null
          created_at: string
          foe_day: string | null
          foe_fights: number
          foe_haste: number
          foe_haste_day: string | null
          foe_last: Json | null
          foe_slain: NonNullable<Json>
          gold_at: string
          map_slot: number
          map_x: number | null
          map_y: number | null
          shield_until: string | null
          stone: number
          stone_at: string
          wood: number
          wood_at: string
          xp_at: string
        }
        ComputedFields: never
        Insert: {
          army?: NonNullable<Json>
          buildings?: NonNullable<Json>
          character_id: string
          construction?: Json | null
          created_at?: string
          foe_day?: string | null
          foe_fights?: number
          foe_haste?: number
          foe_haste_day?: string | null
          foe_last?: Json | null
          foe_slain?: NonNullable<Json>
          gold_at?: string
          map_slot?: number
          map_x?: never
          map_y?: never
          shield_until?: string | null
          stone?: number
          stone_at?: string
          wood?: number
          wood_at?: string
          xp_at?: string
        }
        Update: {
          army?: NonNullable<Json>
          buildings?: NonNullable<Json>
          character_id?: string
          construction?: Json | null
          created_at?: string
          foe_day?: string | null
          foe_fights?: number
          foe_haste?: number
          foe_haste_day?: string | null
          foe_last?: Json | null
          foe_slain?: NonNullable<Json>
          gold_at?: string
          map_slot?: number
          map_x?: never
          map_y?: never
          shield_until?: string | null
          stone?: number
          stone_at?: string
          wood?: number
          wood_at?: string
          xp_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "castles_character_id_fkey"
            columns: ["character_id"]
            isOneToOne: true
            referencedRelation: "characters"
            referencedColumns: ["id"]
          },
        ]
      }
      characters: {
        Row: {
          active_pet: string | null
          activity: Json | null
          arena_ready_at: string | null
          attribute_points: number
          attributes: NonNullable<Json>
          blood_energy: number
          bloodstones: number
          board_claims: number
          board_date: string | null
          board_month: string | null
          bought: NonNullable<Json>
          catacomb_stage: number
          class: string
          completed_missions: number
          created_at: string
          daily_date: string | null
          daily_streak: number
          energy_date: string | null
          energy_updated_at: string
          equipment: NonNullable<Json>
          fight: Json | null
          gem_day: string | null
          gem_digs: number
          gem_sockets: NonNullable<Json>
          gems: NonNullable<Json>
          gender: string
          gold: number
          hearts: number
          honor: number
          id: string
          inventory: NonNullable<Json>
          iron: number
          level: number
          mount: Json | null
          name: string
          oath_total: number
          oaths: NonNullable<Json>
          owner_id: string | null
          pet_stage: number
          potion_buffs: NonNullable<Json>
          potion_inventory: NonNullable<Json>
          race: string
          refill_count: number
          refill_date: string | null
          rite_date: string | null
          rite_streak: number
          rite_total: number
          shop_date: string | null
          shop_epoch: number
          shop_reroll: number
          shop_sold: NonNullable<Json>
          story_step: number
          talents: NonNullable<Json>
          user_id: string | null
          xp: number
        }
        ComputedFields: never
        Insert: {
          active_pet?: string | null
          activity?: Json | null
          arena_ready_at?: string | null
          attribute_points?: number
          attributes?: NonNullable<Json>
          blood_energy?: number
          bloodstones?: number
          board_claims?: number
          board_date?: string | null
          board_month?: string | null
          bought?: NonNullable<Json>
          catacomb_stage?: number
          class: string
          completed_missions?: number
          created_at?: string
          daily_date?: string | null
          daily_streak?: number
          energy_date?: string | null
          energy_updated_at?: string
          equipment?: NonNullable<Json>
          fight?: Json | null
          gem_day?: string | null
          gem_digs?: number
          gem_sockets?: NonNullable<Json>
          gems?: NonNullable<Json>
          gender: string
          gold?: number
          hearts?: number
          honor?: number
          id?: string
          inventory?: NonNullable<Json>
          iron?: number
          level?: number
          mount?: Json | null
          name: string
          oath_total?: number
          oaths?: NonNullable<Json>
          owner_id?: string | null
          pet_stage?: number
          potion_buffs?: NonNullable<Json>
          potion_inventory?: NonNullable<Json>
          race: string
          refill_count?: number
          refill_date?: string | null
          rite_date?: string | null
          rite_streak?: number
          rite_total?: number
          shop_date?: string | null
          shop_epoch?: number
          shop_reroll?: number
          shop_sold?: NonNullable<Json>
          story_step?: number
          talents?: NonNullable<Json>
          user_id?: string | null
          xp?: number
        }
        Update: {
          active_pet?: string | null
          activity?: Json | null
          arena_ready_at?: string | null
          attribute_points?: number
          attributes?: NonNullable<Json>
          blood_energy?: number
          bloodstones?: number
          board_claims?: number
          board_date?: string | null
          board_month?: string | null
          bought?: NonNullable<Json>
          catacomb_stage?: number
          class?: string
          completed_missions?: number
          created_at?: string
          daily_date?: string | null
          daily_streak?: number
          energy_date?: string | null
          energy_updated_at?: string
          equipment?: NonNullable<Json>
          fight?: Json | null
          gem_day?: string | null
          gem_digs?: number
          gem_sockets?: NonNullable<Json>
          gems?: NonNullable<Json>
          gender?: string
          gold?: number
          hearts?: number
          honor?: number
          id?: string
          inventory?: NonNullable<Json>
          iron?: number
          level?: number
          mount?: Json | null
          name?: string
          oath_total?: number
          oaths?: NonNullable<Json>
          owner_id?: string | null
          pet_stage?: number
          potion_buffs?: NonNullable<Json>
          potion_inventory?: NonNullable<Json>
          race?: string
          refill_count?: number
          refill_date?: string | null
          rite_date?: string | null
          rite_streak?: number
          rite_total?: number
          shop_date?: string | null
          shop_epoch?: number
          shop_reroll?: number
          shop_sold?: NonNullable<Json>
          story_step?: number
          talents?: NonNullable<Json>
          user_id?: string | null
          xp?: number
        }
        Relationships: [
          {
            foreignKeyName: "characters_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      coven_members: {
        Row: {
          character_id: string
          coven_id: string
          donated: number
          joined_at: string
        }
        ComputedFields: never
        Insert: {
          character_id: string
          coven_id: string
          donated?: number
          joined_at?: string
        }
        Update: {
          character_id?: string
          coven_id?: string
          donated?: number
          joined_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "coven_members_character_id_fkey"
            columns: ["character_id"]
            isOneToOne: true
            referencedRelation: "characters"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "coven_members_coven_id_fkey"
            columns: ["coven_id"]
            isOneToOne: false
            referencedRelation: "covens"
            referencedColumns: ["id"]
          },
        ]
      }
      coven_wars: {
        Row: {
          attacker_id: string
          attacker_name: string
          attacker_power: number
          attacker_won: boolean
          created_at: string
          defender_id: string
          defender_name: string
          defender_power: number
          id: string
          plunder: number
        }
        ComputedFields: never
        Insert: {
          attacker_id: string
          attacker_name: string
          attacker_power: number
          attacker_won: boolean
          created_at?: string
          defender_id: string
          defender_name: string
          defender_power: number
          id?: string
          plunder?: number
        }
        Update: {
          attacker_id?: string
          attacker_name?: string
          attacker_power?: number
          attacker_won?: boolean
          created_at?: string
          defender_id?: string
          defender_name?: string
          defender_power?: number
          id?: string
          plunder?: number
        }
        Relationships: [
          {
            foreignKeyName: "coven_wars_attacker_id_fkey"
            columns: ["attacker_id"]
            isOneToOne: false
            referencedRelation: "covens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "coven_wars_defender_id_fkey"
            columns: ["defender_id"]
            isOneToOne: false
            referencedRelation: "covens"
            referencedColumns: ["id"]
          },
        ]
      }
      covens: {
        Row: {
          created_at: string
          glory: number
          id: string
          leader_id: string
          level: number
          losses: number
          name: string
          treasury: number
          war_ready_at: string | null
          wins: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          glory?: number
          id?: string
          leader_id: string
          level?: number
          losses?: number
          name: string
          treasury?: number
          war_ready_at?: string | null
          wins?: number
        }
        Update: {
          created_at?: string
          glory?: number
          id?: string
          leader_id?: string
          level?: number
          losses?: number
          name?: string
          treasury?: number
          war_ready_at?: string | null
          wins?: number
        }
        Relationships: [
          {
            foreignKeyName: "covens_leader_id_fkey"
            columns: ["leader_id"]
            isOneToOne: false
            referencedRelation: "characters"
            referencedColumns: ["id"]
          },
        ]
      }
      friend_messages: {
        Row: {
          body: string
          created_at: string
          id: string
          read_at: string | null
          recipient_id: string
          sender_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          id?: string
          read_at?: string | null
          recipient_id: string
          sender_id: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          read_at?: string | null
          recipient_id?: string
          sender_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "friend_messages_recipient_id_fkey"
            columns: ["recipient_id"]
            isOneToOne: false
            referencedRelation: "characters"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "friend_messages_sender_id_fkey"
            columns: ["sender_id"]
            isOneToOne: false
            referencedRelation: "characters"
            referencedColumns: ["id"]
          },
        ]
      }
      friendships: {
        Row: {
          created_at: string
          id: string
          recipient_id: string
          requester_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          recipient_id: string
          requester_id: string
          status?: string
        }
        Update: {
          created_at?: string
          id?: string
          recipient_id?: string
          requester_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "friendships_recipient_id_fkey"
            columns: ["recipient_id"]
            isOneToOne: false
            referencedRelation: "characters"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "friendships_requester_id_fkey"
            columns: ["requester_id"]
            isOneToOne: false
            referencedRelation: "characters"
            referencedColumns: ["id"]
          },
        ]
      }
      gear_catalog: {
        Row: {
          catalog_id: number
          definition: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          catalog_id: number
          definition: NonNullable<Json>
        }
        Update: {
          catalog_id?: number
          definition?: NonNullable<Json>
        }
        Relationships: []
      }
      gift_codes: {
        Row: {
          active: boolean
          code: string
          created_at: string
          gold: number
          hearts: number
          petals: number
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          code: string
          created_at?: string
          gold?: number
          hearts?: number
          petals?: number
        }
        Update: {
          active?: boolean
          code?: string
          created_at?: string
          gold?: number
          hearts?: number
          petals?: number
        }
        Relationships: []
      }
      gift_redemptions: {
        Row: {
          account_id: string
          character_id: string
          code: string
          created_at: string
          gold: number
          hearts: number
          petals: number
        }
        ComputedFields: never
        Insert: {
          account_id: string
          character_id: string
          code: string
          created_at?: string
          gold: number
          hearts: number
          petals: number
        }
        Update: {
          account_id?: string
          character_id?: string
          code?: string
          created_at?: string
          gold?: number
          hearts?: number
          petals?: number
        }
        Relationships: [
          {
            foreignKeyName: "gift_redemptions_code_fkey"
            columns: ["code"]
            isOneToOne: false
            referencedRelation: "gift_codes"
            referencedColumns: ["code"]
          },
        ]
      }
      gold_guesses: {
        Row: {
          character_id: string
          created_at: string
          delta: number
          guess: number
          request_id: string
          stake: number
          won: boolean
        }
        ComputedFields: never
        Insert: {
          character_id: string
          created_at?: string
          delta: number
          guess: number
          request_id: string
          stake: number
          won: boolean
        }
        Update: {
          character_id?: string
          created_at?: string
          delta?: number
          guess?: number
          request_id?: string
          stake?: number
          won?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "gold_guesses_character_id_fkey"
            columns: ["character_id"]
            isOneToOne: false
            referencedRelation: "characters"
            referencedColumns: ["id"]
          },
        ]
      }
      graveyards: {
        Row: {
          buildings: NonNullable<Json>
          character_id: string
          construction: Json | null
          created_at: string
          dig_day: string | null
          digs: number
          gold_at: string
          paid_digs: number
          rites: number
          souls: number
          souls_at: string
          xp_at: string
        }
        ComputedFields: never
        Insert: {
          buildings?: NonNullable<Json>
          character_id: string
          construction?: Json | null
          created_at?: string
          dig_day?: string | null
          digs?: number
          gold_at?: string
          paid_digs?: number
          rites?: number
          souls?: number
          souls_at?: string
          xp_at?: string
        }
        Update: {
          buildings?: NonNullable<Json>
          character_id?: string
          construction?: Json | null
          created_at?: string
          dig_day?: string | null
          digs?: number
          gold_at?: string
          paid_digs?: number
          rites?: number
          souls?: number
          souls_at?: string
          xp_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "graveyards_character_id_fkey"
            columns: ["character_id"]
            isOneToOne: true
            referencedRelation: "characters"
            referencedColumns: ["id"]
          },
        ]
      }
      instagram_claims: {
        Row: {
          account_id: string
          created_at: string
          decided_at: string | null
          handle: string
          status: string
        }
        ComputedFields: never
        Insert: {
          account_id: string
          created_at?: string
          decided_at?: string | null
          handle: string
          status?: string
        }
        Update: {
          account_id?: string
          created_at?: string
          decided_at?: string | null
          handle?: string
          status?: string
        }
        Relationships: []
      }
      pet_companions: {
        Row: {
          adopted_at: string
          character_id: string
          level: number
          pet_key: string
        }
        ComputedFields: never
        Insert: {
          adopted_at?: string
          character_id: string
          level?: number
          pet_key: string
        }
        Update: {
          adopted_at?: string
          character_id?: string
          level?: number
          pet_key?: string
        }
        Relationships: [
          {
            foreignKeyName: "pet_companions_character_id_fkey"
            columns: ["character_id"]
            isOneToOne: false
            referencedRelation: "characters"
            referencedColumns: ["id"]
          },
        ]
      }
      private_letters: {
        Row: {
          body: string
          created_at: string
          id: string
          read_at: string | null
          recipient_id: string
          sender_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          id?: string
          read_at?: string | null
          recipient_id: string
          sender_id: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          read_at?: string | null
          recipient_id?: string
          sender_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "private_letters_recipient_id_fkey"
            columns: ["recipient_id"]
            isOneToOne: false
            referencedRelation: "characters"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "private_letters_sender_id_fkey"
            columns: ["sender_id"]
            isOneToOne: false
            referencedRelation: "characters"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          display_name: string | null
          id: string
          settings: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          display_name?: string | null
          id: string
          settings?: NonNullable<Json>
        }
        Update: {
          display_name?: string | null
          id?: string
          settings?: NonNullable<Json>
        }
        Relationships: []
      }
      season_titans: {
        Row: {
          character_id: string | null
          class: string
          crowned_at: string
          ends_on: string
          gender: string
          honor: number
          level: number
          name: string
          season: number
          starts_on: string
        }
        ComputedFields: never
        Insert: {
          character_id?: string | null
          class: string
          crowned_at?: string
          ends_on: string
          gender: string
          honor: number
          level: number
          name: string
          season: number
          starts_on: string
        }
        Update: {
          character_id?: string | null
          class?: string
          crowned_at?: string
          ends_on?: string
          gender?: string
          honor?: number
          level?: number
          name?: string
          season?: number
          starts_on?: string
        }
        Relationships: []
      }
      titan_wounds: {
        Row: {
          assaults: number
          best: number
          character_id: string
          claimed: NonNullable<Json>
          day: string | null
          week: string
          wounds: number
        }
        ComputedFields: never
        Insert: {
          assaults?: number
          best?: number
          character_id: string
          claimed?: NonNullable<Json>
          day?: string | null
          week: string
          wounds?: number
        }
        Update: {
          assaults?: number
          best?: number
          character_id?: string
          claimed?: NonNullable<Json>
          day?: string | null
          week?: string
          wounds?: number
        }
        Relationships: [
          {
            foreignKeyName: "titan_wounds_character_id_fkey"
            columns: ["character_id"]
            isOneToOne: false
            referencedRelation: "characters"
            referencedColumns: ["id"]
          },
        ]
      }
      transactions: {
        Row: {
          action: string
          character_id: string
          created_at: string
          gold_delta: number
          id: string
          stone_delta: number
        }
        ComputedFields: never
        Insert: {
          action: string
          character_id: string
          created_at?: string
          gold_delta: number
          id?: string
          stone_delta: number
        }
        Update: {
          action?: string
          character_id?: string
          created_at?: string
          gold_delta?: number
          id?: string
          stone_delta?: number
        }
        Relationships: [
          {
            foreignKeyName: "transactions_character_id_fkey"
            columns: ["character_id"]
            isOneToOne: false
            referencedRelation: "characters"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      wheel_spins: {
        Row: {
          amount: number
          character_id: string
          cost: number
          created_at: string
          prize: string
          request_id: string
          segment: number
          spin_date: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          character_id: string
          cost: number
          created_at?: string
          prize: string
          request_id: string
          segment: number
          spin_date: string
        }
        Update: {
          amount?: number
          character_id?: string
          cost?: number
          created_at?: string
          prize?: string
          request_id?: string
          segment?: number
          spin_date?: string
        }
        Relationships: [
          {
            foreignKeyName: "wheel_spins_character_id_fkey"
            columns: ["character_id"]
            isOneToOne: false
            referencedRelation: "characters"
            referencedColumns: ["id"]
          },
        ]
      }
      world_messages: {
        Row: {
          body: string
          character_name: string
          created_at: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          character_name: string
          created_at?: string
          id?: string
          user_id: string
        }
        Update: {
          body?: string
          character_name?: string
          created_at?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "world_messages_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      dawn_apply_item: {
        Args: { p_attributes: Json; p_item: Json; p_sign: number }
        Returns: Json
      }
      dawn_arcane: {
        Args: { p_action: string; p_payload: Json }
        Returns: Json
      }
      dawn_arena: {
        Args: { p_bypass?: boolean; p_opponent: string; p_request: string }
        Returns: Json
      }
      dawn_arena_opponents: { Args: { p_search?: string }; Returns: Json }
      dawn_attribute_group: { Args: { p: string }; Returns: string[] }
      dawn_battle: { Args: Record<PropertyKey, never>; Returns: Json }
      dawn_beast: {
        Args: { p_atk: number; p_hp: number; p_level: number; p_trait: number }
        Returns: Json
      }
      dawn_blow: { Args: { me: string; mv: string; s: Json }; Returns: Json }
      dawn_board: {
        Args: { p_action: string; p_payload?: Json }
        Returns: Json
      }
      dawn_castle: {
        Args: { p_action: string; p_payload: Json }
        Returns: Json
      }
      dawn_catacomb: { Args: { p_payload: Json }; Returns: Json }
      dawn_chat: { Args: { p_body: string }; Returns: Json }
      dawn_combat: { Args: Record<PropertyKey, never>; Returns: Json }
      dawn_core: { Args: { p_action: string; p_payload?: Json }; Returns: Json }
      dawn_duel: { Args: { f: Json; h: Json }; Returns: Json }
      dawn_effective_attributes: {
        Args: { p_attributes: Json; p_buffs: Json }
        Returns: Json
      }
      dawn_expand: {
        Args: { p_action: string; p_payload?: Json }
        Returns: Json
      }
      dawn_fight: { Args: { p_action: string; p_payload: Json }; Returns: Json }
      dawn_fighter: {
        Args: {
          c: Omit<
            Database["public"]["Tables"]["characters"]["Row"],
            Database["public"]["Tables"]["characters"]["ComputedFields"]
          >
          p_against: number
        }
        Returns: Json
      }
      dawn_foe: { Args: { p_action: string; p_payload: Json }; Returns: Json }
      dawn_forge_item: { Args: { p_item: Json }; Returns: Json }
      dawn_gain: {
        Args: {
          c: Omit<
            Database["public"]["Tables"]["characters"]["Row"],
            Database["public"]["Tables"]["characters"]["ComputedFields"]
          >
          p_gold: number
          p_xp: number
        }
        Returns: {
          active_pet: string | null
          activity: Json | null
          arena_ready_at: string | null
          attribute_points: number
          attributes: NonNullable<Json>
          blood_energy: number
          bloodstones: number
          board_claims: number
          board_date: string | null
          board_month: string | null
          bought: NonNullable<Json>
          catacomb_stage: number
          class: string
          completed_missions: number
          created_at: string
          daily_date: string | null
          daily_streak: number
          energy_date: string | null
          energy_updated_at: string
          equipment: NonNullable<Json>
          fight: Json | null
          gem_day: string | null
          gem_digs: number
          gem_sockets: NonNullable<Json>
          gems: NonNullable<Json>
          gender: string
          gold: number
          hearts: number
          honor: number
          id: string
          inventory: NonNullable<Json>
          iron: number
          level: number
          mount: Json | null
          name: string
          oath_total: number
          oaths: NonNullable<Json>
          owner_id: string | null
          pet_stage: number
          potion_buffs: NonNullable<Json>
          potion_inventory: NonNullable<Json>
          race: string
          refill_count: number
          refill_date: string | null
          rite_date: string | null
          rite_streak: number
          rite_total: number
          shop_date: string | null
          shop_epoch: number
          shop_reroll: number
          shop_sold: NonNullable<Json>
          story_step: number
          talents: NonNullable<Json>
          user_id: string | null
          xp: number
        }
        SetofOptions: {
          from: "*"
          to: "characters"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      dawn_game: { Args: { p_action: string; p_payload?: Json }; Returns: Json }
      dawn_gear_bonus: {
        Args: { p_level: number; p_tier: number }
        Returns: number
      }
      dawn_gem_base: { Args: { p_level: number }; Returns: number }
      dawn_gem_bonus: { Args: { p_level: number }; Returns: number }
      dawn_gem_stats: { Args: { p_kind: string }; Returns: string[] }
      dawn_gold_scale: { Args: { p_level: number }; Returns: number }
      dawn_guess: { Args: { p_payload: Json }; Returns: Json }
      dawn_instagram: {
        Args: { p_action: string; p_payload?: Json }
        Returns: Json
      }
      dawn_instinct: { Args: { s: Json }; Returns: string }
      dawn_item_make: {
        Args: { p_item: Json; p_level: number; p_tier: number }
        Returns: Json
      }
      dawn_item_stats: { Args: { p_item: Json }; Returns: Json }
      dawn_item_tier: { Args: { i: Json }; Returns: number }
      dawn_loadout: {
        Args: { p_action: string; p_payload: Json }
        Returns: Json
      }
      dawn_loot: { Args: { p_floor: number; p_level: number }; Returns: Json }
      dawn_map_site: { Args: { axis: number; n: number }; Returns: number }
      dawn_oath: { Args: { p_action: string; p_payload: Json }; Returns: Json }
      dawn_oath_list: {
        Args: Record<PropertyKey, never>
        Returns: {
          act: string
          goal: number
          okey: string
          scope: string
        }[]
      }
      dawn_potion: {
        Args: { p_action: string; p_payload: Json }
        Returns: Json
      }
      dawn_raid: { Args: { p_action: string; p_payload: Json }; Returns: Json }
      dawn_ratio: { Args: { lvl: number; x: number }; Returns: number }
      dawn_redeem: { Args: { p_payload: Json }; Returns: Json }
      dawn_roster: {
        Args: { p_action: string; p_payload?: Json }
        Returns: Json
      }
      dawn_round: { Args: { mv: string; s: Json }; Returns: Json }
      dawn_season_number: { Args: { p_at?: string }; Returns: number }
      dawn_season_settle: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      dawn_season_start: { Args: { p_season: number }; Returns: string }
      dawn_shop_available: {
        Args: { p_catalog: number; p_epoch: number }
        Returns: boolean
      }
      dawn_shop_petals: {
        Args: { p_catalog: number; p_seed: number; p_tier: number }
        Returns: number
      }
      dawn_site: { Args: { fx: number; fy: number }; Returns: Json }
      dawn_smith: { Args: { p_action: string; p_payload: Json }; Returns: Json }
      dawn_social: {
        Args: { p_action: string; p_payload?: Json }
        Returns: Json
      }
      dawn_soldiers: {
        Args: Record<PropertyKey, never>
        Returns: {
          attack: number
          gold: number
          plunder: number
          res: string
          unit: string
        }[]
      }
      dawn_spoils: {
        Args: { fx: number; fy: number; p_char: string }
        Returns: Json
      }
      dawn_titan: { Args: { p_action: string; p_payload: Json }; Returns: Json }
      dawn_wheel: { Args: { p_action: string; p_payload: Json }; Returns: Json }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin" | "moderator" | "user"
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
      app_role: ["admin", "moderator", "user"],
    },
  },
} as const
