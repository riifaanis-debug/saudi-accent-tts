export type AudioSaveJob = {
  id: string;
  userId: string;
  blob: Blob;
  script: string;
  voice: string;
  speed: number;
  energy: number;
};

export type AudioSavePort = {
  currentUserId: () => Promise<string | null>;
  reserve: (job: AudioSaveJob, path: string) => Promise<"pending" | "ready">;
  upload: (path: string, blob: Blob) => Promise<void>;
  complete: (job: AudioSaveJob) => Promise<void>;
};

/** Stable IDs make retries resume the same file, never a new generation. */
export async function saveAudioJob(job: AudioSaveJob, port: AudioSavePort): Promise<void> {
  if (!job.blob.size) throw new Error("المقطع فارغ ولا يمكن حفظه.");
  const checkOwner = async () => {
    if ((await port.currentUserId()) !== job.userId) {
      throw new Error("سجّل الدخول بالحساب الذي ولّد المقطع لإكمال حفظه.");
    }
  };
  await checkOwner();
  const path = `${job.userId}/${job.id}.wav`;
  const status = await port.reserve(job, path);
  if (status === "ready") return;
  await checkOwner();
  await port.upload(path, job.blob);
  await checkOwner();
  await port.complete(job);
}
