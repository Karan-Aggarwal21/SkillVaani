import { Injectable } from '@nestjs/common';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { EnvService } from '../config/env';

@Injectable()
export class SupabaseService {
  private readonly supabase: SupabaseClient | null;

  constructor(private readonly env: EnvService) {
    this.supabase = env.supabaseConfigured
      ? createClient(env.supabaseUrl, env.supabaseServiceRoleKey, {
          auth: { persistSession: false, autoRefreshToken: false },
        })
      : null;
  }

  get isEnabled(): boolean {
    return this.supabase !== null;
  }

  get client(): SupabaseClient | null {
    return this.supabase;
  }
}
