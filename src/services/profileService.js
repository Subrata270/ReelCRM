import { supabase } from './supabaseClient'

export async function getProfile(userId, email) {
  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .maybeSingle()

    if (error) throw error

    if (!data) {
      // Auto-create profile if it doesn't exist
      const { data: newProfile, error: createError } = await supabase
        .from('profiles')
        .insert([{ id: userId, email: email, full_name: email.split('@')[0] }])
        .select()
        .single()

      if (createError) throw createError
      return { data: newProfile, error: null }
    }

    return { data, error: null }
  } catch (error) {
    console.error('Error in getProfile:', error)
    return { data: null, error }
  }
}

export async function updateProfile(userId, updates) {
  try {
    const { data, error } = await supabase
      .from('profiles')
      .update(updates)
      .eq('id', userId)
      .select()
      .single()

    if (error) throw error
    return { data, error: null }
  } catch (error) {
    console.error('Error in updateProfile:', error)
    return { data: null, error }
  }
}

export async function changePassword(newPassword) {
  const { data, error } = await supabase.auth.updateUser({
    password: newPassword
  })
  return { data, error }
}
