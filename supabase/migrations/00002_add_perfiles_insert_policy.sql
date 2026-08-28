-- Fix: Add missing INSERT policy for perfiles table
-- This allows authenticated users to create their own profile on first login

CREATE POLICY "perfiles_insert_own" ON perfiles
  FOR INSERT WITH CHECK (id = auth.uid());
