import mongoose, { Document, Schema } from "mongoose";

export type Role =
  | "borrower"
  | "admin"
  | "sales"
  | "sanction"
  | "disbursement"
  | "collection";

export interface IUser extends Document {
  name: string;
  email: string;
  password: string;
  role: Role;
  // borrower profile fields (filled in step 2)
  pan?: string;
  dob?: Date;
  monthlySalary?: number;
  employmentMode?: "salaried" | "self-employed" | "unemployed";
  profileComplete: boolean;
  createdAt: Date;
}

const UserSchema = new Schema<IUser>(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true },
    password: { type: String, required: true },
    role: {
      type: String,
      enum: [
        "borrower",
        "admin",
        "sales",
        "sanction",
        "disbursement",
        "collection",
      ],
      default: "borrower",
    },
    pan: { type: String, uppercase: true },
    dob: { type: Date },
    monthlySalary: { type: Number },
    employmentMode: {
      type: String,
      enum: ["salaried", "self-employed", "unemployed"],
    },
    profileComplete: { type: Boolean, default: false },
  },
  { timestamps: true },
);

export default mongoose.model<IUser>("User", UserSchema);
