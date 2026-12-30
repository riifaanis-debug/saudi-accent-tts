import { describe, expect, it } from "vitest";
import { saveAudioJob, type AudioSaveJob, type AudioSavePort } from "./audio-save";

const job: AudioSaveJob = {
  id: "clip-one",
  userId: "owner",
  blob: new Blob(["wav"]),
  script: "النص الكامل",
  voice: "Puck",
  speed: 1,
  energy: 6,
};

function memoryPort() {
  let status: "pending" | "ready" | undefined;
  const files = new Map<string, Blob>();
  const rows = new Set<string>();
  const calls: string[] = [];
  const port: AudioSavePort = {
    currentUserId: async () => "owner",
    reserve: async (value) => {
      rows.add(value.id);
      status ??= "pending";
      calls.push("reserve");
      return status;
    },
    upload: async (path, blob) => {
      files.set(path, blob);
      calls.push("upload");
    },
    complete: async () => {
      status = "ready";
      calls.push("complete");
    },
  };
  return { port, files, rows, calls, status: () => status };
}

describe("الحفظ التلقائي", () => {
  it("يحفظ ملفاً نهائياً واحداً قبل إعلان اكتمال الحفظ", async () => {
    const store = memoryPort();
    await saveAudioJob(job, store.port);
    expect(store.calls).toEqual(["reserve", "upload", "complete"]);
    expect(store.files.get("owner/clip-one.wav")).toBe(job.blob);
    expect(store.status()).toBe("ready");
  });
  it("لا يسمح بالحفظ دون حساب أو باسم حساب آخر", async () => {
    for (const user of [null, "other"]) {
      const store = memoryPort();
      store.port.currentUserId = async () => user;
      await expect(saveAudioJob(job, store.port)).rejects.toThrow();
      expect(store.rows.size).toBe(0);
    }
  });
  it("فشل الرفع لا يعتبر حفظاً مكتملاً وإعادة المحاولة لا تكرر المقطع", async () => {
    const store = memoryPort();
    const upload = store.port.upload;
    store.port.upload = async () => {
      throw new Error("offline");
    };
    await expect(saveAudioJob(job, store.port)).rejects.toThrow("offline");
    expect(store.status()).toBe("pending");
    store.port.upload = upload;
    await saveAudioJob(job, store.port);
    await saveAudioJob(job, store.port);
    expect(store.rows.size).toBe(1);
    expect(store.files.size).toBe(1);
    expect(store.calls.filter((call) => call === "upload")).toHaveLength(1);
  });
  it("إعادة المحاولة بعد فشل تسجيل الاكتمال تستخدم نفس الملف", async () => {
    const store = memoryPort();
    const complete = store.port.complete;
    store.port.complete = async () => {
      throw new Error("offline");
    };
    await expect(saveAudioJob(job, store.port)).rejects.toThrow();
    expect(store.status()).toBe("pending");
    store.port.complete = complete;
    await saveAudioJob(job, store.port);
    expect(store.files.size).toBe(1);
    expect(store.rows.size).toBe(1);
    expect(store.status()).toBe("ready");
  });
  it("لا يحفظ ملفاً فارغاً", async () => {
    const store = memoryPort();
    await expect(saveAudioJob({ ...job, blob: new Blob() }, store.port)).rejects.toThrow();
    expect(store.rows.size).toBe(0);
  });
});
