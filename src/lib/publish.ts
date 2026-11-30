export interface PublishResult {
  ok: true;
  ownerSlug: string;
  publishedAt: string;
  publicPath: string;
  homePageSlug: string;
  pageCount: number;
}

export async function publishSite(ownerSlug: string, publishedBy = "front-desk"): Promise<PublishResult> {
  const res = await fetch(`/api/sites/${ownerSlug}/publish`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ publishedBy }),
  });
  const body = (await res.json()) as { error?: string } & Partial<PublishResult>;
  if (!res.ok) throw new Error(body.error ?? `Publish failed (${res.status})`);
  return body as PublishResult;
}
