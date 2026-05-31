import dotenv from "dotenv";
import path from "path";
dotenv.config({ path: path.join(__dirname, "../../.env") });

import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import User from "../models/User";

const seeds = [
  {
    name: "Admin User",
    email: "admin@lms.com",
    password: "Admin@123",
    role: "admin",
  },
  {
    name: "Sales Executive",
    email: "sales@lms.com",
    password: "Sales@123",
    role: "sales",
  },
  {
    name: "Sanction Officer",
    email: "sanction@lms.com",
    password: "Sanction@123",
    role: "sanction",
  },
  {
    name: "Disburse Officer",
    email: "disburse@lms.com",
    password: "Disburse@123",
    role: "disbursement",
  },
  {
    name: "Collection Agent",
    email: "collection@lms.com",
    password: "Collection@123",
    role: "collection",
  },
  {
    name: "Test Borrower",
    email: "borrower@lms.com",
    password: "Borrower@123",
    role: "borrower",
  },
];

const run = async () => {
  await mongoose.connect(process.env.MONGO_URI as string);
  console.log("Connected to MongoDB");

  for (const s of seeds) {
    const exists = await User.findOne({ email: s.email });
    if (exists) {
      console.log(`  SKIP  ${s.email} (already exists)`);
      continue;
    }
    const hashed = await bcrypt.hash(s.password, 10);
    await User.create({ ...s, password: hashed });
    console.log(`  CREATED  ${s.email}  [${s.role}]`);
  }

  console.log("\nSeed complete. Credentials:");
  seeds.forEach((s) =>
    console.log(`  ${s.role.padEnd(14)} ${s.email}  /  ${s.password}`),
  );
  await mongoose.disconnect();
};

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
