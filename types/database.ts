export type UserRow = {
  id: string;
  display_name: string;
  avatar_url: string | null;
  bio: string | null;
  email: string;
  created_at: string;
};

export type UserInsert = Omit<UserRow, 'created_at' | 'avatar_url' | 'bio'> & {
  created_at?: string;
  avatar_url?: string | null;
  bio?: string | null;
};

export type UserUpdate = Partial<Omit<UserRow, 'id'>>;

export type GroupRow = {
  id: string;
  name: string;
  description: string | null;
  cover_image_url: string | null;
  publish_day: number;
  publish_time: string;
  timezone: string;
  created_by: string;
  invite_code: string;
  created_at: string;
};

export type GroupInsert = Omit<GroupRow, 'id' | 'created_at' | 'invite_code' | 'cover_image_url' | 'timezone'> & {
  id?: string;
  created_at?: string;
  invite_code?: string;
  cover_image_url?: string | null;
  timezone?: string;
};

export type GroupUpdate = Partial<Omit<GroupRow, 'id' | 'created_by'>>;

// unsubscribe_token is left out: clients can't read it (the column grants in
// 20260703000000), only the email worker and the unsubscribe function can.
export type GroupMemberRow = {
  group_id: string;
  user_id: string;
  role: 'moderator' | 'contributor';
  // This member's per-Group delivery choices ("Your delivery" on the Group
  // page). Change them through set_delivery_preferences, never a direct write.
  email_subscribed: boolean;
  push_subscribed: boolean;
  joined_at: string;
};

export type GroupMemberInsert = Omit<
  GroupMemberRow,
  'joined_at' | 'email_subscribed' | 'push_subscribed'
> & {
  joined_at?: string;
  email_subscribed?: boolean;
  push_subscribed?: boolean;
};

// Role is the only column a client may UPDATE (20261101195502), and RLS lets
// only a moderator do it.
export type GroupMemberUpdate = {
  role?: 'moderator' | 'contributor';
};

// A membership as the roster carries it. The delivery choices are left out
// on purpose: they're each member's own, read with fetchMyDelivery.
export type GroupMembership = Omit<GroupMemberRow, 'email_subscribed' | 'push_subscribed'>;

// One member's delivery choices for one Group (fetchMyDelivery,
// set_delivery_preferences).
export type DeliveryPreferences = Pick<GroupMemberRow, 'email_subscribed' | 'push_subscribed'>;

// Someone a moderator removed from a Group (20261030172102). The join refuses
// them until a moderator lets them back in. Only the Group's moderators can
// read these rows, and nobody writes them directly: remove_group_member adds
// one, unban_group_member deletes it.
export type GroupBanRow = {
  group_id: string;
  user_id: string;
  // The moderator who removed them. Null when an operator removed them, or
  // once that moderator's account is deleted.
  banned_by: string | null;
  created_at: string;
};

export type GroupBanInsert = Omit<GroupBanRow, 'banned_by' | 'created_at'> & {
  banned_by?: string | null;
  created_at?: string;
};

export type GroupBanUpdate = Record<string, never>;

// Someone the signed-in person has blocked (20261101204252). One-way: the
// blocker stops seeing the blocked person's posts (the posts SELECT policy
// hides them on every read) and their stories leave the blocker's edition
// emails. Each person reads, adds and deletes only their own rows, so the
// blocked person can never see one. Not tied to a Group.
export type UserBlockRow = {
  blocker_id: string;
  blocked_id: string;
  created_at: string;
};

export type UserBlockInsert = Omit<UserBlockRow, 'created_at'> & {
  created_at?: string;
};

// Added or deleted, never edited: there is no UPDATE grant.
export type UserBlockUpdate = Record<string, never>;

// A post is one flow of plain text with up to four photos set into it
// (design/MULTI_PHOTO_POSTS.md). `blocks` holds the pieces in reading order.
export type PostTextBlock = { type: 'text'; text: string };

export type PostPhotoBlock = {
  type: 'photo';
  // Unique within its post, and the photo's file name in storage.
  id: string;
  // The print master in `post-images`: <author_id>/posts/<post_id>/<id>.jpg.
  // On a legacy photo this is whatever `image_url` held (a path, or an old
  // public URL).
  path: string;
  // The display copy beside it (<id>-display.jpg) — what the app and the
  // email show. Null on legacy photos, which display the master.
  display_path: string | null;
  // The master's pixel size, so layouts can reserve space before it loads.
  // Null on legacy photos.
  width: number | null;
  height: number | null;
};

