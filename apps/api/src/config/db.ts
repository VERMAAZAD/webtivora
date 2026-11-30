import mongoose from "mongoose";

export async function connectDb(uri: string): Promise<void> {
  mongoose.set("strictQuery", true);
  if (process.env.AUTO_INDEX === "false") mongoose.set("autoIndex", false); // production option: build indexes via `npm run db:indexes` instead of at start-up
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10_000 });
}
export async function disconnectDb(): Promise<void> {
  await mongoose.disconnect();
}
