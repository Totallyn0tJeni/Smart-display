import fs from "node:fs";
import path from "node:path";
import { db as database, hasDatabase } from "./db";
import {
  ledStates,
  photos,
  focusSessions,
  type InsertLedState,
  type UpdateLedStateRequest,
  type LedState,
  type Photo,
  type InsertPhoto,
  type FocusSession,
  type InsertFocusSession
} from "@shared/schema";
import { eq } from "drizzle-orm";

const db = database!;

export interface IStorage {
  getLedState(): Promise<LedState | undefined>;
  updateLedState(updates: UpdateLedStateRequest): Promise<LedState>;
  
  getPhotos(): Promise<Photo[]>;
  createPhoto(photo: InsertPhoto): Promise<Photo>;
  deletePhoto(id: number): Promise<void>;

  startFocusSession(session: InsertFocusSession): Promise<FocusSession>;
  getCurrentFocusSession(): Promise<FocusSession | undefined>;
  stopFocusSession(): Promise<void>;
}

// Saves everything in a PostgreSQL database. Used when DATABASE_URL is set.
export class DatabaseStorage implements IStorage {
  async getLedState(): Promise<LedState | undefined> {
    const [state] = await db.select().from(ledStates).limit(1);
    return state;
  }

  async updateLedState(updates: UpdateLedStateRequest): Promise<LedState> {
    let [existing] = await db.select().from(ledStates).limit(1);
    
    if (!existing) {
      const [created] = await db.insert(ledStates).values({
        color: "#ffffff",
        mode: "static",
        brightness: 100,
        isOn: true,
        ...updates
      }).returning();
      return created;
    }

    const [updated] = await db.update(ledStates)
      .set(updates)
      .where(eq(ledStates.id, existing.id))
      .returning();
    return updated;
  }

  async getPhotos(): Promise<Photo[]> {
    return await db.select().from(photos);
  }

  async createPhoto(photo: InsertPhoto): Promise<Photo> {
    const [newPhoto] = await db.insert(photos).values({
      ...photo,
      source: photo.source || "local"
    }).returning();
    return newPhoto;
  }

  async deletePhoto(id: number): Promise<void> {
    await db.delete(photos).where(eq(photos.id, id));
  }

  async startFocusSession(session: InsertFocusSession): Promise<FocusSession> {
    // Stop any existing active sessions
    await this.stopFocusSession();
    const [newSession] = await db.insert(focusSessions).values(session).returning();
    return newSession;
  }

  async getCurrentFocusSession(): Promise<FocusSession | undefined> {
    const [session] = await db.select().from(focusSessions).where(eq(focusSessions.isActive, true)).limit(1);
    return session;
  }

  async stopFocusSession(): Promise<void> {
    await db.update(focusSessions).set({ isActive: false }).where(eq(focusSessions.isActive, true));
  }
}


interface SavedData {
  ledState: LedState | null;
  photos: Photo[];
  focusSessions: FocusSession[];
  nextIds: { led: number; photo: number; focus: number };
}

// Saves everything in one file, data/smart-display.json, so the display runs
// with no database at all. Used when DATABASE_URL is not set.
export class FileStorage implements IStorage {
  private file: string;
  private data: SavedData;

  constructor(file = path.join(process.cwd(), "data", "smart-display.json")) {
    this.file = file;
    this.data = this.load();
  }

  private load(): SavedData {
    const empty: SavedData = {
      ledState: null,
      photos: [],
      focusSessions: [],
      nextIds: { led: 1, photo: 1, focus: 1 },
    };
    try {
      const saved = JSON.parse(fs.readFileSync(this.file, "utf-8")) as SavedData;
      return {
        ...empty,
        ...saved,
        focusSessions: (saved.focusSessions || []).map((s) => ({
          ...s,
          startTime: new Date(s.startTime),
        })),
      };
    } catch {
      return empty;
    }
  }

  private save() {
    fs.mkdirSync(path.dirname(this.file), { recursive: true });
    const temporary = `${this.file}.tmp`;
    fs.writeFileSync(temporary, JSON.stringify(this.data, null, 2));
    fs.renameSync(temporary, this.file);
  }

  async getLedState(): Promise<LedState | undefined> {
    return this.data.ledState ?? undefined;
  }

  async updateLedState(updates: UpdateLedStateRequest): Promise<LedState> {
    const existing: LedState = this.data.ledState ?? {
      id: this.data.nextIds.led++,
      color: "#ffffff",
      mode: "static",
      brightness: 100,
      isOn: true,
      backgroundUrl: null,
      backgroundColor: "#000000",
      backgroundGradient: null,
    };
    this.data.ledState = { ...existing, ...updates, id: existing.id };
    this.save();
    return this.data.ledState;
  }

  async getPhotos(): Promise<Photo[]> {
    return this.data.photos;
  }

  async createPhoto(photo: InsertPhoto): Promise<Photo> {
    const newPhoto: Photo = {
      id: this.data.nextIds.photo++,
      url: photo.url,
      caption: photo.caption ?? null,
      source: photo.source || "local",
    };
    this.data.photos.push(newPhoto);
    this.save();
    return newPhoto;
  }

  async deletePhoto(id: number): Promise<void> {
    this.data.photos = this.data.photos.filter((p) => p.id !== id);
    this.save();
  }

  async startFocusSession(session: InsertFocusSession): Promise<FocusSession> {
    await this.stopFocusSession();
    const newSession: FocusSession = {
      id: this.data.nextIds.focus++,
      duration: session.duration,
      startTime: new Date(),
      isActive: session.isActive ?? true,
    };
    this.data.focusSessions.push(newSession);
    this.save();
    return newSession;
  }

  async getCurrentFocusSession(): Promise<FocusSession | undefined> {
    return this.data.focusSessions.find((s) => s.isActive);
  }

  async stopFocusSession(): Promise<void> {
    // Keep only the last 50 sessions so the file stays small.
    this.data.focusSessions = this.data.focusSessions
      .map((s) => ({ ...s, isActive: false }))
      .slice(-50);
    this.save();
  }
}

export const storage: IStorage = hasDatabase
  ? new DatabaseStorage()
  : new FileStorage();

console.log(
  hasDatabase
    ? "[storage] Saving data in the PostgreSQL database from DATABASE_URL"
    : "[storage] No DATABASE_URL set, so saving data to data/smart-display.json",
);
