
/**
 * Helper file for uploading images to Supabase Storage.
 */

import type { Subject } from "@/utils/supabase/auth";
import type { SupabaseClient } from "@supabase/supabase-js";

export const uploadImageFileToSupabase = async (
  supabase: SupabaseClient,
  subject: Subject,
  file: File,
  onSuccess: (imageUrl: string) => void
) => {
  const fileName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
  const filePath = `${subject.id}/${Date.now()}_${fileName}`;

  const { data: fileData, error: uploadError } = await supabase.storage
    .from("images")
    .upload(filePath, file);

  if (uploadError) {
    console.error({
      code: "INTERNAL_SERVER_ERROR",
      message: `Failed to upload image to Supabase: ${uploadError.message}`,
    });
  } else {
    onSuccess(fileData.path);
  }
};

export const uploadAvatarFileToSupabase = async (
  supabase: SupabaseClient,
  subject: Subject,
  file: File,
  onSuccess: (avatarUrl: string) => void
) => {
  const { data: fileData, error: uploadError } = await supabase.storage
    .from("avatars")
    .upload(subject.id, file, { upsert: true });

  if (uploadError) {
    console.error({
      code: "INTERNAL_SERVER_ERROR",
      message: `Failed to upload avatar to Supabase: ${uploadError.message}`,
    });
  } else {
    onSuccess(fileData.path);
  }
};
