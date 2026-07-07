export type MemberRole = "host" | "guest";

// NOTE: these must be `type` aliases, not `interface`s — Supabase's generic
// client checks `Row`/`Insert`/`Update` against `Record<string, unknown>`,
// and TypeScript only considers object type literals (not interfaces)
// assignable to an index signature type in that kind of structural check.

type RoomRow = {
  id: string;
  name: string;
  slug: string;
  created_by: string;
  is_active: boolean;
  created_at: string;
};

type RoomInsert = {
  id?: string;
  name: string;
  slug: string;
  created_by?: string;
  is_active?: boolean;
  created_at?: string;
};

type RoomMemberRow = {
  room_id: string;
  user_id: string;
  role: MemberRole;
  created_at: string;
};

type RoomMemberInsert = {
  room_id: string;
  user_id: string;
  role: MemberRole;
  created_at?: string;
};

type RoomEventRow = {
  id: number;
  event_type: string;
  room_slug: string;
  participant_identity: string | null;
  payload: Record<string, unknown>;
  created_at: string;
};

type RoomEventInsert = {
  id?: number;
  event_type: string;
  room_slug: string;
  participant_identity?: string | null;
  payload?: Record<string, unknown>;
  created_at?: string;
};

/** Hand-written to match `supabase/migrations/0001_init.sql` — regenerate with the Supabase CLI if the schema changes. */
export type Database = {
  public: {
    Tables: {
      rooms: {
        Row: RoomRow;
        Insert: RoomInsert;
        Update: Partial<RoomInsert>;
        Relationships: [
          {
            foreignKeyName: "rooms_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
        ];
      };
      room_members: {
        Row: RoomMemberRow;
        Insert: RoomMemberInsert;
        Update: Partial<RoomMemberInsert>;
        Relationships: [
          {
            foreignKeyName: "room_members_room_id_fkey";
            columns: ["room_id"];
            isOneToOne: false;
            referencedRelation: "rooms";
            referencedColumns: ["id"];
          },
        ];
      };
      room_events: {
        Row: RoomEventRow;
        Insert: RoomEventInsert;
        Update: Partial<RoomEventInsert>;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      create_room: {
        Args: { room_name: string; room_slug: string };
        Returns: RoomRow;
      };
      join_room: {
        Args: { target_slug: string };
        Returns: RoomRow;
      };
      end_room: {
        Args: { target_slug: string };
        Returns: undefined;
      };
    };
  };
};