export type PostBlock = PostTextBlock | PostPhotoBlock;

export type PostRow = {
  id: string;
  group_id: string;
  author_id: string;
  // Optional headline. Used as the story title on the front page, story
  // reader, and the weekly email; null falls back to the author's name.
  title: string | null;
  // Every text block joined by a blank line. Kept in step with `blocks` on
  // every save (lib/post-blocks.ts → toPostFields), so excerpts, push copy,
  // the front-page "longest wins" rule, and builds from before multi-photo
  // all keep reading it.
  body: string;
  // The first photo's master path, kept in step with `blocks` the same way.
  // Posts from before multi-photo have only this.
  image_url: string | null;
  // Null on posts written before multi-photo, and by builds that predate it;
  // read through postBlocksOf() rather than directly.
  blocks: PostBlock[] | null;
  edition_id: string | null;
  // When the writer last pressed Done in the composer; null on a draft not
  // filed, or edited since (LOOP_SPEC §2). The compiler ignores it — drafts
  // publish too. The column defaults to now() so builds that never send it
  // count as filed, which is why the composer always sends it explicitly.
  filed_at: string | null;
  created_at: string;
  updated_at: string;
};

export type PostInsert = Omit<
  PostRow,
  'id' | 'created_at' | 'updated_at' | 'edition_id' | 'image_url' | 'title' | 'blocks' | 'filed_at'
> & {
  id?: string;
  created_at?: string;
  updated_at?: string;
  edition_id?: string | null;
  image_url?: string | null;
  title?: string | null;
  blocks?: PostBlock[] | null;
  filed_at?: string | null;
};

export type PostUpdate = Partial<Omit<PostRow, 'id' | 'group_id' | 'author_id'>>;

export type EditionRow = {
  id: string;
  group_id: string;
  edition_number: number;
  published_at: string;
  created_at: string;
};

export type EditionInsert = Omit<EditionRow, 'id' | 'created_at'> & {
  id?: string;
  created_at?: string;
};

export type EditionUpdate = Partial<Omit<EditionRow, 'id' | 'group_id'>>;

export type PushTokenRow = {
  user_id: string;
  token: string;
  platform: 'ios' | 'android' | 'web';
  created_at: string;
};

export type PushTokenInsert = Omit<PushTokenRow, 'created_at'> & {
  created_at?: string;
};

export type PushTokenUpdate = Partial<Omit<PushTokenRow, 'user_id' | 'token'>>;

// Derived types for common query patterns
export type GroupWithMembers = GroupRow & {
  members: (GroupMembership & { user: UserRow })[];
};

// A removal with the removed person's face and name, for the moderator's
// "Removed" list on the Group page (fetchGroupBans).
export type GroupBanWithUser = GroupBanRow & {
  user: Pick<UserRow, 'id' | 'display_name' | 'avatar_url'>;
};

// Invite-link previews (get_invite_preview / get_invite_preview_details).
// The anon tier deliberately carries no invite_code, created_by, or member
// identities — see 20260710000000_invite_preview_rpcs.sql.
export type InvitePreviewMember = {
  display_name: string;
  avatar_url: string | null;
};

// What get_invite_preview (the anon tier) returns. Its member_sample carries
// first names only, cut on the server (20261130120000); a server that predates
// that migration leaves member_sample out.
export type InvitePreviewRpcRow = {
  group_id: string;
  name: string;
  description: string | null;
  cover_image_url: string | null;
  member_count: number;
  member_sample?: { first_name: string; avatar_url: string | null }[];
};

// The anon preview as the app uses it: fetchInvitePreview turns each first
// name into an InvitePreviewMember, so the invitation renders both tiers alike.
// display_name holds the first name only here.
export type InvitePreview = Omit<InvitePreviewRpcRow, 'member_sample'> & {
  member_sample: InvitePreviewMember[];
};

export type InvitePreviewDetails = InvitePreview & {
  publish_day: number;
  publish_time: string;
  timezone: string;
  is_member: boolean;
  // The caller was removed from this Group, so the join would refuse them.
  // Their member_sample comes back empty.
  is_removed: boolean;
};

