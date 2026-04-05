import { clerkClient } from "@clerk/nextjs/server";

export async function getGoogleAccessToken(
  clerkUserId: string
): Promise<string | null> {
  const client = await clerkClient();
  const response = await client.users.getUserOauthAccessToken(
    clerkUserId,
    "oauth_google"
  );
  const token = response.data?.[0];
  return token?.token ?? null;
}
