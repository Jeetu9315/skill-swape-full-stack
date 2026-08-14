export type SkillType = 'teach' | 'learn';

export type Proficiency = 'beginner' | 'intermediate' | 'advanced' | 'want';

export type SwapStatus = 'pending' | 'accepted' | 'declined' | 'cancelled';

export interface Profile {
  id: string;
  display_name: string;
  bio: string | null;
  created_at: string;
}

export interface Skill {
  id: string;
  user_id: string;
  name: string;
  type: SkillType;
  proficiency: Proficiency;
  created_at: string;
}

export interface SwapRequest {
  id: string;
  requester_id: string;
  receiver_id: string;
  requester_skill_id: string | null;
  receiver_skill_id: string | null;
  message: string | null;
  status: SwapStatus;
  created_at: string;
}

export interface SwapRequestWithDetails extends SwapRequest {
  requester: Profile | null;
  receiver: Profile | null;
  requester_skill: Skill | null;
  receiver_skill: Skill | null;
}

export interface ProfileWithSkills extends Profile {
  skills: Skill[];
}