export type EditionWithPosts = EditionRow & {
  posts: (PostRow & { author: UserRow })[];
};

export type PostWithAuthor = PostRow & {
  author: UserRow;
};

export type Database = {
  public: {
    Tables: {
      users: { Row: UserRow; Insert: UserInsert; Update: UserUpdate; Relationships: [] };
      groups: { Row: GroupRow; Insert: GroupInsert; Update: GroupUpdate; Relationships: [] };
      group_members: {
        Row: GroupMemberRow;
        Insert: GroupMemberInsert;
        Update: GroupMemberUpdate;
        Relationships: [];
      };
      group_bans: {
        Row: GroupBanRow;
        Insert: GroupBanInsert;
        Update: GroupBanUpdate;
        Relationships: [];
      };
      user_blocks: {
        Row: UserBlockRow;
        Insert: UserBlockInsert;
        Update: UserBlockUpdate;
        Relationships: [];
      };
      posts: { Row: PostRow; Insert: PostInsert; Update: PostUpdate; Relationships: [] };
      editions: { Row: EditionRow; Insert: EditionInsert; Update: EditionUpdate; Relationships: [] };
      push_tokens: {
        Row: PushTokenRow;
        Insert: PushTokenInsert;
        Update: PushTokenUpdate;
        Relationships: [];
      };
    };
    Views: {};
    Functions: {
      find_group_by_invite_code: {
        Args: { p_invite_code: string };
        Returns: GroupRow[];
      };
      get_invite_preview: {
        Args: { p_invite_code: string };
        Returns: InvitePreviewRpcRow[];
      };
      get_invite_preview_details: {
        Args: { p_invite_code: string };
        Returns: InvitePreviewDetails[];
      };
      delete_group_as_moderator: {
        Args: { p_group_id: string };
        Returns: void;
      };
      join_group_by_invite_code: {
        Args: { p_invite_code: string };
        Returns: string;
      };
      remove_group_member: {
        Args: { p_group_id: string; p_user_id: string };
        Returns: void;
      };
      unban_group_member: {
        Args: { p_group_id: string; p_user_id: string };
        Returns: void;
      };
      // The caller's own row only. A null (or missing) flag keeps its value.
      // Raises not_authenticated / not_a_member (P0001).
      set_delivery_preferences: {
        Args: {
          p_group_id: string;
          p_email_subscribed?: boolean | null;
          p_push_subscribed?: boolean | null;
        };
        Returns: DeliveryPreferences[];
      };
      // service_role only — the removal behind remove_group_member, and the
      // operator's tool for acting on a report. Never called from the app.
      operator_remove_group_member: {
        Args: { p_group_id: string; p_user_id: string; p_banned_by?: string | null };
        Returns: void;
      };
      // "Take down this story": moderator-only, any story in their Group,
      // published or not. Deletes the post and its photo files.
      take_down_post: {
        Args: { p_post_id: string };
        Returns: void;
      };
      // service_role only — the take-down behind take_down_post, and the
      // operator's tool for acting on a report. Never called from the app.
      operator_take_down_post: {
        Args: { p_post_id: string };
        Returns: {
          post_id: string;
          group_id: string;
          edition_id: string | null;
          author_id: string;
          photo_files_deleted: number;
        };
      };
      // Whether the caller was removed from this Group. Exists for the
      // groups SELECT policy; the app learns this through
      // get_invite_preview_details' is_removed instead.
      is_caller_banned: {
        Args: { p_group_id: string };
        Returns: boolean;
      };
      // Whether the caller has blocked this person. Exists for the posts
      // SELECT policy; the app reads its blocks with fetchMyBlockedIds.
      is_blocked_by_caller: {
        Args: { p_user_id: string };
        Returns: boolean;
      };
      prepare_account_deletion: {
        Args: { p_user_id: string };
        Returns: {
          deleted_groups: number;
          promoted_moderator_count: number;
        };
      };
      compile_due_editions: {
        Args: { p_tolerance_minutes?: number };
        Returns: {
          compiled: number;
          skipped_no_posts: number;
          details: (
            | { group_id: string; group_name: string; edition_number: number; post_count: number }
            | { group_id: string; group_name: string; skipped: true; reason: string }
          )[];
        };
      };
    };
    Enums: {};
    CompositeTypes: {};
  };
};
